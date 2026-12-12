import { useEffect, useRef, useState } from 'react';
import { Send, Users, Hash } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { connectSocket } from '../services/socket';
import { useToast } from '../context/ToastContext';

const Chat = () => {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [connected, setConnected] = useState(false);
  const [text, setText] = useState('');
  const [typingUser, setTypingUser] = useState('');

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token) return;

    const socket = connectSocket(token);
    socketRef.current = socket;

    const handleConnect = () => {
      setConnected(true);
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleConnectError = (err) => {
      setConnected(false);
      showToast(err.message || 'Chat connection error', 'error');
    };

    const handleReceiveMessage = (msg) => {
      setMessages((prev) => [...prev, { ...msg, kind: 'message' }]);
    };

    const handleNotification = (notif) => {
      setMessages((prev) => [...prev, { ...notif, kind: 'system' }]);
    };

    const handleOnlineUsers = (users) => {
      setOnlineUsers(users);
    };

    const handleTyping = ({ username, isTyping }) => {
      if (username === user?.username) return;
      setTypingUser(isTyping ? username : '');
    };

    setConnected(socket.connected);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('receiveMessage', handleReceiveMessage);
    socket.on('chatNotification', handleNotification);
    socket.on('onlineUsers', handleOnlineUsers);
    socket.on('userTyping', handleTyping);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('receiveMessage', handleReceiveMessage);
      socket.off('chatNotification', handleNotification);
      socket.off('onlineUsers', handleOnlineUsers);
      socket.off('userTyping', handleTyping);
    };
  }, [token, user?.username, showToast]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const handleInputChange = (e) => {
    setText(e.target.value);
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;

    socket.emit('typing', true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', false);
    }, 1200);
  };

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    const socket = socketRef.current;
    if (!socket || !socket.connected) {
      showToast('Not connected to chat server yet', 'error');
      return;
    }

    socket.emit('sendMessage', { text: trimmed });
    socket.emit('typing', false);
    setText('');
  };

  return (
    <Layout>
      <div className="page-header" style={{ marginBottom: '20px' }}>
        <div>
          <h1 className="page-title">Real-Time Chat</h1>
          <p className="page-subtitle">
            Instant Socket.IO messaging in the General Chat Room.
          </p>
        </div>
      </div>

      <div className="chat-layout">
        <div className="card chat-main">
          <div className="chat-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
              <Hash size={18} color="#6d28d9" />
              <span>general</span>
            </div>

            <span className={`status-pill ${connected ? 'online' : 'offline'}`}>
              <span className="status-dot" />
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>

          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="empty-state" style={{ margin: 'auto' }}>
                <p>No messages yet. Say hello to everyone in #general!</p>
              </div>
            )}

            {messages.map((item) => {
              if (item.kind === 'system') {
                return (
                  <div key={item.id} className="chat-system-msg">
                    {item.text}
                  </div>
                );
              }

              const isOwn = item.userId === user?.id || item.username === user?.username;
              return (
                <div key={item.id} className={`chat-bubble-row ${isOwn ? 'own' : 'other'}`}>
                  <div className="chat-sender">
                    {isOwn ? 'You' : item.username}
                    {item.role === 'admin' ? ' (Admin)' : ''}
                  </div>
                  <div className="chat-bubble">{item.text}</div>
                  <div className="chat-time">
                    {new Date(item.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              );
            })}

            {typingUser && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                {typingUser} is typing...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input-bar" onSubmit={handleSend}>
            <input
              type="text"
              className="form-input"
              placeholder="Type a message in #general..."
              value={text}
              onChange={handleInputChange}
            />
            <button type="submit" className="btn btn-primary" disabled={!connected || !text.trim()}>
              <Send size={17} />
              <span>Send</span>
            </button>
          </form>
        </div>

        <div className="card chat-users-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <Users size={18} color="#1e3a8a" />
            <span>Online Users ({onlineUsers.length})</span>
          </div>

          <div className="online-users-list">
            {onlineUsers.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Waiting for users...
              </p>
            ) : (
              onlineUsers.map((u) => (
                <div key={u.userId || u.username} className="online-user-item">
                  <span
                    style={{
                      width: '9px',
                      height: '9px',
                      borderRadius: '50%',
                      background: '#10b981',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ overflow: 'hidden', flex: 1 }}>
                    <div
                      style={{
                        fontSize: '0.88rem',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {u.username} {u.username === user?.username ? '(You)' : ''}
                    </div>
                  </div>
                  {u.role === 'admin' && <span className="badge badge-purple">Admin</span>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Chat;
