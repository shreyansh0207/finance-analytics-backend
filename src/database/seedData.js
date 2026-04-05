const bcrypt = require('bcryptjs');
const db = require('./connection');

async function seedSampleData() {
  try {
    await db.connect();
    
    // Create sample users with different roles
    const users = [
      {
        username: 'viewer1',
        email: 'viewer@example.com',
        password: 'password123',
        role_id: 1 // Viewer
      },
      {
        username: 'analyst1',
        email: 'analyst@example.com',
        password: 'password123',
        role_id: 2 // Analyst
      },
      {
        username: 'admin2',
        email: 'admin2@example.com',
        password: 'password123',
        role_id: 3 // Admin
      }
    ];

    for (const userData of users) {
      const existingUser = await db.getSingle('SELECT id FROM users WHERE email = ?', [userData.email]);
      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        await db.run(
          'INSERT INTO users (username, email, password_hash, role_id) VALUES (?, ?, ?, ?)',
          [userData.username, userData.email, hashedPassword, userData.role_id]
        );
        console.log(`Created user: ${userData.username}`);
      }
    }

    // Get user IDs for sample data
    const viewerUser = await db.getSingle('SELECT id FROM users WHERE email = ?', ['viewer@example.com']);
    const analystUser = await db.getSingle('SELECT id FROM users WHERE email = ?', ['analyst@example.com']);
    const adminUser = await db.getSingle('SELECT id FROM users WHERE email = ?', ['admin2@example.com']);

    // Insert sample financial records
    const records = [
      // Income records
      { user_id: viewerUser.id, amount: 5000.00, type: 'income', category: 'Salary', date: '2024-01-15', description: 'Monthly salary' },
      { user_id: viewerUser.id, amount: 1500.00, type: 'income', category: 'Freelance', date: '2024-01-20', description: 'Web design project' },
      { user_id: analystUser.id, amount: 4500.00, type: 'income', category: 'Salary', date: '2024-01-15', description: 'Monthly salary' },
      { user_id: analystUser.id, amount: 800.00, type: 'income', category: 'Investment', date: '2024-01-25', description: 'Stock dividend' },
      { user_id: adminUser.id, amount: 6000.00, type: 'income', category: 'Salary', date: '2024-01-15', description: 'Monthly salary' },
      { user_id: adminUser.id, amount: 2000.00, type: 'income', category: 'Bonus', date: '2024-01-30', description: 'Performance bonus' },

      // Expense records
      { user_id: viewerUser.id, amount: 1200.00, type: 'expense', category: 'Rent', date: '2024-01-01', description: 'Monthly rent' },
      { user_id: viewerUser.id, amount: 300.00, type: 'expense', category: 'Groceries', date: '2024-01-05', description: 'Weekly groceries' },
      { user_id: viewerUser.id, amount: 150.00, type: 'expense', category: 'Utilities', date: '2024-01-10', description: 'Electricity bill' },
      { user_id: viewerUser.id, amount: 80.00, type: 'expense', category: 'Transportation', date: '2024-01-12', description: 'Gas and parking' },
      { user_id: analystUser.id, amount: 1500.00, type: 'expense', category: 'Rent', date: '2024-01-01', description: 'Monthly rent' },
      { user_id: analystUser.id, amount: 450.00, type: 'expense', category: 'Groceries', date: '2024-01-08', description: 'Weekly groceries' },
      { user_id: analystUser.id, amount: 200.00, type: 'expense', category: 'Entertainment', date: '2024-01-15', description: 'Concert tickets' },
      { user_id: analystUser.id, amount: 120.00, type: 'expense', category: 'Healthcare', date: '2024-01-20', description: 'Doctor visit' },
      { user_id: adminUser.id, amount: 2000.00, type: 'expense', category: 'Rent', date: '2024-01-01', description: 'Monthly rent' },
      { user_id: adminUser.id, amount: 600.00, type: 'expense', category: 'Groceries', date: '2024-01-07', description: 'Weekly groceries' },
      { user_id: adminUser.id, amount: 250.00, type: 'expense', category: 'Dining', date: '2024-01-14', description: 'Restaurant dinner' },
      { user_id: adminUser.id, amount: 180.00, type: 'expense', category: 'Shopping', date: '2024-01-22', description: 'Clothing and accessories' },

      // February 2024 records
      { user_id: viewerUser.id, amount: 5000.00, type: 'income', category: 'Salary', date: '2024-02-15', description: 'Monthly salary' },
      { user_id: viewerUser.id, amount: 1200.00, type: 'expense', category: 'Rent', date: '2024-02-01', description: 'Monthly rent' },
      { user_id: viewerUser.id, amount: 320.00, type: 'expense', category: 'Groceries', date: '2024-02-05', description: 'Weekly groceries' },
      { user_id: analystUser.id, amount: 4500.00, type: 'income', category: 'Salary', date: '2024-02-15', description: 'Monthly salary' },
      { user_id: analystUser.id, amount: 1500.00, type: 'expense', category: 'Rent', date: '2024-02-01', description: 'Monthly rent' },
      { user_id: analystUser.id, amount: 480.00, type: 'expense', category: 'Groceries', date: '2024-02-08', description: 'Weekly groceries' },
      { user_id: adminUser.id, amount: 6000.00, type: 'income', category: 'Salary', date: '2024-02-15', description: 'Monthly salary' },
      { user_id: adminUser.id, amount: 2000.00, type: 'expense', category: 'Rent', date: '2024-02-01', description: 'Monthly rent' },
      { user_id: adminUser.id, amount: 650.00, type: 'expense', category: 'Groceries', date: '2024-02-07', description: 'Weekly groceries' },

      // March 2024 records
      { user_id: viewerUser.id, amount: 5000.00, type: 'income', category: 'Salary', date: '2024-03-15', description: 'Monthly salary' },
      { user_id: viewerUser.id, amount: 1200.00, type: 'expense', category: 'Rent', date: '2024-03-01', description: 'Monthly rent' },
      { user_id: viewerUser.id, amount: 350.00, type: 'expense', category: 'Groceries', date: '2024-03-05', description: 'Weekly groceries' },
      { user_id: analystUser.id, amount: 4500.00, type: 'income', category: 'Salary', date: '2024-03-15', description: 'Monthly salary' },
      { user_id: analystUser.id, amount: 1500.00, type: 'expense', category: 'Rent', date: '2024-03-01', description: 'Monthly rent' },
      { user_id: analystUser.id, amount: 520.00, type: 'expense', category: 'Groceries', date: '2024-03-08', description: 'Weekly groceries' },
      { user_id: adminUser.id, amount: 6000.00, type: 'income', category: 'Salary', date: '2024-03-15', description: 'Monthly salary' },
      { user_id: adminUser.id, amount: 2000.00, type: 'expense', category: 'Rent', date: '2024-03-01', description: 'Monthly rent' },
      { user_id: adminUser.id, amount: 700.00, type: 'expense', category: 'Groceries', date: '2024-03-07', description: 'Weekly groceries' }
    ];

    for (const record of records) {
      await db.run(
        'INSERT INTO financial_records (user_id, amount, type, category, date, description) VALUES (?, ?, ?, ?, ?, ?)',
        [record.user_id, record.amount, record.type, record.category, record.date, record.description]
      );
    }

    console.log('Sample data seeded successfully');
    
    // Show summary
    const summary = await db.getSingle(`
      SELECT 
        COUNT(*) as total_records,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expenses
      FROM financial_records
    `);
    
    console.log(`Database Summary:`);
    console.log(`- Total Records: ${summary.total_records}`);
    console.log(`- Total Income: $${summary.total_income.toFixed(2)}`);
    console.log(`- Total Expenses: $${summary.total_expenses.toFixed(2)}`);
    console.log(`- Net Balance: $${(summary.total_income - summary.total_expenses).toFixed(2)}`);
    
  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  seedSampleData();
}

module.exports = { seedSampleData };
