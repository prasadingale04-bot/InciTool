const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { authorizeRole } = require('../middleware/authorization');
const n = require('../controllers/noteController');

// My Notes — counsellor private workspace only.
// Coordinators/management/reporters are excluded by role AND per-record checks.
router.use(authenticate, authorizeRole('counsellor'));

router.get('/meta', n.getMeta);
router.get('/summary', n.getSummary);
router.get('/', n.listNotes);
router.post('/', n.createNote);
router.get('/:id', n.getNote);
router.patch('/:id', n.updateNote);
router.delete('/:id', n.deleteNote);

module.exports = router;
