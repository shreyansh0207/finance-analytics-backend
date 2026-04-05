const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'finance_db';

async function seedSimpleData() {
  const client = new MongoClient(MONGO_URI);
  
  try {
    await client.connect();
    const db = client.db(DB_NAME);
    console.log('🌱 Seeding sample data...');

    // Create sample users
    const users = [
      { username: 'viewer1', email: 'viewer@example.com', password: 'password123', role: 'viewer' },
      { username: 'analyst1', email: 'analyst@example.com', password: 'password123', role: 'analyst' },
      { username: 'admin2', email: 'admin2@example.com', password: 'password123', role: 'admin' }
    ];

    for (const userData of users) {
      const existingUser = await db.collection('users').findOne({ email: userData.email });
      if (!existingUser) {
        const role = await db.collection('roles').findOne({ name: userData.role });
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        
        await db.collection('users').insertOne({
          username: userData.username,
          email: userData.email,
          password_hash: hashedPassword,
          role_id: role._id,
          status: 'active',
          created_at: new Date()
        });
        console.log(`✅ Created user: ${userData.username}`);
      }
    }

    // Get users for sample records
    const viewer = await db.collection('users').findOne({ email: 'viewer@example.com' });
    const analyst = await db.collection('users').findOne({ email: 'analyst@example.com' });
    const admin2 = await db.collection('users').findOne({ email: 'admin2@example.com' });

    // Sample financial records
    const records = [
      // Income
      { user_id: viewer._id, amount: 5000, type: 'income', category: 'Salary', date: '2024-01-15', description: 'Monthly salary' },
      { user_id: analyst._id, amount: 4500, type: 'income', category: 'Salary', date: '2024-01-15', description: 'Monthly salary' },
      { user_id: admin2._id, amount: 6000, type: 'income', category: 'Salary', date: '2024-01-15', description: 'Monthly salary' },
      
      // Expenses
      { user_id: viewer._id, amount: 1200, type: 'expense', category: 'Rent', date: '2024-01-01', description: 'Monthly rent' },
      { user_id: viewer._id, amount: 300, type: 'expense', category: 'Groceries', date: '2024-01-05', description: 'Weekly groceries' },
      { user_id: analyst._id, amount: 1500, type: 'expense', category: 'Rent', date: '2024-01-01', description: 'Monthly rent' },
      { user_id: analyst._id, amount: 450, type: 'expense', category: 'Groceries', date: '2024-01-08', description: 'Weekly groceries' },
      { user_id: admin2._id, amount: 2000, type: 'expense', category: 'Rent', date: '2024-01-01', description: 'Monthly rent' },
      { user_id: admin2._id, amount: 600, type: 'expense', category: 'Groceries', date: '2024-01-07', description: 'Weekly groceries' }
    ];

    for (const record of records) {
      await db.collection('financial_records').insertOne({
        ...record,
        date: new Date(record.date),
        created_at: new Date()
      });
    }

    // Show summary
    const summary = await db.collection('financial_records').aggregate([
      {
        $group: {
          _id: null,
          total_records: { $sum: 1 },
          total_income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
          total_expenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } }
        }
      }
    ]).toArray();

    if (summary.length > 0) {
      const data = summary[0];
      console.log('\n📊 Database Summary:');
      console.log(`   Records: ${data.total_records}`);
      console.log(`   Income: $${data.total_income.toFixed(2)}`);
      console.log(`   Expenses: $${data.total_expenses.toFixed(2)}`);
      console.log(`   Balance: $${(data.total_income - data.total_expenses).toFixed(2)}`);
    }

    console.log('\n🎉 Sample data seeded successfully!');
    console.log('\n🔑 Login credentials:');
    console.log('   Admin: admin@finance.com / admin123');
    console.log('   Viewer: viewer@example.com / password123');
    console.log('   Analyst: analyst@example.com / password123');
    console.log('   Admin2: admin2@example.com / password123');

  } catch (error) {
    console.error('❌ Seeding error:', error);
  } finally {
    await client.close();
  }
}

if (require.main === module) {
  seedSimpleData();
}

module.exports = { seedSimpleData };
