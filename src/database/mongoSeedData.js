const bcrypt = require('bcryptjs');
const db = require('./mongoConnection');

async function seedMongoSampleData() {
  try {
    await db.connect();
    const database = db.get();
    
    // Create sample users with different roles
    const users = [
      {
        username: 'viewer1',
        email: 'viewer@example.com',
        password: 'password123',
        roleName: 'viewer'
      },
      {
        username: 'analyst1',
        email: 'analyst@example.com',
        password: 'password123',
        roleName: 'analyst'
      },
      {
        username: 'admin2',
        email: 'admin2@example.com',
        password: 'password123',
        roleName: 'admin'
      }
    ];

    for (const userData of users) {
      const existingUser = await database.collection('users').findOne({ email: userData.email });
      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        const role = await database.collection('roles').findOne({ name: userData.roleName });
        
        await database.collection('users').insertOne({
          username: userData.username,
          email: userData.email,
          password_hash: hashedPassword,
          role_id: role._id,
          status: 'active',
          created_at: new Date(),
          updated_at: new Date()
        });
        console.log(`Created user: ${userData.username}`);
      }
    }

    // Get user IDs for sample data
    const viewerUser = await database.collection('users').findOne({ email: 'viewer@example.com' });
    const analystUser = await database.collection('users').findOne({ email: 'analyst@example.com' });
    const adminUser = await database.collection('users').findOne({ email: 'admin2@example.com' });

    // Insert sample financial records
    const records = [
      // Income records
      { user_id: viewerUser._id, amount: 5000.00, type: 'income', category: 'Salary', date: new Date('2024-01-15'), description: 'Monthly salary' },
      { user_id: viewerUser._id, amount: 1500.00, type: 'income', category: 'Freelance', date: new Date('2024-01-20'), description: 'Web design project' },
      { user_id: analystUser._id, amount: 4500.00, type: 'income', category: 'Salary', date: new Date('2024-01-15'), description: 'Monthly salary' },
      { user_id: analystUser._id, amount: 800.00, type: 'income', category: 'Investment', date: new Date('2024-01-25'), description: 'Stock dividend' },
      { user_id: adminUser._id, amount: 6000.00, type: 'income', category: 'Salary', date: new Date('2024-01-15'), description: 'Monthly salary' },
      { user_id: adminUser._id, amount: 2000.00, type: 'income', category: 'Bonus', date: new Date('2024-01-30'), description: 'Performance bonus' },

      // Expense records
      { user_id: viewerUser._id, amount: 1200.00, type: 'expense', category: 'Rent', date: new Date('2024-01-01'), description: 'Monthly rent' },
      { user_id: viewerUser._id, amount: 300.00, type: 'expense', category: 'Groceries', date: new Date('2024-01-05'), description: 'Weekly groceries' },
      { user_id: viewerUser._id, amount: 150.00, type: 'expense', category: 'Utilities', date: new Date('2024-01-10'), description: 'Electricity bill' },
      { user_id: viewerUser._id, amount: 80.00, type: 'expense', category: 'Transportation', date: new Date('2024-01-12'), description: 'Gas and parking' },
      { user_id: analystUser._id, amount: 1500.00, type: 'expense', category: 'Rent', date: new Date('2024-01-01'), description: 'Monthly rent' },
      { user_id: analystUser._id, amount: 450.00, type: 'expense', category: 'Groceries', date: new Date('2024-01-08'), description: 'Weekly groceries' },
      { user_id: analystUser._id, amount: 200.00, type: 'expense', category: 'Entertainment', date: new Date('2024-01-15'), description: 'Concert tickets' },
      { user_id: analystUser._id, amount: 120.00, type: 'expense', category: 'Healthcare', date: new Date('2024-01-20'), description: 'Doctor visit' },
      { user_id: adminUser._id, amount: 2000.00, type: 'expense', category: 'Rent', date: new Date('2024-01-01'), description: 'Monthly rent' },
      { user_id: adminUser._id, amount: 600.00, type: 'expense', category: 'Groceries', date: new Date('2024-01-07'), description: 'Weekly groceries' },
      { user_id: adminUser._id, amount: 250.00, type: 'expense', category: 'Dining', date: new Date('2024-01-14'), description: 'Restaurant dinner' },
      { user_id: adminUser._id, amount: 180.00, type: 'expense', category: 'Shopping', date: new Date('2024-01-22'), description: 'Clothing and accessories' },

      // February 2024 records
      { user_id: viewerUser._id, amount: 5000.00, type: 'income', category: 'Salary', date: new Date('2024-02-15'), description: 'Monthly salary' },
      { user_id: viewerUser._id, amount: 1200.00, type: 'expense', category: 'Rent', date: new Date('2024-02-01'), description: 'Monthly rent' },
      { user_id: viewerUser._id, amount: 320.00, type: 'expense', category: 'Groceries', date: new Date('2024-02-05'), description: 'Weekly groceries' },
      { user_id: analystUser._id, amount: 4500.00, type: 'income', category: 'Salary', date: new Date('2024-02-15'), description: 'Monthly salary' },
      { user_id: analystUser._id, amount: 1500.00, type: 'expense', category: 'Rent', date: new Date('2024-02-01'), description: 'Monthly rent' },
      { user_id: analystUser._id, amount: 480.00, type: 'expense', category: 'Groceries', date: new Date('2024-02-08'), description: 'Weekly groceries' },
      { user_id: adminUser._id, amount: 6000.00, type: 'income', category: 'Salary', date: new Date('2024-02-15'), description: 'Monthly salary' },
      { user_id: adminUser._id, amount: 2000.00, type: 'expense', category: 'Rent', date: new Date('2024-02-01'), description: 'Monthly rent' },
      { user_id: adminUser._id, amount: 650.00, type: 'expense', category: 'Groceries', date: new Date('2024-02-07'), description: 'Weekly groceries' },

      // March 2024 records
      { user_id: viewerUser._id, amount: 5000.00, type: 'income', category: 'Salary', date: new Date('2024-03-15'), description: 'Monthly salary' },
      { user_id: viewerUser._id, amount: 1200.00, type: 'expense', category: 'Rent', date: new Date('2024-03-01'), description: 'Monthly rent' },
      { user_id: viewerUser._id, amount: 350.00, type: 'expense', category: 'Groceries', date: new Date('2024-03-05'), description: 'Weekly groceries' },
      { user_id: analystUser._id, amount: 4500.00, type: 'income', category: 'Salary', date: new Date('2024-03-15'), description: 'Monthly salary' },
      { user_id: analystUser._id, amount: 1500.00, type: 'expense', category: 'Rent', date: new Date('2024-03-01'), description: 'Monthly rent' },
      { user_id: analystUser._id, amount: 520.00, type: 'expense', category: 'Groceries', date: new Date('2024-03-08'), description: 'Weekly groceries' },
      { user_id: adminUser._id, amount: 6000.00, type: 'income', category: 'Salary', date: new Date('2024-03-15'), description: 'Monthly salary' },
      { user_id: adminUser._id, amount: 2000.00, type: 'expense', category: 'Rent', date: new Date('2024-03-01'), description: 'Monthly rent' },
      { user_id: adminUser._id, amount: 700.00, type: 'expense', category: 'Groceries', date: new Date('2024-03-07'), description: 'Weekly groceries' }
    ];

    for (const record of records) {
      await database.collection('financial_records').insertOne({
        ...record,
        created_at: new Date(),
        updated_at: new Date()
      });
    }

    console.log('MongoDB sample data seeded successfully');
    
    // Show summary
    const summary = await database.collection('financial_records').aggregate([
      {
        $group: {
          _id: null,
          total_records: { $sum: 1 },
          total_income: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0]
            }
          },
          total_expenses: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0]
            }
          }
        }
      }
    ]).toArray();
    
    if (summary.length > 0) {
      const data = summary[0];
      console.log(`Database Summary:`);
      console.log(`- Total Records: ${data.total_records}`);
      console.log(`- Total Income: $${data.total_income.toFixed(2)}`);
      console.log(`- Total Expenses: $${data.total_expenses.toFixed(2)}`);
      console.log(`- Net Balance: $${(data.total_income - data.total_expenses).toFixed(2)}`);
    }
    
  } catch (error) {
    console.error('Error seeding MongoDB data:', error);
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  seedMongoSampleData();
}

module.exports = { seedMongoSampleData };
