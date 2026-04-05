const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', '..', 'finance.db');

function initializeDatabase() {
  const db = new sqlite3.Database(dbPath);
  
  db.serialize(() => {
    // Create roles table
    db.run(`
      CREATE TABLE IF NOT EXISTS roles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        permissions TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role_id INTEGER NOT NULL,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles (id)
      )
    `);

    // Create financial_records table
    db.run(`
      CREATE TABLE IF NOT EXISTS financial_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        category TEXT NOT NULL,
        date DATE NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )
    `);

    // Insert default roles
    const roles = [
      { name: 'viewer', permissions: JSON.stringify(['read_dashboard', 'read_records']) },
      { name: 'analyst', permissions: JSON.stringify(['read_dashboard', 'read_records', 'read_analytics']) },
      { name: 'admin', permissions: JSON.stringify(['read_dashboard', 'read_records', 'read_analytics', 'write_records', 'manage_users']) }
    ];

    const insertRole = db.prepare("INSERT OR IGNORE INTO roles (name, permissions) VALUES (?, ?)");
    roles.forEach(role => {
      insertRole.run(role.name, role.permissions);
    });
    insertRole.finalize();

    // Insert default admin user (password: admin123)
    const adminPassword = bcrypt.hashSync('admin123', 10);
    db.run("INSERT OR IGNORE INTO users (username, email, password_hash, role_id) VALUES (?, ?, ?, ?)", 
           ['admin', 'admin@finance.com', adminPassword, 3]);

    console.log('Database initialized successfully');
  });

  db.close();
}

if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase };
