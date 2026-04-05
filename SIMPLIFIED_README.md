# Finance Backend - Simplified Version

A clean, simple, and easy-to-understand finance management system with MongoDB.

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up MongoDB
```bash
# Option A: Local MongoDB
docker run --name finance-mongo -p 27017:27017 -d mongo:latest

# Option B: MongoDB Atlas (Cloud)
# Get free cluster at https://www.mongodb.com/cloud/atlas
```

### 3. Configure Environment
```bash
# Create .env file
echo "MONGO_URI=mongodb://localhost:27017" > .env
echo "JWT_SECRET=your-secret-key" >> .env
```

### 4. Start Server
```bash
# Simple version (recommended)
npm run start-simple

# Or with data seeding
npm run seed-simple && npm run start-simple
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get current user

### Financial Records
- `GET /api/financial-records` - Get all records
- `POST /api/financial-records` - Create record
- `DELETE /api/financial-records/:id` - Delete record

### Dashboard
- `GET /api/dashboard` - Get dashboard data

### Users (Admin Only)
- `GET /api/users` - Get all users
- `POST /api/users` - Create user

### System
- `GET /api/health` - Health check

## 🔐 Role-Based Access Control

| Role | Permissions |
|------|-------------|
| **Viewer** | View dashboard, View records |
| **Analyst** | View dashboard, View records, View analytics |
| **Admin** | Full access |

## 📊 Sample Data

The system comes with sample data:

### Users
- **Admin**: admin@finance.com / admin123
- **Viewer**: viewer@example.com / password123  
- **Analyst**: analyst@example.com / password123
- **Admin2**: admin2@example.com / password123

### Financial Records
- Income records (Salary, Freelance)
- Expense records (Rent, Groceries, Utilities)

## 🏗️ Architecture

### Simple Structure
```
src/
├── app-simple.js          # Main application (single file)
├── seed-simple.js         # Data seeder
└── middleware/           # Reusable components
```

### Database Schema
```javascript
// Users Collection
{
  _id: ObjectId,
  username: String,
  email: String,
  password_hash: String,
  role_id: ObjectId,
  status: String, // 'active' | 'inactive'
  created_at: Date
}

// Roles Collection  
{
  _id: ObjectId,
  name: String, // 'viewer' | 'analyst' | 'admin'
  permissions: Array, // ['read_dashboard', 'read_records', ...]
  created_at: Date
}

// Financial Records Collection
{
  _id: ObjectId,
  user_id: ObjectId,
  amount: Number,
  type: String, // 'income' | 'expense'
  category: String,
  date: Date,
  description: String,
  created_at: Date
}
```

## 🔧 Features

### ✅ Core Features
- **Authentication**: JWT-based login
- **Authorization**: Role-based permissions
- **Financial Records**: CRUD operations
- **Dashboard**: Summary statistics
- **User Management**: Admin user controls
- **Data Validation**: Input sanitization
- **Error Handling**: Proper HTTP responses

### 🛡️ Security Features
- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: Secure authentication
- **Input Validation**: Email/password validation
- **Permission Checks**: Middleware-based access control
- **CORS**: Cross-origin security
- **Helmet**: Security headers

## 📱 Frontend Integration

### Authentication Flow
```javascript
// Login
const response = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});

const { token, user } = await response.json();
localStorage.setItem('token', token);
```

### API Usage
```javascript
// Get dashboard
const dashboard = await fetch('/api/dashboard', {
  headers: { 'Authorization': `Bearer ${token}` }
});

// Create record
const record = await fetch('/api/financial-records', {
  method: 'POST',
  headers: { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    amount: 1000,
    type: 'income',
    category: 'Salary',
    date: '2024-01-15',
    description: 'Monthly salary'
  })
});
```

## 🚦 Deployment

### Environment Variables
```env
MONGO_URI=mongodb://localhost:27017
DB_NAME=finance_db
JWT_SECRET=your-production-secret
PORT=3000
NODE_ENV=production
```

### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "run", "start-simple"]
```

### Docker Compose
```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - MONGO_URI=mongodb://mongo:27017
      - JWT_SECRET=your-secret
    depends_on:
      - mongo
  
  mongo:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db

volumes:
  mongo_data:
```

## 🧪 Testing

### Manual Testing
```bash
# Health check
curl http://localhost:3000/api/health

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@finance.com","password":"admin123"}'

# Get records (with token)
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:3000/api/financial-records
```

### Automated Testing
```javascript
// Test script example
const test = async () => {
  const login = await fetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'admin@finance.com',
      password: 'admin123'
    })
  });
  
  const { token } = await login.json();
  
  const dashboard = await fetch('/api/dashboard', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  console.log('Dashboard data:', await dashboard.json());
};
```

## 🔍 Monitoring

### Health Checks
```bash
# Server health
curl http://localhost:3000/api/health

# Response
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Logging
- Server logs show connection status
- Error logging with stack traces
- Request/response logging for debugging

## 🚨 Troubleshooting

### Common Issues

#### MongoDB Connection Failed
```bash
# Check if MongoDB is running
docker ps | grep mongo

# Check logs
docker logs finance-mongo

# Restart MongoDB
docker restart finance-mongo
```

#### Authentication Failed
```bash
# Check user exists in database
mongosh finance_db --eval "db.users.findOne({email: 'admin@finance.com'})"

# Reset admin password
node -e "
const bcrypt = require('bcryptjs');
console.log('New hash:', bcrypt.hashSync('admin123', 10));
"
```

#### Permission Denied
```bash
# Check user role
mongosh finance_db --eval "
const user = db.users.findOne({email: 'viewer@example.com'});
const role = db.roles.findOne({_id: user.role_id});
console.log('User role:', role.name);
console.log('Permissions:', role.permissions);
"
```

### Performance Tips
1. **Index Database**: Already created automatically
2. **Limit Results**: Use pagination for large datasets
3. **Cache Responses**: Implement Redis for frequent queries
4. **Monitor Memory**: Use MongoDB Atlas monitoring

## 📈 Scaling

### Database Scaling
- **Replica Sets**: For high availability
- **Sharding**: For horizontal scaling
- **Atlas**: Managed cloud solution

### Application Scaling
- **Load Balancer**: nginx or cloud LB
- **Multiple Instances**: Docker/Kubernetes
- **CDN**: For static assets

## 🔄 Migration

### From SQLite
```bash
# Export SQLite data
sqlite3 finance.db .dump > backup.sql

# Import to MongoDB (custom script)
node migrate-sqlite-to-mongo.js
```

### To MongoDB Atlas
```env
# Update .env
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/finance_db
```

## 📚 Documentation

- [MongoDB Node.js Driver](https://mongodb.github.io/node-mongodb-native/)
- [Express.js](https://expressjs.com/)
- [JWT](https://jwt.io/)
- [bcrypt](https://www.npmjs.com/package/bcryptjs)

## 🤝 Contributing

### Development Setup
```bash
git clone <repo>
cd finance-backend
npm install
npm run start-simple
```

### Code Style
- Simple, readable code
- Clear function names
- Consistent error handling
- Minimal dependencies

### Adding Features
1. Create new route in `app-simple.js`
2. Add permission check if needed
3. Update documentation
4. Add tests

## 📄 License

MIT License - Feel free to use for commercial or personal projects.

---

## 🎯 Summary

This simplified version provides:

✅ **All Core Features** - Complete finance management
✅ **Easy Setup** - One command to start
✅ **Clean Code** - Simple and maintainable  
✅ **Good Security** - Authentication and authorization
✅ **MongoDB Ready** - Scalable database
✅ **Production Ready** - Error handling and monitoring

Perfect for learning, prototyping, or small to medium applications.
