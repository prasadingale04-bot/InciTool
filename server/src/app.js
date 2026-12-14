const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const reportRoutes = require('./routes/reports');
const caseRoutes = require('./routes/cases');
const messageRoutes = require('./routes/messages');
const notificationRoutes = require('./routes/notifications');
const dashboardRoutes = require('./routes/dashboard');
const auditLogRoutes = require('./routes/auditLogs');
const attachmentRoutes = require('./routes/attachments');
const coordinatorRoutes = require('./routes/coordinator');
const caseReportRoutes = require('./routes/caseReports');
const counsellingRoutes = require('./routes/counselling');
const feedbackRoutes = require('./routes/feedback');
const documentRoutes = require('./routes/documents');
const noteRoutes = require('./routes/notes');

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
});
app.use('/api/auth/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/attachments', attachmentRoutes);
app.use('/api/coordinator', coordinatorRoutes);
app.use('/api/counselling', counsellingRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/notes', noteRoutes);
// Case report generator — mounted with :caseId param
app.use('/api/cases/:caseId/reports', caseReportRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'InciTool API is running' });
});

// Error handling middleware (should be last)
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

module.exports = app;
