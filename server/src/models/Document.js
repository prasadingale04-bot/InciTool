const mongoose = require('mongoose');

const DOCUMENT_CATEGORIES = [
  'company_policies',
  'hr_documents',
  'legal_documents',
  'compliance_documents',
  'safety_documents',
  'training_materials',
  'meeting_documents',
  'reports',
  'administrative_documents',
  'financial_documents',
  'agreements_contracts',
  'other_documents',
];

const documentFolderSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'DocumentFolder', default: null },
  category: { type: String, enum: DOCUMENT_CATEGORIES, default: 'other_documents' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

documentFolderSchema.index({ parentId: 1, deletedAt: 1 });

const DocumentFolder = mongoose.model('DocumentFolder', documentFolderSchema);

const versionSchema = new mongoose.Schema({
  version: { type: Number, required: true },
  storedName: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, default: '' },
  size: { type: Number, default: 0 },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  uploadedAt: { type: Date, default: Date.now },
});

const activitySchema = new mongoose.Schema({
  action: { type: String, required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  detail: { type: String, default: '' },
  at: { type: Date, default: Date.now },
});

const documentSchema = new mongoose.Schema({
  docId: { type: String, unique: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: '', maxlength: 2000 },
  category: { type: String, enum: DOCUMENT_CATEGORIES, default: 'other_documents', index: true },
  folderId: { type: mongoose.Schema.Types.ObjectId, ref: 'DocumentFolder', default: null },
  tags: [{ type: String, trim: true, maxlength: 40 }],
  file: {
    storedName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    storagePath: { type: String, required: true },
  },
  versions: [versionSchema],
  activity: [activitySchema],
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isFavorite: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null, index: true },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

documentSchema.index({ title: 'text', description: 'text', tags: 'text' });

const Document = mongoose.model('Document', documentSchema);

module.exports = { Document, DocumentFolder, DOCUMENT_CATEGORIES };
