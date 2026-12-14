const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { Document, DocumentFolder, DOCUMENT_CATEGORIES } = require('../models/Document');
const AuditLog = require('../models/AuditLog');

const DOCS_DIR = path.join(__dirname, '../../uploads/documents');
fs.mkdirSync(DOCS_DIR, { recursive: true });

const audit = (user, action, resourceId, metadata = {}, resourceType = 'document') =>
  AuditLog.create({
    actorId: user?._id || null,
    action,
    resourceType,
    resourceId,
    metadata,
    ipAddress: user?._ip || null,
  }).catch(() => {});

const pushActivity = (doc, action, actorId, detail = '') => {
  doc.activity.push({ action, actorId: actorId || null, detail, at: new Date() });
};

const genDocId = async () => {
  for (let i = 0; i < 10; i++) {
    const id = `DOC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    if (!(await Document.exists({ docId: id }))) return id;
  }
  return `DOC-${Date.now()}`;
};

const sanitizeTags = (tags) =>
  (Array.isArray(tags) ? tags : String(tags || '').split(','))
    .map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 15);

const serializeDoc = (d) => ({
  _id: d._id,
  docId: d.docId,
  title: d.title,
  description: d.description,
  category: d.category,
  folderId: d.folderId?._id || d.folderId || null,
  folderName: d.folderId?.name || null,
  tags: d.tags || [],
  file: d.file ? { originalName: d.file.originalName, mimeType: d.file.mimeType, size: d.file.size } : null,
  versionCount: (d.versions?.length || 0) + 1,
  currentVersion: (d.versions?.length || 0) + 1,
  uploadedBy: d.uploadedBy?._id || d.uploadedBy || null,
  uploadedByName: d.uploadedBy?.name || null,
  isFavorite: d.isFavorite,
  deletedAt: d.deletedAt,
  createdAt: d.createdAt,
  updatedAt: d.updatedAt,
});

const serializeDetail = (d) => ({
  ...serializeDoc(d),
  versions: (d.versions || []).map((v) => ({
    version: v.version,
    originalName: v.originalName,
    mimeType: v.mimeType,
    size: v.size,
    uploadedByName: v.uploadedBy?.name || null,
    uploadedAt: v.uploadedAt,
  })).concat(d.file ? [{
    version: (d.versions?.length || 0) + 1,
    originalName: d.file.originalName,
    mimeType: d.file.mimeType,
    size: d.file.size,
    uploadedByName: d.uploadedBy?.name || null,
    uploadedAt: d.createdAt,
    current: true,
  }] : []),
  activity: (d.activity || []).slice(-50).reverse().map((a) => ({
    action: a.action,
    detail: a.detail,
    actorName: a.actorId?.name || null,
    at: a.at,
  })),
});

const serializeFolder = (f) => ({
  _id: f._id,
  name: f.name,
  parentId: f.parentId?._id || f.parentId || null,
  category: f.category,
  createdAt: f.createdAt,
});

const findDoc = async (id) => {
  const q = { $or: [{ _id: /^[a-f0-9]{24}$/i.test(id) ? id : null }, { docId: id }] };
  return Document.findOne(q);
};

const findDocPopulated = async (id) => {
  const doc = await findDoc(id);
  if (doc) await doc.populate(['folderId', 'uploadedBy', 'versions.uploadedBy', 'activity.actorId']);
  return doc;
};

// ---------------------------------------------------------------------------
// SUMMARY
// ---------------------------------------------------------------------------
const getSummary = async (req, res, next) => {
  try {
    const [total, folders, recent, favorites] = await Promise.all([
      Document.countDocuments({ deletedAt: null }),
      DocumentFolder.countDocuments({ deletedAt: null }),
      Document.countDocuments({ deletedAt: null }),
      Document.countDocuments({ deletedAt: null, isFavorite: true }),
    ]);
    res.json({
      success: true,
      data: { total, folders, recent, favorites },
    });
  } catch (error) { next(error); }
};

// ---------------------------------------------------------------------------
// DOCUMENTS
// ---------------------------------------------------------------------------
const listDocuments = async (req, res, next) => {
  try {
    const { q, category, folderId, tag, favorite, sort, deleted } = req.query;
    const query = deleted === 'true' ? { deletedAt: { $ne: null } } : { deletedAt: null };

    if (category && DOCUMENT_CATEGORIES.includes(category)) query.category = category;
    if (folderId === 'root') query.folderId = null;
    else if (folderId && /^[a-f0-9]{24}$/i.test(folderId)) query.folderId = folderId;
    if (tag) query.tags = tag.toLowerCase();
    if (favorite === 'true') query.isFavorite = true;
    if (q) {
      query.$or = [
        { title: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        { description: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        { 'file.originalName': new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
        { tags: q.toLowerCase() },
      ];
    }

    const sortMap = {
      newest: { createdAt: -1 }, oldest: { createdAt: 1 },
      name_asc: { title: 1 }, name_desc: { title: -1 },
      size_desc: { 'file.size': -1 },
    };
    const sortOpt = sortMap[sort] || { createdAt: -1 };

    const items = await Document.find(query)
      .populate('folderId', 'name')
      .populate('uploadedBy', 'name')
      .sort(sortOpt)
      .limit(500)
      .lean();

    res.json({ success: true, data: { documents: items.map(serializeDoc) } });
  } catch (error) { next(error); }
};

const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded', errorCode: 'NO_FILE' });
    }
    const { title, description, category, folderId, tags } = req.body || {};
    if (!title?.trim()) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: 'Title is required', errorCode: 'MISSING_TITLE' });
    }
    if (folderId && !/^[a-f0-9]{24}$/i.test(folderId)) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: 'Invalid folder', errorCode: 'INVALID_FOLDER' });
    }

    const doc = await Document.create({
      docId: await genDocId(),
      title: title.trim(),
      description: (description || '').trim(),
      category: DOCUMENT_CATEGORIES.includes(category) ? category : 'other_documents',
      folderId: folderId || null,
      tags: sanitizeTags(tags),
      file: {
        storedName: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        storagePath: req.file.path,
      },
      versions: [],
      activity: [{ action: 'uploaded', actorId: req.user._id, detail: req.file.originalname, at: new Date() }],
      uploadedBy: req.user._id,
    });

    await doc.populate(['folderId', 'uploadedBy']);
    audit(req.user, 'document_uploaded', doc._id, { docId: doc.docId, title: doc.title }, 'document');

    res.status(201).json({ success: true, data: { document: serializeDoc(doc) } });
  } catch (error) { next(error); }
};

const getDocument = async (req, res, next) => {
  try {
    const doc = await findDocPopulated(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    res.json({ success: true, data: { document: serializeDetail(doc) } });
  } catch (error) { next(error); }
};

const updateDocument = async (req, res, next) => {
  try {
    const doc = await findDoc(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    if (doc.deletedAt) return res.status(400).json({ success: false, message: 'Document is in the recycle bin' });

    const { title, description, category, folderId, tags, isFavorite } = req.body || {};
    const changes = [];

    if (title !== undefined) {
      if (!title?.trim()) return res.status(400).json({ success: false, message: 'Title cannot be empty' });
      if (title.trim() !== doc.title) { doc.title = title.trim(); changes.push('renamed'); }
    }
    if (description !== undefined && description.trim() !== doc.description) {
      doc.description = description.trim(); changes.push('description updated');
    }
    if (category !== undefined && DOCUMENT_CATEGORIES.includes(category) && category !== doc.category) {
      doc.category = category; changes.push('category updated');
    }
    if (folderId !== undefined) {
      const fid = folderId || null;
      if (fid && !/^[a-f0-9]{24}$/i.test(fid)) {
        return res.status(400).json({ success: false, message: 'Invalid folder' });
      }
      doc.folderId = fid; changes.push('moved');
    }
    if (tags !== undefined) doc.tags = sanitizeTags(tags);
    if (isFavorite !== undefined && doc.isFavorite !== Boolean(isFavorite)) {
      doc.isFavorite = Boolean(isFavorite);
      changes.push(isFavorite ? 'favorited' : 'unfavorited');
    }

    if (changes.length) {
      pushActivity(doc, 'updated', req.user._id, changes.join(', '));
      await doc.save();
      audit(req.user, 'document_updated', doc._id, { docId: doc.docId, changes }, 'document');
    }
    await doc.populate(['folderId', 'uploadedBy']);
    res.json({ success: true, data: { document: serializeDoc(doc) } });
  } catch (error) { next(error); }
};

const addVersion = async (req, res, next) => {
  try {
    const doc = await findDoc(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    if (doc.deletedAt) return res.status(400).json({ success: false, message: 'Document is in the recycle bin' });
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded', errorCode: 'NO_FILE' });

    // Archive current file as a version
    doc.versions.push({
      version: doc.versions.length + 1,
      storedName: doc.file.storedName,
      originalName: doc.file.originalName,
      mimeType: doc.file.mimeType,
      size: doc.file.size,
      uploadedBy: doc.uploadedBy,
      uploadedAt: doc.createdAt,
    });
    doc.file = {
      storedName: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storagePath: req.file.path,
    };
    pushActivity(doc, 'version_added', req.user._id, `v${doc.versions.length + 1}: ${req.file.originalname}`);
    await doc.save();
    audit(req.user, 'document_version_added', doc._id, { docId: doc.docId, version: doc.versions.length + 1 }, 'document');
    res.json({ success: true, data: { document: serializeDetail(await doc.populate(['folderId', 'uploadedBy', 'versions.uploadedBy', 'activity.actorId'])) } });
  } catch (error) { next(error); }
};

const serveFile = async (req, res, next, inline) => {
  try {
    const doc = await findDoc(req.params.id);
    if (!doc || doc.deletedAt) return res.status(404).json({ success: false, message: 'Document not found' });
    const filePath = path.resolve(doc.file.storagePath);
    if (!filePath.startsWith(path.resolve(DOCS_DIR)) || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on disk' });
    }
    audit(req.user, 'document_downloaded', doc._id, { docId: doc.docId, title: doc.title }, 'document');
    res.setHeader('Content-Type', doc.file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(doc.file.originalName)}"`);
    res.sendFile(filePath);
  } catch (error) { next(error); }
};

const downloadDocument = (req, res, next) => serveFile(req, res, next, false);
const previewDocument = (req, res, next) => serveFile(req, res, next, true);

const softDeleteDocument = async (req, res, next) => {
  try {
    const doc = await findDoc(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    if (doc.deletedAt) return res.status(400).json({ success: false, message: 'Already in recycle bin' });
    doc.deletedAt = new Date();
    doc.deletedBy = req.user._id;
    pushActivity(doc, 'deleted', req.user._id);
    await doc.save();
    audit(req.user, 'document_deleted', doc._id, { docId: doc.docId, title: doc.title }, 'document');
    res.json({ success: true, message: 'Document moved to recycle bin' });
  } catch (error) { next(error); }
};

const restoreDocument = async (req, res, next) => {
  try {
    const doc = await findDoc(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    if (!doc.deletedAt) return res.status(400).json({ success: false, message: 'Document is not deleted' });
    doc.deletedAt = null;
    doc.deletedBy = null;
    pushActivity(doc, 'restored', req.user._id);
    await doc.save();
    audit(req.user, 'document_restored', doc._id, { docId: doc.docId, title: doc.title }, 'document');
    res.json({ success: true, message: 'Document restored' });
  } catch (error) { next(error); }
};

const permanentDeleteDocument = async (req, res, next) => {
  try {
    const doc = await findDoc(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });
    if (!doc.deletedAt) return res.status(400).json({ success: false, message: 'Move to recycle bin first' });
    // Remove current + archived version files (versions store storedName only)
    const allPaths = [doc.file?.storagePath,
      ...(doc.versions || []).map((v) => path.join(DOCS_DIR, v.storedName))];
    allPaths.forEach((p) => { if (p && fs.existsSync(p)) fs.unlink(p, () => {}); });
    audit(req.user, 'document_permanently_deleted', doc._id, { docId: doc.docId, title: doc.title }, 'document');
    await Document.deleteOne({ _id: doc._id });
    res.json({ success: true, message: 'Document permanently deleted' });
  } catch (error) { next(error); }
};

// ---------------------------------------------------------------------------
// FOLDERS
// ---------------------------------------------------------------------------
const listFolders = async (req, res, next) => {
  try {
    const folders = await DocumentFolder.find({ deletedAt: null })
      .populate('parentId', 'name')
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, data: { folders: folders.map(serializeFolder) } });
  } catch (error) { next(error); }
};

const createFolder = async (req, res, next) => {
  try {
    const { name, parentId, category } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Folder name is required' });
    if (parentId && !/^[a-f0-9]{24}$/i.test(parentId)) {
      return res.status(400).json({ success: false, message: 'Invalid parent folder' });
    }
    const folder = await DocumentFolder.create({
      name: name.trim(),
      parentId: parentId || null,
      category: DOCUMENT_CATEGORIES.includes(category) ? category : 'other_documents',
      createdBy: req.user._id,
    });
    audit(req.user, 'folder_created', folder._id, { name: folder.name }, 'document_folder');
    res.status(201).json({ success: true, data: { folder: serializeFolder(folder) } });
  } catch (error) { next(error); }
};

const updateFolder = async (req, res, next) => {
  try {
    const folder = await DocumentFolder.findOne({ _id: req.params.id, deletedAt: null });
    if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });
    const { name, parentId, category } = req.body || {};
    if (name !== undefined) {
      if (!name?.trim()) return res.status(400).json({ success: false, message: 'Folder name cannot be empty' });
      folder.name = name.trim();
    }
    if (parentId !== undefined) {
      if (parentId && !/^[a-f0-9]{24}$/i.test(parentId)) {
        return res.status(400).json({ success: false, message: 'Invalid parent folder' });
      }
      // Prevent folder becoming its own descendant
      if (parentId === folder._id.toString()) {
        return res.status(400).json({ success: false, message: 'Folder cannot be its own parent' });
      }
      folder.parentId = parentId || null;
    }
    if (category !== undefined && DOCUMENT_CATEGORIES.includes(category)) folder.category = category;
    await folder.save();
    audit(req.user, 'folder_updated', folder._id, { name: folder.name }, 'document_folder');
    res.json({ success: true, data: { folder: serializeFolder(folder) } });
  } catch (error) { next(error); }
};

const deleteFolder = async (req, res, next) => {
  try {
    const folder = await DocumentFolder.findOne({ _id: req.params.id, deletedAt: null });
    if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });
    // Move contained documents to root
    await Document.updateMany({ folderId: folder._id, deletedAt: null }, { $set: { folderId: null } });
    // Soft-delete child folders too
    await DocumentFolder.updateMany({ parentId: folder._id, deletedAt: null }, { $set: { deletedAt: new Date() } });
    folder.deletedAt = new Date();
    await folder.save();
    audit(req.user, 'folder_deleted', folder._id, { name: folder.name }, 'document_folder');
    res.json({ success: true, message: 'Folder deleted; documents moved to root' });
  } catch (error) { next(error); }
};

// ---------------------------------------------------------------------------
// RECYCLE BIN / EXPIRING
// ---------------------------------------------------------------------------
const getRecycleBin = async (req, res, next) => {
  try {
    const items = await Document.find({ deletedAt: { $ne: null } })
      .populate('uploadedBy', 'name')
      .populate('deletedBy', 'name')
      .sort({ deletedAt: -1 })
      .limit(200)
      .lean();
    res.json({
      success: true,
      data: {
        documents: items.map((d) => ({
          ...serializeDoc(d),
          deletedByName: d.deletedBy?.name || null,
          deletedAt: d.deletedAt,
        })),
      },
    });
  } catch (error) { next(error); }
};

module.exports = {
  getSummary, listDocuments, uploadDocument, getDocument, updateDocument,
  addVersion, downloadDocument, previewDocument, softDeleteDocument,
  restoreDocument, permanentDeleteDocument,
  listFolders, createFolder, updateFolder, deleteFolder,
  getRecycleBin, DOCUMENT_CATEGORIES,
};
