const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { verifyToken, authorize } = require('./middleware/auth');
const authController = require('./controllers/authController');
const studentController = require('./controllers/studentController');
const jobController = require('./controllers/jobController');
const applicationController = require('./controllers/applicationController');
const adminController = require('./controllers/adminController');

const app = express();
const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors());
app.use(express.json());

// Logger middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Authentication Routes
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);

// Student Routes
app.get('/api/students/profile', verifyToken, authorize(['student']), studentController.getProfile);
app.put('/api/students/profile', verifyToken, authorize(['student']), studentController.updateProfile);
app.get('/api/students/rankings', verifyToken, studentController.getRankings);
app.get('/api/students/eligible-jobs', verifyToken, authorize(['student']), jobController.getEligibleJobs);

// Job Routes
app.post('/api/jobs', verifyToken, authorize(['company', 'admin']), jobController.postJob);
app.get('/api/jobs', verifyToken, jobController.getAllJobs);

// Application Routes
app.post('/api/applications', verifyToken, authorize(['student']), applicationController.applyForJob);
app.get('/api/applications/student', verifyToken, authorize(['student']), applicationController.getStudentApplications);
app.get('/api/applications/company', verifyToken, authorize(['company']), applicationController.getCompanyApplications);
app.put('/api/applications/:id/status', verifyToken, authorize(['company', 'admin']), applicationController.updateStatus);

// Interview Routes
app.post('/api/interviews', verifyToken, authorize(['company']), applicationController.scheduleInterview);
app.get('/api/interviews', verifyToken, applicationController.getInterviews);

// Admin Routes
app.get('/api/admin/stats', verifyToken, authorize(['admin']), adminController.getDashboardStats);
app.get('/api/admin/audit-logs', verifyToken, authorize(['admin']), adminController.getAuditLogs);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Smart Placement System Backend is running on port ${PORT}`);
});
