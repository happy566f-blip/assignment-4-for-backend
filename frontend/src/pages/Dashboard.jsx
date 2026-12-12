import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  MessageSquare,
  Shield,
  Plus,
  ArrowRight,
  Radio,
  Users,
} from 'lucide-react';
import Layout from '../components/Layout';
import api from '../services/api';
import { connectSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Dashboard = () => {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [notes, setNotes] = useState([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [socketConnected, setSocketConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  // Admin RBAC overview state
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminNotes, setAdminNotes] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const res = await api.get('/notes');
        setNotes(res.data);

        if (user?.role === 'admin') {
          const [usersRes, allNotesRes] = await Promise.all([
            api.get('/auth/users'),
            api.get('/notes/admin/all'),
          ]);
          setAdminUsers(usersRes.data);
          setAdminNotes(allNotesRes.data);
        }
      } catch (err) {
        showToast(err.response?.data?.message || 'Failed to load dashboard data', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user?.role, showToast]);

  useEffect(() => {
    if (!token) return;
    const socket = connectSocket(token);

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    const onOnlineUsers = (users) => setOnlineCount(users.length);

    setSocketConnected(socket.connected);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('onlineUsers', onOnlineUsers);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('onlineUsers', onOnlineUsers);
    };
  }, [token]);

  const recentNotes = notes.slice(0, 4);

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.username}!</h1>
          <p className="page-subtitle">
            Here is your secure workspace overview and real-time communication status.
          </p>
        </div>
        <Link to="/notes" className="btn btn-primary">
          <Plus size={18} />
          <span>New Secure Note</span>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-icon blue">
            <FileText size={24} />
          </div>
          <div>
            <div className="stat-label">Total Notes</div>
            <div className="stat-value">{loading ? '...' : notes.length}</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon green">
            <Radio size={24} />
          </div>
          <div>
            <div className="stat-label">Online Chat Status</div>
            <div className="stat-value" style={{ fontSize: '1.15rem' }}>
              {socketConnected ? `Connected (${onlineCount} online)` : 'Connecting...'}
            </div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon purple">
            <Shield size={24} />
          </div>
          <div>
            <div className="stat-label">Access Role</div>
            <div className="stat-value" style={{ textTransform: 'capitalize' }}>
              {user?.role || 'user'}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Notes + Quick Actions */}
      <div className="dashboard-grid">
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Recent Notes</h2>
            <Link to="/notes" className="auth-link" style={{ fontSize: '0.86rem' }}>
              View all
            </Link>
          </div>

          {loading ? (
            <div className="empty-state">
              <div className="spinner-dark" style={{ margin: '0 auto' }} />
            </div>
          ) : recentNotes.length === 0 ? (
            <div className="empty-state">
              <p>You have not created any notes yet.</p>
              <Link to="/notes" className="btn btn-secondary btn-sm" style={{ marginTop: '12px' }}>
                Create your first note
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {recentNotes.map((note) => (
                <div
                  key={note._id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: '#f8fafc',
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: '4px' }}>{note.title}</div>
                  <div
                    style={{
                      fontSize: '0.85rem',
                      color: 'var(--text-secondary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {note.content}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                    Updated {new Date(note.updatedAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Quick Actions</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link
              to="/notes"
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '14px 16px' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FileText size={18} color="#1e3a8a" />
                Manage Secure Notes
              </span>
              <ArrowRight size={16} />
            </Link>

            <Link
              to="/chat"
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '14px 16px' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <MessageSquare size={18} color="#6d28d9" />
                Join General Chat Room
              </span>
              <ArrowRight size={16} />
            </Link>

            <div
              style={{
                marginTop: '8px',
                padding: '14px',
                borderRadius: '10px',
                background: 'var(--gradient-soft)',
                border: '1px solid rgba(109, 40, 217, 0.16)',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
              }}
            >
              <strong>Security Active:</strong> Your session is protected by JWT authentication,
              bcrypt password hashing, and role-based access control.
            </div>
          </div>
        </div>
      </div>

      {/* Admin RBAC Panel */}
      {user?.role === 'admin' && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="section-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Users size={20} color="#6d28d9" />
              <h2 className="section-title">Admin RBAC Overview</h2>
            </div>
            <span className="badge badge-purple">Admin Only</span>
          </div>

          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Total Registered Users: <strong>{adminUsers.length}</strong> &nbsp;|&nbsp; Total
            Platform Notes: <strong>{adminNotes.length}</strong>
          </p>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {adminUsers.map((u) => (
                  <tr key={u._id}>
                    <td style={{ fontWeight: 600 }}>{u.username}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-purple' : 'badge-blue'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Dashboard;
