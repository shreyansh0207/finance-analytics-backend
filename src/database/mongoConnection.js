const { MongoClient, ObjectId } = require('mongodb');

class MongoDatabase {
  constructor() {
    this.client = null;
    this.db = null;
    this.dbName = process.env.MONGO_DB_NAME || 'finance_db';
    this.uri = process.env.MONGO_URI || 'mongodb://localhost:27017';
  }

  async connect() {
    try {
      this.client = new MongoClient(this.uri);
      await this.client.connect();
      this.db = this.client.db(this.dbName);
      console.log('Connected to MongoDB database');
      
      // Create indexes for better performance
      await this.createIndexes();
      
      return this.db;
    } catch (error) {
      console.error('MongoDB connection error:', error);
      throw error;
    }
  }

  async createIndexes() {
    try {
      // Users collection indexes
      await this.db.collection('users').createIndex({ email: 1 }, { unique: true });
      await this.db.collection('users').createIndex({ username: 1 }, { unique: true });
      
      // Financial records indexes
      await this.db.collection('financial_records').createIndex({ user_id: 1 });
      await this.db.collection('financial_records').createIndex({ date: -1 });
      await this.db.collection('financial_records').createIndex({ type: 1 });
      await this.db.collection('financial_records').createIndex({ category: 1 });
      
      // Roles collection indexes
      await this.db.collection('roles').createIndex({ name: 1 }, { unique: true });
      
      console.log('Database indexes created successfully');
    } catch (error) {
      console.error('Error creating indexes:', error);
    }
  }

  get() {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  async close() {
    if (this.client) {
      await this.client.close();
      console.log('MongoDB connection closed');
    }
  }

  // Helper methods for common operations
  async find(collection, query = {}, options = {}) {
    const coll = this.db.collection(collection);
    return await coll.find(query, options).toArray();
  }

  async findOne(collection, query) {
    const coll = this.db.collection(collection);
    return await coll.findOne(query);
  }

  async insertOne(collection, document) {
    const coll = this.db.collection(collection);
    const result = await coll.insertOne(document);
    return { id: result.insertedId, ...document };
  }

  async updateOne(collection, query, update, options = {}) {
    const coll = this.db.collection(collection);
    const result = await coll.updateOne(query, { $set: update }, options);
    return { modifiedCount: result.modifiedCount, matchedCount: result.matchedCount };
  }

  async deleteOne(collection, query) {
    const coll = this.db.collection(collection);
    const result = await coll.deleteOne(query);
    return result.deletedCount > 0;
  }

  async aggregate(collection, pipeline) {
    const coll = this.db.collection(collection);
    return await coll.aggregate(pipeline).toArray();
  }

  // Convert MongoDB ObjectId to string for API responses
  static formatDocument(doc) {
    if (doc && doc._id) {
      return { ...doc, id: doc._id.toString() };
    }
    return doc;
  }

  // Convert string ID back to ObjectId for queries
  static toObjectId(id) {
    try {
      return new ObjectId(id);
    } catch (error) {
      throw new Error('Invalid ID format');
    }
  }
}

module.exports = new MongoDatabase();
