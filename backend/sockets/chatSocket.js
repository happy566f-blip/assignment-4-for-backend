const jwt = require('jsonwebtoken');
const appEvents = require('../utils/eventEmitter');

const GENERAL_ROOM = 'general';

// Track active socket connections: socketId -> { socketId, userId, username, role }
const onlineUsers = new Map();

const getUniqueOnlineUsers = () => {
  const byUser = new Map();
  for (const entry of onlineUsers.values()) {
    byUser.set(entry.userId || entry.username, {
      userId: entry.userId,
      username: entry.username,
      role: entry.role,
    });
  }
  return Array.from(byUser.values());
};

const setupChatSocket = (io) => {
  // Optional JWT authentication middleware for Socket.IO connections
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;

    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = {
        userId: decoded.id,
        username: decoded.username,
        role: decoded.role,
      };
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, username, role } = socket.user;

    console.log(`User connected: ${username} (${socket.id})`);
    appEvents.emit('userConnected', { socketId: socket.id, username });

    // Join the General Chat Room
    socket.join(GENERAL_ROOM);
    onlineUsers.set(socket.id, { socketId: socket.id, userId, username, role });
    console.log(`${username} joined room ${GENERAL_ROOM}`);

    // Broadcast updated online users list
    io.to(GENERAL_ROOM).emit('onlineUsers', getUniqueOnlineUsers());

    // Notify room of join
    io.to(GENERAL_ROOM).emit('chatNotification', {
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'join',
      username,
      text: `${username} joined the ${GENERAL_ROOM} chat`,
      timestamp: new Date().toISOString(),
    });

    // Handle incoming chat messages
    socket.on('sendMessage', (payload) => {
      const text = typeof payload === 'string' ? payload : payload?.text;
      if (!text || !text.trim()) return;

      const messageData = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId,
        username,
        role,
        room: GENERAL_ROOM,
        text: text.trim(),
        timestamp: new Date().toISOString(),
      };

      console.log(`[${GENERAL_ROOM}] ${username}: ${messageData.text}`);
      io.to(GENERAL_ROOM).emit('receiveMessage', messageData);
    });

    // Handle typing indicator
    socket.on('typing', (isTyping) => {
      socket.to(GENERAL_ROOM).emit('userTyping', {
        username,
        isTyping: Boolean(isTyping),
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      onlineUsers.delete(socket.id);
      console.log(`User disconnected: ${username} (${socket.id})`);
      appEvents.emit('userDisconnected', { socketId: socket.id, username });

      io.to(GENERAL_ROOM).emit('onlineUsers', getUniqueOnlineUsers());
      io.to(GENERAL_ROOM).emit('chatNotification', {
        id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'leave',
        username,
        text: `${username} left the ${GENERAL_ROOM} chat`,
        timestamp: new Date().toISOString(),
      });
    });
  });
};

module.exports = setupChatSocket;
