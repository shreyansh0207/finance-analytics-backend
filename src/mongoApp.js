require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { dbConnection, User, FinancialRecord, Role, DB_TYPE } = require('./config/database');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const roleRoutes = require('./routes/roles');
const financialRecordRoutes = require('./routes/financialRecords');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database type middleware - add to all requests
app.use((req, res, next) => {
  req.dbType = DB_TYPE;
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/financial-records', financialRecordRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: DB_TYPE
  });
});

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'Finance Backend API',
    version: '1.0.0',
    database: DB_TYPE,
    endpoints: {
      auth: {
        'POST /api/auth/login': 'Login user',
        'GET /api/auth/profile': 'Get current user profile'
      },
      users: {
        'GET /api/users': 'Get all users (admin only)',
        'GET /api/users/:id': 'Get user by ID (admin only)',
        'POST /api/users': 'Create user (admin only)',
        'PUT /api/users/:id': 'Update user (admin only)',
        'DELETE /api/users/:id': 'Delete user (admin only)',
        'PUT /api/users/password': 'Update own password'
      },
      roles: {
        'GET /api/roles': 'Get all roles (admin only)',
        'GET /api/roles/:id': 'Get role by ID (admin only)',
        'POST /api/roles': 'Create role (admin only)',
        'PUT /api/roles/:id': 'Update role (admin only)',
        'DELETE /api/roles/:id': 'Delete role (admin only)',
        'GET /api/roles/:id/users': 'Get users by role (admin only)'
      },
      financialRecords: {
        'GET /api/financial-records': 'Get all financial records',
        'GET /api/financial-records/:id': 'Get financial record by ID',
        'POST /api/financial-records': 'Create financial record',
        'PUT /api/financial-records/:id': 'Update financial record',
        'DELETE /api/financial-records/:id': 'Delete financial record',
        'GET /api/financial-records/summary/stats': 'Get summary statistics',
        'GET /api/financial-records/summary/categories': 'Get category-wise summary',
        'GET /api/financial-records/summary/trends': 'Get monthly trends',
        'GET /api/financial-records/summary/recent': 'Get recent activity'
      },
      dashboard: {
        'GET /api/dashboard': 'Get comprehensive dashboard data',
        'GET /api/dashboard/overview': 'Get quick dashboard overview'
      }
    }
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    await dbConnection.connect();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Database: ${DB_TYPE}`);
      console.log(`API Documentation: http://localhost:${PORT}/api`);
      console.log(`Health Check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await dbConnection.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await dbConnection.close();
  process.exit(0);
});

startServer();

module.exports = app;
