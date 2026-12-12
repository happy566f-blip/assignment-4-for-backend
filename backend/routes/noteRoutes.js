const express = require('express');
const {
  createNote,
  getNotes,
  getAllNotesAdmin,
  getNoteById,
  updateNote,
  deleteNote,
} = require('../controllers/noteController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

// All note routes require valid JWT authentication
router.use(protect);

router.get('/admin/all', authorizeRoles('admin'), getAllNotesAdmin);
router.route('/').post(createNote).get(getNotes);
router.route('/:id').get(getNoteById).put(updateNote).delete(deleteNote);

module.exports = router;
