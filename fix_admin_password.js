const bcrypt = require('bcryptjs');
const db = require('./src/database/connection');

async function fixAdminPassword() {
  try {
    await db.connect();
    
    console.log('Fixing admin password...');
    
    // Hash the correct password
    const hashedPassword = await bcrypt.hash('admin123', 10);
    console.log('Generated hash length:', hashedPassword.length);
    
    // Update admin password
    await db.run(
      'UPDATE users SET password_hash = ? WHERE email = ?',
      [hashedPassword, 'admin@finance.com']
    );
    
    console.log('Admin password updated successfully');
    
    // Verify the update
    const adminUser = await db.getSingle('SELECT password_hash FROM users WHERE email = ?', ['admin@finance.com']);
    const isValid = await bcrypt.compare('admin123', adminUser.password_hash);
    console.log('Password verification after fix:', isValid);
    
  } catch (error) {
    console.error('Error fixing password:', error);
  } finally {
    await db.close();
  }
}

fixAdminPassword();
