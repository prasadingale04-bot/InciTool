require('dotenv').config();
const app = require('./app');
const connectDatabase = require('./config/database');
const http = require('http');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 5000;

// Connect to database
connectDatabase();

// Create HTTP server
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-case', (caseId) => {
    socket.join(`case-${caseId}`);
    console.log(`User joined case ${caseId}`);
  });

  socket.on('leave-case', (caseId) => {
    socket.leave(`case-${caseId}`);
    console.log(`User left case ${caseId}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Make io globally accessible for controllers
global.io = io;

// Scheduled email reminders (deadline + pending-action digests).
// Runs every 6 hours; individual sends are deduplicated daily.
const emailService = require('./services/emailService');
if (emailService.isEmailConfigured()) {
  const REMINDER_INTERVAL = 6 * 60 * 60 * 1000;
  setInterval(() => {
    emailService.runEmailReminders()
      .then((r) => console.log('[email] reminder run:', JSON.stringify(r)))
      .catch((e) => console.error('[email] reminder run failed:', e.message));
  }, REMINDER_INTERVAL);
  // First run 60s after boot so the server is fully up first
  setTimeout(() => {
    emailService.runEmailReminders()
      .then((r) => console.log('[email] initial reminder run:', JSON.stringify(r)))
      .catch((e) => console.error('[email] initial reminder run failed:', e.message));
  }, 60 * 1000);
  console.log('[email] Resend SMTP configured — scheduled reminders enabled');
} else {
  console.log('[email] RESEND_API_KEY not set — email notifications disabled (logged as skipped)');
}

// Start server
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
