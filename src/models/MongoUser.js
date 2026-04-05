const db = require('../database/mongoConnection');
const bcrypt = require('bcryptjs');

class MongoUser {
  static async create(userData) {
    const { username, email, password, role_id } = userData;
    
    const passwordHash = await bcrypt.hash(password, 10);
    
    const userDocument = {
      username,
      email,
      password_hash: passwordHash,
      role_id: db.toObjectId(role_id),
      status: 'active',
      created_at: new Date(),
      updated_at: new Date()
    };
    
    const result = await db.insertOne('users', userDocument);
    return this.findById(result.id);
  }

  static async findById(id) {
    try {
      const user = await db.findOne('users', { _id: db.toObjectId(id) });
      if (!user) return null;
      
      // Populate role information
      const role = await db.findOne('roles', { _id: user.role_id });
      
      const formattedUser = db.formatDocument(user);
      if (role) {
        formattedUser.role_name = role.name;
        formattedUser.permissions = role.permissions;
      }
      
      // Remove password hash from response
      delete formattedUser.password_hash;
      
      return formattedUser;
    } catch (error) {
      console.error('Error finding user by ID:', error);
      return null;
    }
  }

  static async findByEmail(email) {
    const user = await db.findOne('users', { email });
    if (!user) return null;
    
    // Populate role information
    const role = await db.findOne('roles', { _id: user.role_id });
    
    const formattedUser = db.formatDocument(user);
    if (role) {
      formattedUser.role_name = role.name;
      formattedUser.permissions = role.permissions;
    }
    
    return formattedUser;
  }

  static async findByUsername(username) {
    const user = await db.findOne('users', { username });
    if (!user) return null;
    
    // Populate role information
    const role = await db.findOne('roles', { _id: user.role_id });
    
    const formattedUser = db.formatDocument(user);
    if (role) {
      formattedUser.role_name = role.name;
      formattedUser.permissions = role.permissions;
    }
    
    return formattedUser;
  }

  static async findAll(filters = {}) {
    let query = {};
    
    if (filters.status) {
      query.status = filters.status;
    }
    
    if (filters.role_id) {
      query.role_id = db.toObjectId(filters.role_id);
    }
    
    const users = await db.find('users', query);
    
    // Populate role information for all users
    const populatedUsers = await Promise.all(
      users.map(async (user) => {
        const formattedUser = db.formatDocument(user);
        const role = await db.findOne('roles', { _id: user.role_id });
        
        if (role) {
          formattedUser.role_name = role.name;
          formattedUser.permissions = role.permissions;
        }
        
        // Remove password hash from response
        delete formattedUser.password_hash;
        
        return formattedUser;
      })
    );
    
    return populatedUsers.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  static async update(id, userData) {
    const { username, email, role_id, status } = userData;
    
    const updateData = {
      ...(username && { username }),
      ...(email && { email }),
      ...(role_id && { role_id: db.toObjectId(role_id) }),
      ...(status && { status }),
      updated_at: new Date()
    };
    
    await db.updateOne('users', { _id: db.toObjectId(id) }, updateData);
    return this.findById(id);
  }

  static async updatePassword(id, newPassword) {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    
    await db.updateOne('users', 
      { _id: db.toObjectId(id) }, 
      { 
        password_hash: passwordHash, 
        updated_at: new Date() 
      }
    );
    
    return this.findById(id);
  }

  static async delete(id) {
    return await db.deleteOne('users', { _id: db.toObjectId(id) });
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

module.exports = MongoUser;
