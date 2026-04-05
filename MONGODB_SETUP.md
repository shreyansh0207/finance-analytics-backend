# MongoDB Integration Guide

This guide shows how to migrate from SQLite to MongoDB for the Finance Backend system.

## 🚀 Quick Start

### 1. Install MongoDB Dependencies
```bash
npm install mongodb
```

### 2. Set up MongoDB
Choose one of the following options:

#### Option A: Local MongoDB
```bash
# Install MongoDB locally
# Windows: Download from mongodb.com
# macOS: brew install mongodb-community
# Linux: sudo apt-get install mongodb

# Start MongoDB service
# Windows: Start MongoDB service
# macOS: brew services start mongodb/brew
# Linux: sudo systemctl start mongod
```

#### Option B: MongoDB Atlas (Cloud)
1. Sign up at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Get your connection string
4. Add it to your .env file

#### Option C: Docker
```bash
docker run --name finance-mongo -p 27017:27017 -d mongo:latest
```

### 3. Configure Environment
Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` to use MongoDB:
```env
DB_TYPE=mongodb
MONGO_URI=mongodb://localhost:27017
MONGO_DB_NAME=finance_db
```

### 4. Initialize MongoDB Database
```bash
npm run init-mongo
```

### 5. Seed Sample Data
```bash
npm run seed-mongo
```

### 6. Start the Server
```bash
# Use the MongoDB-enabled app
node src/mongoApp.js

# Or add to package.json:
# "start-mongo": "node src/mongoApp.js"
```

## 📊 MongoDB vs SQLite Comparison

| Feature | SQLite | MongoDB |
|---------|--------|---------|
| **Type** | Relational SQL | Document NoSQL |
| **Schema** | Fixed tables | Flexible documents |
| **Scalability** | Single file | Horizontal scaling |
| **Performance** | Fast for small datasets | Excellent for large datasets |
| **Queries** | SQL | Aggregation pipelines |
| **Relationships** | Foreign keys | References & $lookup |
| **Indexing** | B-tree indexes | Rich indexing options |

## 🔧 MongoDB Schema Design

### Users Collection
```javascript
{
  _id: ObjectId,
  username: String,
  email: String,
  password_hash: String,
  role_id: ObjectId,
  status: String, // 'active' | 'inactive'
  created_at: Date,
  updated_at: Date
}
```

### Roles Collection
```javascript
{
  _id: ObjectId,
  name: String, // 'viewer' | 'analyst' | 'admin'
  permissions: Array, // ['read_dashboard', 'read_records', ...]
  created_at: Date
}
```

### Financial Records Collection
```javascript
{
  _id: ObjectId,
  user_id: ObjectId,
  amount: Number,
  type: String, // 'income' | 'expense'
  category: String,
  date: Date,
  description: String,
  created_at: Date,
  updated_at: Date
}
```

## 🔄 Migration Benefits

### Advantages of MongoDB:
1. **Scalability**: Easy horizontal scaling
2. **Flexibility**: Document structure allows for easy schema changes
3. **Performance**: Excellent for read-heavy operations
4. **Aggregation**: Powerful data processing pipelines
5. **Cloud Integration**: Native cloud support with Atlas

### When to Choose MongoDB:
- Large datasets expected
- Need for horizontal scaling
- Complex analytics requirements
- Cloud deployment preferred
- Flexible schema needed

### When to Stick with SQLite:
- Simple applications
- Single-user or small team
- No scaling requirements
- Prefer SQL queries
- Want file-based database

## 🛠️ Advanced MongoDB Features

### Indexing Strategy
```javascript
// Automatically created indexes
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ username: 1 }, { unique: true })
db.financial_records.createIndex({ user_id: 1 })
db.financial_records.createIndex({ date: -1 })
db.financial_records.createIndex({ type: 1, category: 1 })
```

### Aggregation Pipelines
```javascript
// Monthly trends example
db.financial_records.aggregate([
  { $match: { user_id: ObjectId("...") } },
  {
    $group: {
      _id: {
        month: { $dateToString: { format: "%Y-%m", date: "$date" } },
        type: "$type"
      },
      total: { $sum: "$amount" },
      count: { $sum: 1 }
    }
  },
  { $sort: { month: -1, type: 1 } }
])
```

### Population (Join-like behavior)
```javascript
// Get records with user information
db.financial_records.aggregate([
  { $match: { user_id: ObjectId("...") } },
  {
    $lookup: {
      from: "users",
      localField: "user_id",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" }
])
```

## 🔒 Security Considerations

### MongoDB Security
1. **Authentication**: Enable auth in MongoDB
2. **Network Security**: Use firewalls and VPNs
3. **Encryption**: Use TLS/SSL connections
4. **Access Control**: Implement role-based access in MongoDB
5. **Audit Logs**: Enable MongoDB audit logs

### Connection Security
```env
# Use secure connection strings
MONGO_URI=mongodb://username:password@localhost:27017/finance_db?authSource=admin

# For MongoDB Atlas
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/finance_db?retryWrites=true&w=majority&ssl=true
```

## 📈 Performance Optimization

### MongoDB Performance Tips
1. **Indexing**: Create indexes for query fields
2. **Projection**: Only fetch needed fields
3. **Limiting**: Use $limit for large result sets
4. **Caching**: Implement Redis cache layer
5. **Connection Pooling**: Use connection pools

### Example Optimization
```javascript
// Before: Fetching all fields
db.financial_records.find({ user_id: ObjectId("...") })

// After: Projection and limit
db.financial_records.find(
  { user_id: ObjectId("...") },
  { projection: { amount: 1, type: 1, category: 1, date: 1 } }
).limit(100)
```

## 🚀 Production Deployment

### MongoDB Atlas Setup
1. Create cluster in Atlas
2. Configure network access
3. Create database user
4. Update connection string
5. Test connection

### Environment Configuration
```env
# Production .env
DB_TYPE=mongodb
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/finance_db?retryWrites=true&w=majority
MONGO_DB_NAME=finance_prod
JWT_SECRET=your-production-secret
NODE_ENV=production
```

### Monitoring
- MongoDB Atlas monitoring
- Application performance monitoring
- Database query performance
- Error tracking and logging

## 🔄 Switching Between Databases

The application supports both SQLite and MongoDB. To switch:

### From SQLite to MongoDB:
```bash
# 1. Export data from SQLite (if needed)
sqlite3 finance.db .dump > backup.sql

# 2. Configure MongoDB
echo "DB_TYPE=mongodb" > .env
echo "MONGO_URI=mongodb://localhost:27017" >> .env

# 3. Initialize MongoDB
npm run init-mongo
npm run seed-mongo

# 4. Start with MongoDB
node src/mongoApp.js
```

### From MongoDB to SQLite:
```bash
# 1. Configure SQLite
echo "DB_TYPE=sqlite" > .env
echo "DB_PATH=./finance.db" >> .env

# 2. Initialize SQLite
npm run init-db
npm run seed-db

# 3. Start with SQLite
npm start
```

## 🧪 Testing MongoDB

### Test Connection
```bash
node -e "
const db = require('./src/database/mongoConnection');
db.connect().then(() => {
  console.log('MongoDB connection successful!');
  return db.close();
}).catch(console.error);
"
```

### Test Models
```bash
node -e "
const User = require('./src/models/MongoUser');
User.findByEmail('admin@finance.com').then(user => {
  console.log('User found:', user?.username);
}).catch(console.error);
"
```

## 📚 Additional Resources

- [MongoDB Documentation](https://docs.mongodb.com/)
- [MongoDB Node.js Driver](https://mongodb.github.io/node-mongodb-native/)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- [MongoDB University](https://university.mongodb.com/)

## 🆘 Troubleshooting

### Common Issues:
1. **Connection Failed**: Check MongoDB service status
2. **Authentication Error**: Verify username/password
3. **Permission Denied**: Check database user permissions
4. **Performance Issues**: Add appropriate indexes
5. **Memory Issues**: Limit query results

### Debug Commands:
```bash
# Check MongoDB status
mongosh --eval "db.adminCommand('ismaster')"

# Test connection
mongosh mongodb://localhost:27017/finance_db

# Check indexes
mongosh --eval "db.financial_records.getIndexes()"
```

This MongoDB integration provides a robust, scalable solution for the Finance Backend system while maintaining the same API interface.
