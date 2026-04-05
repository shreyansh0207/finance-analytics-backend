const db = require('../database/connection');

class Role {
  static async findAll() {
    const roles = await db.query('SELECT * FROM roles ORDER BY name');
    
    return roles.map(role => {
      if (role.permissions) {
        role.permissions = JSON.parse(role.permissions);
      }
      return role;
    });
  }

  static async findById(id) {
    const role = await db.getSingle('SELECT * FROM roles WHERE id = ?', [id]);
    
    if (role && role.permissions) {
      role.permissions = JSON.parse(role.permissions);
    }
    
    return role;
  }

  static async findByName(name) {
    const role = await db.getSingle('SELECT * FROM roles WHERE name = ?', [name]);
    
    if (role && role.permissions) {
      role.permissions = JSON.parse(role.permissions);
    }
    
    return role;
  }

  static async create(roleData) {
    const { name, permissions } = roleData;
    
    const result = await db.run(
      'INSERT INTO roles (name, permissions) VALUES (?, ?)',
      [name, JSON.stringify(permissions)]
    );
    
    return this.findById(result.id);
  }

  static async update(id, roleData) {
    const { name, permissions } = roleData;
    
    await db.run(
      'UPDATE roles SET name = ?, permissions = ? WHERE id = ?',
      [name, JSON.stringify(permissions), id]
    );
    
    return this.findById(id);
  }

  static async delete(id) {
    // Check if role is being used by any users
    const usersWithRole = await db.getSingle('SELECT COUNT(*) as count FROM users WHERE role_id = ?', [id]);
    
    if (usersWithRole.count > 0) {
      throw new Error('Cannot delete role that is assigned to users');
    }
    
    const result = await db.run('DELETE FROM roles WHERE id = ?', [id]);
    return result.changes > 0;
  }

  static async getUsersByRole(roleId) {
    const users = await db.query(`
      SELECT u.id, u.username, u.email, u.status, u.created_at
      FROM users u
      WHERE u.role_id = ?
      ORDER BY u.username
    `, [roleId]);
    
    return users;
  }
}

module.exports = Role;
