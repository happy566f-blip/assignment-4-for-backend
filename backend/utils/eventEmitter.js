const EventEmitter = require('events');

class AppEventEmitter extends EventEmitter {}

const appEvents = new AppEventEmitter();

const formatTime = () => new Date().toISOString();

appEvents.on('userRegistered', ({ id, username, email, role }) => {
  console.log(`[EVENT][${formatTime()}] userRegistered -> ${username} (${email}) [role: ${role}, id: ${id}]`);
});

appEvents.on('userLoggedIn', ({ id, username, email, role }) => {
  console.log(`[EVENT][${formatTime()}] userLoggedIn -> ${username} (${email}) [role: ${role}, id: ${id}]`);
});

appEvents.on('noteCreated', ({ noteId, title, ownerId }) => {
  console.log(`[EVENT][${formatTime()}] noteCreated -> "${title}" (noteId: ${noteId}, owner: ${ownerId})`);
});

appEvents.on('noteUpdated', ({ noteId, title, ownerId }) => {
  console.log(`[EVENT][${formatTime()}] noteUpdated -> "${title}" (noteId: ${noteId}, owner: ${ownerId})`);
});

appEvents.on('noteDeleted', ({ noteId, title, ownerId }) => {
  console.log(`[EVENT][${formatTime()}] noteDeleted -> "${title}" (noteId: ${noteId}, owner: ${ownerId})`);
});

appEvents.on('userConnected', ({ socketId, username }) => {
  console.log(`[EVENT][${formatTime()}] userConnected -> ${username} (socket: ${socketId})`);
});

appEvents.on('userDisconnected', ({ socketId, username }) => {
  console.log(`[EVENT][${formatTime()}] userDisconnected -> ${username} (socket: ${socketId})`);
});

module.exports = appEvents;
