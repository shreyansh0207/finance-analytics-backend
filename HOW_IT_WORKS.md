# How the Finance Backend Project Works

## 🏗️ Overall Architecture

The project follows a **3-tier architecture**:
1. **Frontend** (React-like SPA) - User interface
2. **Backend API** (Express.js) - Business logic and data processing
3. **Database** (SQLite) - Data storage

```
User Browser → Frontend (3001) → Backend API (3000) → SQLite Database
```

## 📊 Database Structure

### Tables and Relationships

```sql
-- Users Table
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password_hash TEXT,
    role_id INTEGER,
    status TEXT,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- Roles Table  
CREATE TABLE roles (
    id INTEGER PRIMARY KEY,
    name TEXT UNIQUE,
    permissions TEXT, -- JSON array like ["read_dashboard", "write_records"]
    created_at DATETIME
);

-- Financial Records Table
CREATE TABLE financial_records (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    amount DECIMAL(10,2),
    type TEXT CHECK(type IN ('income', 'expense')),
    category TEXT,
    date DATE,
    description TEXT,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Data Flow Example
1. User creates a financial record
2. Frontend sends POST request to `/api/financial-records`
3. Backend validates data and user permissions
4. Backend inserts record with user's ID
5. Database stores the record
6. Backend returns success response
7. Frontend updates UI

## 🔐 Authentication & Authorization System

### Login Process
```javascript
// 1. User submits login form
POST /api/auth/login
{
  "email": "admin@finance.com", 
  "password": "admin123"
}

// 2. Backend validates credentials
const user = await User.findByEmail(email);
const isValidPassword = await bcrypt.compare(password, user.password_hash);

// 3. Backend generates JWT token
const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });

// 4. Frontend stores token and sends with future requests
Authorization: Bearer <token>
```

### Permission System
```javascript
// Role permissions stored as JSON in database
{
  "viewer": ["read_dashboard", "read_records"],
  "analyst": ["read_dashboard", "read_records", "read_analytics"], 
  "admin": ["read_dashboard", "read_records", "read_analytics", "write_records", "manage_users"]
}

// Middleware checks permissions
const requirePermission = (permission) => async (req, res, next) => {
  const hasPermission = await User.hasPermission(req.user.id, permission);
  if (!hasPermission) return res.status(403).json({ error: 'Access denied' });
  next();
};
```

## 🚀 API Endpoints Breakdown

### Authentication Routes
```javascript
// Login - generates JWT token
POST /api/auth/login
→ Validates credentials → Returns token and user info

// Profile - gets current user info  
GET /api/auth/profile
→ Validates token → Returns user data with permissions
```

### Financial Records Routes
```javascript
// Get all records with filtering
GET /api/financial-records?type=income&category=Salary
→ Check permissions → Apply filters → Query database → Return records

// Create new record
POST /api/financial-records
→ Validate data → Check write permission → Insert with user_id → Return record

// Delete record
DELETE /api/financial-records/:id
→ Check ownership/admin → Delete record → Return success
```

### Dashboard Analytics
```javascript
// Comprehensive dashboard data
GET /api/dashboard
→ Aggregate data from multiple queries → Calculate summaries → Return dashboard object

// Summary statistics
{
  "total_income": 101850.75,
  "total_expenses": 38900.00,
  "net_balance": 62950.75,
  "total_records": 73
}

// Category breakdown
[
  {"category": "Salary", "income": 93000, "expense": 0},
  {"category": "Rent", "income": 0, "expense": 28200}
]
```

## 📱 Frontend Architecture

### Component Structure
```javascript
// Main components
- LoginPage          // Authentication
- Dashboard          // Analytics overview
- RecordsManager     // CRUD operations
- UserManager        // Admin only
- ProfileSettings    // User preferences

// Data flow
Component → API Call → Backend → Database → Response → Component State Update
```

### State Management
```javascript
// Simple state management with localStorage
class AppState {
  constructor() {
    this.user = null;
    this.token = null;
    this.loadFromStorage();
  }
  
  login(userData, token) {
    this.user = userData;
    this.token = token;
    this.saveToStorage();
  }
  
  logout() {
    this.user = null;
    this.token = null;
    this.clearStorage();
  }
}
```

## 🔍 Key Technical Features

### 1. Password Security
```javascript
// Password hashing with bcrypt
const hashedPassword = await bcrypt.hash(password, 10);

// Verification during login
const isValid = await bcrypt.compare(plainPassword, hashedPassword);
```

### 2. JWT Token Management
```javascript
// Token generation
const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });

// Token validation middleware
const decoded = jwt.verify(token, JWT_SECRET);
```

### 3. Input Validation
```javascript
// Joi schemas for validation
const userSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  username: Joi.string().alphanum().min(3).max(30).required()
});
```

### 4. Error Handling
```javascript
// Centralized error handling
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal Server Error' : 'Error',
    message: err.message
  });
};
```

## 📊 Data Processing Examples

### Dashboard Analytics Calculation
```javascript
// Monthly trends aggregation
SELECT 
  strftime('%Y-%m', date) as month,
  type,
  SUM(amount) as total,
  COUNT(*) as count
FROM financial_records
WHERE user_id = ? AND date BETWEEN ? AND ?
GROUP BY month, type
ORDER BY month DESC;

// Category breakdown
SELECT 
  type,
  category,
  SUM(amount) as total,
  COUNT(*) as count
FROM financial_records
WHERE user_id = ?
GROUP BY type, category
ORDER BY total DESC;
```

### Financial Record Processing
```javascript
// Create record with validation
const createRecord = async (recordData, userId) => {
  // 1. Validate input data
  const { amount, type, category, date, description } = recordData;
  if (!['income', 'expense'].includes(type)) {
    throw new Error('Invalid type');
  }
  
  // 2. Check user permissions
  const canWrite = await User.hasPermission(userId, 'write_records');
  if (!canWrite) throw new Error('Insufficient permissions');
  
  // 3. Insert record
  const result = await db.run(
    'INSERT INTO financial_records (user_id, amount, type, category, date, description) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, amount, type, category, date, description]
  );
  
  // 4. Return created record
  return await FinancialRecord.findById(result.id);
};
```

## 🔐 Security Measures

### 1. Authentication Security
- **Password Hashing**: bcrypt with 10 salt rounds
- **JWT Tokens**: 24-hour expiration
- **Secure Headers**: Helmet middleware
- **CORS Protection**: Configured for frontend domain

### 2. Authorization Security
- **Role-Based Access**: Permission checks on all protected routes
- **Data Isolation**: Users only see their own records (except admins)
- **Input Validation**: Joi schemas prevent malicious input
- **SQL Injection Prevention**: Parameterized queries

### 3. Session Management
```javascript
// Token-based stateless authentication
// No server-side session storage
// Tokens stored securely in localStorage
// Automatic logout on token expiration
```

## 📈 Performance Considerations

### Database Optimization
```sql
-- Indexes for performance
CREATE INDEX idx_financial_records_user_id ON financial_records(user_id);
CREATE INDEX idx_financial_records_date ON financial_records(date DESC);
CREATE INDEX idx_users_email ON users(email);
```

### API Response Optimization
```javascript
// Pagination for large datasets
GET /api/financial-records?limit=50&offset=100

// Selective field returns
SELECT id, amount, type, category, date FROM financial_records;

// Aggregated queries instead of multiple requests
// Single dashboard endpoint returns all needed data
```

## 🔄 Request-Response Flow

### Example: Creating a Financial Record
```
1. User fills out form in frontend
2. Frontend validates form data
3. Frontend sends POST request:
   POST /api/financial-records
   Headers: Authorization: Bearer <token>
   Body: { amount: 1000, type: "income", category: "Salary", date: "2024-01-15" }

4. Backend middleware:
   - Helmet security headers applied
   - CORS check passed
   - JSON body parsed
   - JWT token validated
   - User permissions checked (write_records)

5. Backend route handler:
   - Input validation (Joi schema)
   - Database insert with user_id
   - Error handling
   - Response: { message: "Record created", record: {...} }

6. Frontend receives response:
   - Updates local state
   - Refreshes data display
   - Shows success message
```

## 🛠️ Development Workflow

### File Organization
```
src/
├── app.js              # Main Express server
├── database/
│   ├── connection.js    # SQLite connection management
│   └── init.js         # Database initialization
├── models/
│   ├── User.js         # User data operations
│   ├── FinancialRecord.js # Financial record operations
│   └── Role.js         # Role management
├── middleware/
│   ├── auth.js         # Authentication middleware
│   ├── validation.js   # Input validation
│   └── errorHandler.js # Error handling
└── routes/
    ├── auth.js         # Authentication routes
    ├── users.js        # User management routes
    ├── financialRecords.js # Record CRUD routes
    └── dashboard.js    # Analytics routes
```

### Data Models
```javascript
// User Model - handles all user-related database operations
class User {
  static async create(userData) { /* ... */ }
  static async findByEmail(email) { /* ... */ }
  static async hasPermission(userId, permission) { /* ... */ }
}

// Financial Record Model - handles financial data operations
class FinancialRecord {
  static async create(recordData) { /* ... */ }
  static async findAll(filters) { /* ... */ }
  static async getDashboardSummary(filters) { /* ... */ }
}
```

## 🎯 Key Design Decisions

### 1. SQLite vs MongoDB
- **Chosen SQLite**: Simple, file-based, no external dependencies
- **Advantages**: Easy setup, reliable, ACID compliant
- **Trade-offs**: Single file size limit, less scalable than MongoDB

### 2. JWT vs Sessions
- **Chosen JWT**: Stateless, scalable, mobile-friendly
- **Advantages**: No server session storage, easy to scale
- **Trade-offs**: Cannot revoke tokens before expiration

### 3. Role-Based Access Control
- **Design**: Permission arrays stored in roles table
- **Flexibility**: Easy to add new permissions
- **Security**: Granular control over user actions

### 4. API Design
- **RESTful**: Standard HTTP methods and status codes
- **Consistent**: Uniform response format
- **Documented**: Clear endpoint descriptions

## 🚀 Deployment Considerations

### Environment Variables
```env
PORT=3000
JWT_SECRET=your-production-secret
DB_PATH=./finance.db
NODE_ENV=production
```

### Production Setup
1. **Database**: SQLite file with proper backups
2. **Security**: HTTPS, strong JWT secret, rate limiting
3. **Monitoring**: Health checks, error logging
4. **Scaling**: Load balancer + multiple instances

## 📚 Learning Points

This project demonstrates:
- **Full-stack development**: Frontend + Backend + Database
- **Authentication systems**: JWT, password hashing, role-based access
- **API design**: RESTful endpoints, validation, error handling
- **Database design**: Relationships, indexing, aggregation queries
- **Security practices**: Input validation, authorization, secure headers
- **Modern JavaScript**: ES6+, async/await, modular architecture

The system is production-ready and demonstrates professional backend development practices while remaining simple enough to understand and modify.
