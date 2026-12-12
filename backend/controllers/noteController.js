const Note = require('../models/Note');
const appEvents = require('../utils/eventEmitter');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// POST /api/notes
const createNote = async (req, res, next) => {
  try {
    const { title, content } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Note title is required' });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Note content is required' });
    }

    const note = await Note.create({
      title: title.trim(),
      content: content.trim(),
      owner: req.user._id,
    });

    appEvents.emit('noteCreated', {
      noteId: note._id.toString(),
      title: note.title,
      ownerId: req.user._id.toString(),
    });

    res.status(201).json(note);
  } catch (error) {
    next(error);
  }
};

// GET /api/notes
const getNotes = async (req, res, next) => {
  try {
    const { search } = req.query;
    const query = { owner: req.user._id };

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ title: regex }, { content: regex }];
    }

    const notes = await Note.find(query).sort({ updatedAt: -1 });
    res.status(200).json(notes);
  } catch (error) {
    next(error);
  }
};

// GET /api/notes/admin/all (Admin only)
const getAllNotesAdmin = async (req, res, next) => {
  try {
    const notes = await Note.find()
      .populate('owner', 'username email role')
      .sort({ updatedAt: -1 });
    res.status(200).json(notes);
  } catch (error) {
    next(error);
  }
};

// GET /api/notes/:id
const getNoteById = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    if (note.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to access this note' });
    }

    res.status(200).json(note);
  } catch (error) {
    next(error);
  }
};

// PUT /api/notes/:id
const updateNote = async (req, res, next) => {
  try {
    const { title, content } = req.body;
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    if (note.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this note' });
    }

    if (title !== undefined && !title.trim()) {
      return res.status(400).json({ message: 'Note title cannot be empty' });
    }
    if (content !== undefined && !content.trim()) {
      return res.status(400).json({ message: 'Note content cannot be empty' });
    }

    if (title !== undefined) note.title = title.trim();
    if (content !== undefined) note.content = content.trim();

    const updatedNote = await note.save();

    appEvents.emit('noteUpdated', {
      noteId: updatedNote._id.toString(),
      title: updatedNote.title,
      ownerId: req.user._id.toString(),
    });

    res.status(200).json(updatedNote);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/notes/:id
const deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    if (note.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this note' });
    }

    await note.deleteOne();

    appEvents.emit('noteDeleted', {
      noteId: note._id.toString(),
      title: note.title,
      ownerId: req.user._id.toString(),
    });

    res.status(200).json({ message: 'Note deleted successfully', id: note._id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createNote,
  getNotes,
  getAllNotesAdmin,
  getNoteById,
  updateNote,
  deleteNote,
};
