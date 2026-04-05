const db = require('../database/mongoConnection');

class MongoRole {
  static async findAll() {
    const roles = await db.find('roles', {});
    return roles.map(role => db.formatDocument(role));
  }

  static async findById(id) {
    try {
      const role = await db.findOne('roles', { _id: db.toObjectId(id) });
      return role ? db.formatDocument(role) : null;
    } catch (error) {
      console.error('Error finding role by ID:', error);
      return null;
    }
  }

  static async findByName(name) {
    const role = await db.findOne('roles', { name });
    return role ? db.formatDocument(role) : null;
  }

  static async create(roleData) {
    const { name, permissions } = roleData;
    
    const roleDocument = {
      name,
      permissions,
      created_at: new Date()
    };
    
    const result = await db.insertOne('roles', roleDocument);
    return this.findById(result.id);
  }

  static async update(id, roleData) {
    const { name, permissions } = roleData;
    
    const updateData = {
      ...(name && { name }),
      ...(permissions && { permissions }),
      updated_at: new Date()
    };
    
    await db.updateOne('roles', { _id: db.toObjectId(id) }, updateData);
    return this.findById(id);
  }

  static async delete(id) {
    // Check if role is being used by any users
    const usersWithRole = await db.find('users', { role_id: db.toObjectId(id) });
    
    if (usersWithRole.length > 0) {
      throw new Error('Cannot delete role that is assigned to users');
    }
    
    return await db.deleteOne('roles', { _id: db.toObjectId(id) });
  }

  static async getUsersByRole(roleId) {
    const users = await db.find('users', { role_id: db.toObjectId(roleId) });
    
    return users.map(user => {
      const formattedUser = db.formatDocument(user);
      // Remove password hash from response
      delete formattedUser.password_hash;
      return formattedUser;
    }).sort((a, b) => a.username.localeCompare(b.username));
  }
}

module.exports = MongoRole;
