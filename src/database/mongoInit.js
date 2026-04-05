const db = require('./mongoConnection');
const bcrypt = require('bcryptjs');

async function initializeMongoDatabase() {
  try {
    await db.connect();
    const database = db.get();
    
    console.log('Initializing MongoDB collections...');
    
    // Create roles collection and insert default roles
    const rolesCollection = database.collection('roles');
    
    const defaultRoles = [
      {
        name: 'viewer',
        permissions: ['read_dashboard', 'read_records'],
        created_at: new Date()
      },
      {
        name: 'analyst',
        permissions: ['read_dashboard', 'read_records', 'read_analytics'],
        created_at: new Date()
      },
      {
        name: 'admin',
        permissions: ['read_dashboard', 'read_records', 'read_analytics', 'write_records', 'manage_users'],
        created_at: new Date()
      }
    ];
    
    // Insert roles if they don't exist
    for (const role of defaultRoles) {
      await rolesCollection.updateOne(
        { name: role.name },
        { $setOnInsert: role },
        { upsert: true }
      );
    }
    
    // Create users collection and insert default admin
    const usersCollection = database.collection('users');
    
    // Get admin role
    const adminRole = await rolesCollection.findOne({ name: 'admin' });
    
    if (adminRole) {
      const adminPassword = await bcrypt.hash('admin123', 10);
      
      await usersCollection.updateOne(
        { email: 'admin@finance.com' },
        {
          $setOnInsert: {
            username: 'admin',
            email: 'admin@finance.com',
            password_hash: adminPassword,
            role_id: adminRole._id,
            status: 'active',
            created_at: new Date(),
            updated_at: new Date()
          }
        },
        { upsert: true }
      );
    }
    
    // Create financial_records collection
    await database.createCollection('financial_records');
    
    console.log('MongoDB initialized successfully');
    console.log('Default admin user: admin@finance.com / admin123');
    
  } catch (error) {
    console.error('Error initializing MongoDB:', error);
    throw error;
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  initializeMongoDatabase();
}

module.exports = { initializeMongoDatabase };
