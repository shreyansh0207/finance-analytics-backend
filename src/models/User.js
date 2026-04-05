const db = require('../database/connection');
const bcrypt = require('bcryptjs');

class User {
  static async create(userData) {
    const { username, email, password, role_id } = userData;
    
    const passwordHash = await bcrypt.hash(password, 10);
    
    const result = await db.run(
      'INSERT INTO users (username, email, password_hash, role_id) VALUES (?, ?, ?, ?)',
      [username, email, passwordHash, role_id]
    );
    
    return this.findById(result.id);
  }

  static async findById(id) {
    const user = await db.getSingle(`
      SELECT u.id, u.username, u.email, u.role_id, u.status, u.created_at, u.updated_at,
             r.name as role_name, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ?
    `, [id]);
    
    if (user && user.permissions) {
      user.permissions = JSON.parse(user.permissions);
    }
    
    return user;
  }

  static async findByEmail(email) {
    const user = await db.getSingle(`
      SELECT u.id, u.username, u.email, u.password_hash, u.role_id, u.status, u.created_at, u.updated_at,
             r.name as role_name, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.email = ?
    `, [email]);
    
    if (user && user.permissions) {
      user.permissions = JSON.parse(user.permissions);
    }
    
    return user;
  }

  static async findByUsername(username) {
    const user = await db.getSingle(`
      SELECT u.id, u.username, u.email, u.password_hash, u.role_id, u.status, u.created_at, u.updated_at,
             r.name as role_name, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.username = ?
    `, [username]);
    
    if (user && user.permissions) {
      user.permissions = JSON.parse(user.permissions);
    }
    
    return user;
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT u.id, u.username, u.email, u.role_id, u.status, u.created_at, u.updated_at,
             r.name as role_name, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.status) {
      query += ' AND u.status = ?';
      params.push(filters.status);
    }

    if (filters.role_id) {
      query += ' AND u.role_id = ?';
      params.push(filters.role_id);
    }

    query += ' ORDER BY u.created_at DESC';

    const users = await db.query(query, params);
    
    return users.map(user => {
      if (user.permissions) {
        user.permissions = JSON.parse(user.permissions);
      }
      return user;
    });
  }

  static async update(id, userData) {
    const { username, email, role_id, status } = userData;
    
    await db.run(
      'UPDATE users SET username = ?, email = ?, role_id = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [username, email, role_id, status, id]
    );
    
    return this.findById(id);
  }

  static async updatePassword(id, newPassword) {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    
    await db.run(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [passwordHash, id]
    );
    
    return this.findById(id);
  }

  static async delete(id) {
    const result = await db.run('DELETE FROM users WHERE id = ?', [id]);
    return result.changes > 0;
  }

  static async validatePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  static async hasPermission(userId, permission) {
    const user = await this.findById(userId);
    if (!user || user.status !== 'active') {
      return false;
    }
    
    return user.permissions && user.permissions.includes(permission);
  }
}

module.exports = User;
