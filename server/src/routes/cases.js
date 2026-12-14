const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const {
  createCase,
  getCases,
  getCaseById,
  assignCase,
  updateCaseStatus,
  addInvestigationNote,
  archiveCase,
  updateCaseCompat,
  deleteCase,
  postCaseMessage,
} = require('../controllers/caseController');

router.post('/', authenticate, authorizeRole('counsellor', 'coordinator'), createCase);
router.get('/', authenticate, authorizeRole('counsellor', 'coordinator'), getCases);
router.get('/:id', authenticate, getCaseById);
router.patch('/:id', authenticate, authorizeRole('counsellor', 'coordinator'), updateCaseCompat);
router.patch('/:id/assign', authenticate, authorizeRole('coordinator'), assignCase);
router.post('/:id/assign', authenticate, authorizeRole('coordinator'), assignCase);
router.delete('/:id', authenticate, authorizeRole('coordinator'), deleteCase);
router.post('/:id/messages', authenticate, postCaseMessage);
router.patch('/:id/status', authenticate, authorizeRole('counsellor', 'coordinator'), updateCaseStatus);
router.post('/:id/notes', authenticate, authorizeRole('counsellor', 'coordinator'), addInvestigationNote);
router.post('/:id/archive', authenticate, authorizeRole('counsellor', 'coordinator'), archiveCase);

module.exports = router;
