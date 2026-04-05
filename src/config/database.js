require('dotenv').config();

const DB_TYPE = process.env.DB_TYPE || 'sqlite'; // 'sqlite' or 'mongodb'

let User, FinancialRecord, Role, dbConnection;

if (DB_TYPE === 'mongodb') {
  console.log('Using MongoDB database');
  
  // MongoDB models
  User = require('../models/MongoUser');
  FinancialRecord = require('../models/MongoFinancialRecord');
  Role = require('../models/MongoRole');
  dbConnection = require('../database/mongoConnection');
  
} else {
  console.log('Using SQLite database');
  
  // SQLite models
  User = require('../models/User');
  FinancialRecord = require('../models/FinancialRecord');
  Role = require('../models/Role');
  dbConnection = require('../database/connection');
}

module.exports = {
  User,
  FinancialRecord,
  Role,
  dbConnection,
  DB_TYPE
};
