import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Eye,
  Edit3,
  Trash2,
  X,
  FileText,
  Calendar,
} from 'lucide-react';
import Layout from '../components/Layout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const Notes = () => {
  const { showToast } = useToast();

  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  // View single note modal state
  const [viewingNote, setViewingNote] = useState(null);

  const fetchNotes = useCallback(
    async (query = '') => {
      setLoading(true);
      try {
        const res = await api.get('/notes', {
          params: query ? { search: query } : {},
        });
        setNotes(res.data);
      } catch (err) {
        showToast(err.response?.data?.message || 'Failed to load notes', 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, fetchNotes]);

  const openCreateModal = () => {
    setEditingNote(null);
    setTitle('');
    setContent('');
    setFormOpen(true);
  };

  const openEditModal = (note) => {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Both title and content are required', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingNote) {
        const res = await api.put(`/notes/${editingNote._id}`, {
          title: title.trim(),
          content: content.trim(),
        });
        setNotes((prev) => prev.map((n) => (n._id === editingNote._id ? res.data : n)));
        showToast('Note updated successfully', 'success');
      } else {
        const res = await api.post('/notes', {
          title: title.trim(),
          content: content.trim(),
        });
        setNotes((prev) => [res.data, ...prev]);
        showToast('Note created successfully', 'success');
      }
      setFormOpen(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save note', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleViewSingle = async (id) => {
    try {
      const res = await api.get(`/notes/${id}`);
      setViewingNote(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to fetch note details', 'error');
    }
  };

  const handleDelete = async (note) => {
    if (!window.confirm(`Delete "${note.title}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await api.delete(`/notes/${note._id}`);
      setNotes((prev) => prev.filter((n) => n._id !== note._id));
      if (viewingNote?._id === note._id) setViewingNote(null);
      showToast('Note deleted', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete note', 'error');
    }
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Secure Notes</h1>
          <p className="page-subtitle">
            Private notes protected by JWT authentication and ownership checks.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={18} />
          <span>Create Note</span>
        </button>
      </div>

      <div className="notes-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="Search notes by title or content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="spinner-dark" style={{ margin: '0 auto 12px' }} />
          <p>Loading your secure notes...</p>
        </div>
      ) : notes.length === 0 ? (
        <div className="card empty-state">
          <FileText size={38} style={{ margin: '0 auto 10px', opacity: 0.45 }} />
          <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {search ? 'No notes match your search.' : 'No notes yet'}
          </p>
          <p style={{ fontSize: '0.88rem', marginTop: '4px' }}>
            {search
              ? 'Try a different keyword or clear the search filter.'
              : 'Click "Create Note" to store your first private note.'}
          </p>
        </div>
      ) : (
        <div className="notes-grid">
          {notes.map((note) => (
            <div key={note._id} className="card note-card">
              <div>
                <h3 className="note-card-title">{note.title}</h3>
                <p className="note-card-content">{note.content}</p>
              </div>

              <div className="note-card-meta">
                <div>
                  <div>Created: {new Date(note.createdAt).toLocaleDateString()}</div>
                  <div>Updated: {new Date(note.updatedAt).toLocaleDateString()}</div>
                </div>

                <div className="note-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleViewSingle(note._id)}
                    title="View note"
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditModal(note)}
                    title="Edit note"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(note)}
                    title="Delete note"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {formOpen && (
        <div className="modal-overlay" onClick={() => setFormOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingNote ? 'Edit Note' : 'Create New Note'}</h3>
              <button className="icon-btn" onClick={() => setFormOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label" htmlFor="note-title">
                  Title
                </label>
                <input
                  id="note-title"
                  type="text"
                  className="form-input"
                  placeholder="Enter note title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="note-content">
                  Content
                </label>
                <textarea
                  id="note-content"
                  className="form-textarea"
                  placeholder="Write your note content..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <span className="spinner" /> : null}
                  <span>{saving ? 'Saving...' : editingNote ? 'Update Note' : 'Save Note'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Single Note Modal */}
      {viewingNote && (
        <div className="modal-overlay" onClick={() => setViewingNote(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{viewingNote.title}</h3>
              <button className="icon-btn" onClick={() => setViewingNote(null)}>
                <X size={20} />
              </button>
            </div>

            <p
              style={{
                whiteSpace: 'pre-wrap',
                color: 'var(--text-primary)',
                lineHeight: 1.65,
                marginBottom: '20px',
              }}
            >
              {viewingNote.content}
            </p>

            <div
              style={{
                borderTop: '1px solid var(--border-color)',
                paddingTop: '14px',
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={14} />
                <span>Created: {new Date(viewingNote.createdAt).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Calendar size={14} />
                <span>Updated: {new Date(viewingNote.updatedAt).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Notes;
