const express = require('express');
const router = express.Router();
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const multer = require('multer');
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const d = require('../controllers/documentController');

// Document uploads → uploads/documents (random names, never publicly served)
const DOCS_DIR = path.join(__dirname, '../../uploads/documents');
fs.mkdirSync(DOCS_DIR, { recursive: true });

const ALLOWED_EXT = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.jpg', '.jpeg', '.png'];
const MAX_SIZE = parseInt(process.env.MAX_DOCUMENT_SIZE) || 20 * 1024 * 1024; // 20MB

const docUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, DOCS_DIR),
    filename: (req, file, cb) => {
      cb(null, `doc-${crypto.randomBytes(16).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    const ok = ALLOWED_EXT.includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('File type not allowed. Allowed: PDF, Office docs, TXT, CSV, images'), ok);
  },
});

// Requires authentication + coordinator (administrator) or counsellor role
router.use(authenticate, authorizeRole('coordinator', 'counsellor'));

// Folders
router.get('/folders', d.listFolders);
router.post('/folders', d.createFolder);
router.patch('/folders/:id', d.updateFolder);
router.delete('/folders/:id', d.deleteFolder);

// Documents
router.get('/summary', d.getSummary);
router.get('/recycle-bin', d.getRecycleBin);
router.get('/', d.listDocuments);
router.post('/', docUpload.single('file'), d.uploadDocument);
router.get('/:id', d.getDocument);
router.patch('/:id', d.updateDocument);
router.post('/:id/versions', docUpload.single('file'), d.addVersion);
router.get('/:id/download', d.downloadDocument);
router.get('/:id/preview', d.previewDocument);
router.delete('/:id', d.softDeleteDocument);
router.post('/:id/restore', d.restoreDocument);
router.delete('/:id/permanent', d.permanentDeleteDocument);

module.exports = router;
