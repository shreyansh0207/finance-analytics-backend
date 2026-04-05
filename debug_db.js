const db = require('./src/database/connection');

async function debugDatabase() {
  try {
    await db.connect();
    
    console.log('=== Database Debug ===');
    
    // Check roles
    const roles = await db.query('SELECT * FROM roles');
    console.log('\nRoles:');
    roles.forEach(role => {
      console.log(`- ${role.name}: ${role.permissions}`);
    });
    
    // Check users
    const users = await db.query('SELECT id, username, email, role_id, status FROM users');
    console.log('\nUsers:');
    users.forEach(user => {
      console.log(`- ${user.username} (${user.email}) - Role: ${user.role_id} - Status: ${user.status}`);
    });
    
    // Check if admin user exists and verify password
    const adminUser = await db.getSingle('SELECT * FROM users WHERE email = ?', ['admin@finance.com']);
    if (adminUser) {
      console.log('\nAdmin user found:');
      console.log(`- ID: ${adminUser.id}`);
      console.log(`- Username: ${adminUser.username}`);
      console.log(`- Email: ${adminUser.email}`);
      console.log(`- Role ID: ${adminUser.role_id}`);
      console.log(`- Status: ${adminUser.status}`);
      console.log(`- Password hash exists: ${!!adminUser.password_hash}`);
      console.log(`- Password hash length: ${adminUser.password_hash.length}`);
      
      // Test password verification
      const bcrypt = require('bcryptjs');
      const isValid = await bcrypt.compare('admin123', adminUser.password_hash);
      console.log(`- Password verification: ${isValid}`);
    } else {
      console.log('\nAdmin user NOT found!');
    }
    
    // Check financial records count
    const recordCount = await db.getSingle('SELECT COUNT(*) as count FROM financial_records');
    console.log(`\nFinancial records: ${recordCount.count}`);
    
  } catch (error) {
    console.error('Debug error:', error);
  } finally {
    await db.close();
  }
}

debugDatabase();
