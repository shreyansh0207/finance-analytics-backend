require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'finance_db';

let db, client;

// Simple middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Database connection
async function connectDB() {
  try {
    client = new MongoClient(MONGO_URI);
    await client.connect();
    db = client.db(DB_NAME);
    console.log('✅ MongoDB connected');
    
    // Create indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ username: 1 }, { unique: true });
    await db.collection('financial_records').createIndex({ user_id: 1 });
    await db.collection('financial_records').createIndex({ date: -1 });
    
    await initDefaultData();
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

// Initialize default data
async function initDefaultData() {
  // Create default roles
  const roles = [
    { name: 'viewer', permissions: ['read_dashboard', 'read_records'] },
    { name: 'analyst', permissions: ['read_dashboard', 'read_records', 'read_analytics'] },
    { name: 'admin', permissions: ['read_dashboard', 'read_records', 'read_analytics', 'write_records', 'manage_users'] }
  ];

  for (const role of roles) {
    await db.collection('roles').updateOne(
      { name: role.name },
      { $setOnInsert: role },
      { upsert: true }
    );
  }

  // Create admin user
  const adminRole = await db.collection('roles').findOne({ name: 'admin' });
  const adminPassword = await bcrypt.hash('admin123', 10);
  
  await db.collection('users').updateOne(
    { email: 'admin@finance.com' },
    {
      $setOnInsert: {
        username: 'admin',
        email: 'admin@finance.com',
        password_hash: adminPassword,
        role_id: adminRole._id,
        status: 'active',
        created_at: new Date()
      }
    },
    { upsert: true }
  );

  console.log('✅ Default data initialized');
}

// Simple JWT middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// Permission check middleware
function requirePermission(permission) {
  return async (req, res, next) => {
    const user = await db.collection('users').findOne({ _id: ObjectId(req.user.userId) });
    if (!user) return res.status(401).json({ error: 'User not found' });

    const role = await db.collection('roles').findOne({ _id: user.role_id });
    if (!role || !role.permissions.includes(permission)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    req.userRole = role;
    next();
  };
}

// Validation helpers
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
  return password && password.length >= 6;
}

function validateAmount(amount) {
  return !isNaN(amount) && parseFloat(amount) > 0;
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Authentication
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await db.collection('users').findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.status !== 'active') {
      return res.status(401).json({ error: 'Account inactive' });
    }

    const role = await db.collection('roles').findOne({ _id: user.role_id });
    
    const token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '24h' });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role_name: role.name,
        permissions: role.permissions
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const user = await db.collection('users').findOne({ _id: ObjectId(req.user.userId) });
    const role = await db.collection('roles').findOne({ _id: user.role_id });
    
    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role_name: role.name,
        permissions: role.permissions,
        status: user.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// Financial Records
app.get('/api/financial-records', authenticateToken, requirePermission('read_records'), async (req, res) => {
  try {
    const { type, category, date_from, date_to } = req.query;
    const query = {};
    
    // Non-admin users can only see their records
    if (req.userRole.name !== 'admin') {
      query.user_id = ObjectId(req.user.userId);
    }
    
    if (type) query.type = type;
    if (category) query.category = category;
    if (date_from || date_to) {
      query.date = {};
      if (date_from) query.date.$gte = new Date(date_from);
      if (date_to) query.date.$lte = new Date(date_to);
    }

    const records = await db.collection('financial_records')
      .find(query)
      .sort({ date: -1, created_at: -1 })
      .toArray();

    // Populate user info
    const populatedRecords = await Promise.all(
      records.map(async (record) => {
        const user = await db.collection('users').findOne({ _id: record.user_id });
        return {
          id: record._id,
          amount: record.amount,
          type: record.type,
          category: record.category,
          date: record.date.toISOString().split('T')[0],
          description: record.description || '',
          created_by_username: user?.username || 'Unknown'
        };
      })
    );

    res.json({ records: populatedRecords });
  } catch (error) {
    console.error('Get records error:', error);
    res.status(500).json({ error: 'Failed to get records' });
  }
});

app.post('/api/financial-records', authenticateToken, requirePermission('write_records'), async (req, res) => {
  try {
    const { amount, type, category, date, description } = req.body;

    if (!validateAmount(amount) || !type || !category || !date) {
      return res.status(400).json({ error: 'Invalid input data' });
    }

    const record = {
      user_id: ObjectId(req.user.userId),
      amount: parseFloat(amount),
      type,
      category,
      date: new Date(date),
      description: description || '',
      created_at: new Date()
    };

    const result = await db.collection('financial_records').insertOne(record);
    
    const user = await db.collection('users').findOne({ _id: ObjectId(req.user.userId) });
    
    res.status(201).json({
      message: 'Record created',
      record: {
        id: result.insertedId,
        amount: record.amount,
        type: record.type,
        category: record.category,
        date: record.date.toISOString().split('T')[0],
        description: record.description,
        created_by_username: user.username
      }
    });
  } catch (error) {
    console.error('Create record error:', error);
    res.status(500).json({ error: 'Failed to create record' });
  }
});

app.delete('/api/financial-records/:id', authenticateToken, requirePermission('write_records'), async (req, res) => {
  try {
    const recordId = req.params.id;
    
    // Check if record exists and user has permission
    const record = await db.collection('financial_records').findOne({ _id: ObjectId(recordId) });
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Non-admin users can only delete their records
    if (req.userRole.name !== 'admin' && record.user_id.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await db.collection('financial_records').deleteOne({ _id: ObjectId(recordId) });
    res.json({ message: 'Record deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete record' });
  }
});

// Dashboard
app.get('/api/dashboard', authenticateToken, requirePermission('read_dashboard'), async (req, res) => {
  try {
    const query = {};
    if (req.userRole.name !== 'admin') {
      query.user_id = ObjectId(req.user.userId);
    }

    // Summary statistics
    const summary = await db.collection('financial_records').aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          total_income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
          total_expenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
          total_records: { $sum: 1 },
          income_count: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, 1, 0] } },
          expense_count: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, 1, 0] } }
        }
      }
    ]).toArray();

    const summaryData = summary[0] || {
      total_income: 0,
      total_expenses: 0,
      total_records: 0,
      income_count: 0,
      expense_count: 0
    };
    summaryData.net_balance = summaryData.total_income - summaryData.total_expenses;

    // Category breakdown
    const categories = await db.collection('financial_records').aggregate([
      { $match: query },
      {
        $group: {
          _id: { type: '$type', category: '$category' },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          type: '$_id.type',
          category: '$_id.category',
          total: 1,
          count: 1
        }
      }
    ]).toArray();

    // Recent activity
    const recent = await db.collection('financial_records')
      .find(query)
      .sort({ created_at: -1 })
      .limit(5)
      .toArray();

    const recentActivity = await Promise.all(
      recent.map(async (record) => {
        const user = await db.collection('users').findOne({ _id: record.user_id });
        return {
          id: record._id,
          amount: record.amount,
          type: record.type,
          category: record.category,
          date: record.date.toISOString().split('T')[0],
          description: record.description || '',
          created_by_username: user?.username || 'Unknown'
        };
      })
    );

    res.json({
      dashboard: {
        summary: summaryData,
        categories,
        recent_activity: recentActivity
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to get dashboard data' });
  }
});

// User Management (Admin only)
app.get('/api/users', authenticateToken, requirePermission('manage_users'), async (req, res) => {
  try {
    const users = await db.collection('users')
      .find({})
      .sort({ created_at: -1 })
      .toArray();

    const populatedUsers = await Promise.all(
      users.map(async (user) => {
        const role = await db.collection('roles').findOne({ _id: user.role_id });
        return {
          id: user._id,
          username: user.username,
          email: user.email,
          role_name: role.name,
          status: user.status,
          created_at: user.created_at
        };
      })
    );

    res.json({ users: populatedUsers });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get users' });
  }
});

app.post('/api/users', authenticateToken, requirePermission('manage_users'), async (req, res) => {
  try {
    const { username, email, password, role_id } = req.body;

    if (!username || !email || !password || !role_id) {
      return res.status(400).json({ error: 'All fields required' });
    }

    if (!validateEmail(email) || !validatePassword(password)) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const existingUser = await db.collection('users').findOne({ 
      $or: [{ email }, { username }] 
    });
    
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      username,
      email,
      password_hash: hashedPassword,
      role_id: ObjectId(role_id),
      status: 'active',
      created_at: new Date()
    };

    const result = await db.collection('users').insertOne(newUser);
    
    const role = await db.collection('roles').findOne({ _id: ObjectId(role_id) });
    
    res.status(201).json({
      message: 'User created',
      user: {
        id: result.insertedId,
        username,
        email,
        role_name: role.name,
        status: 'active'
      }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Error handling
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Simple Finance Server running on port ${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}/api`);
    console.log(`🔑 Default login: admin@finance.com / admin123`);
  });
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down...');
  if (client) await client.close();
  process.exit(0);
});

startServer();
