const db = require('../database/mongoConnection');

class MongoFinancialRecord {
  static async create(recordData) {
    const { user_id, amount, type, category, date, description } = recordData;
    
    const recordDocument = {
      user_id: db.toObjectId(user_id),
      amount: parseFloat(amount),
      type,
      category,
      date: new Date(date),
      description: description || '',
      created_at: new Date(),
      updated_at: new Date()
    };
    
    const result = await db.insertOne('financial_records', recordDocument);
    return this.findById(result.id);
  }

  static async findById(id) {
    try {
      const record = await db.findOne('financial_records', { _id: db.toObjectId(id) });
      if (!record) return null;
      
      // Populate user information
      const user = await db.findOne('users', { _id: record.user_id });
      
      const formattedRecord = db.formatDocument(record);
      if (user) {
        formattedRecord.created_by_username = user.username;
      }
      
      // Format date for API response
      formattedRecord.date = record.date.toISOString().split('T')[0];
      
      return formattedRecord;
    } catch (error) {
      console.error('Error finding financial record by ID:', error);
      return null;
    }
  }

  static async findAll(filters = {}) {
    let query = {};
    
    if (filters.user_id) {
      query.user_id = db.toObjectId(filters.user_id);
    }
    
    if (filters.type) {
      query.type = filters.type;
    }
    
    if (filters.category) {
      query.category = filters.category;
    }
    
    if (filters.date_from || filters.date_to) {
      query.date = {};
      if (filters.date_from) {
        query.date.$gte = new Date(filters.date_from);
      }
      if (filters.date_to) {
        query.date.$lte = new Date(filters.date_to);
      }
    }
    
    if (filters.search) {
      query.$or = [
        { description: { $regex: filters.search, $options: 'i' } },
        { category: { $regex: filters.search, $options: 'i' } }
      ];
    }
    
    let options = {};
    if (filters.limit) {
      options.limit = parseInt(filters.limit);
    }
    if (filters.offset) {
      options.skip = parseInt(filters.offset);
    }
    
    const records = await db.find('financial_records', query, options);
    
    // Populate user information for all records
    const populatedRecords = await Promise.all(
      records.map(async (record) => {
        const formattedRecord = db.formatDocument(record);
        const user = await db.findOne('users', { _id: record.user_id });
        
        if (user) {
          formattedRecord.created_by_username = user.username;
        }
        
        // Format date for API response
        formattedRecord.date = record.date.toISOString().split('T')[0];
        
        return formattedRecord;
      })
    );
    
    // Sort by date descending, then by created_at descending
    return populatedRecords.sort((a, b) => {
      const dateCompare = new Date(b.date) - new Date(a.date);
      if (dateCompare !== 0) return dateCompare;
      return new Date(b.created_at) - new Date(a.created_at);
    });
  }

  static async update(id, recordData) {
    const { amount, type, category, date, description } = recordData;
    
    const updateData = {
      ...(amount && { amount: parseFloat(amount) }),
      ...(type && { type }),
      ...(category && { category }),
      ...(date && { date: new Date(date) }),
      ...(description !== undefined && { description }),
      updated_at: new Date()
    };
    
    await db.updateOne('financial_records', { _id: db.toObjectId(id) }, updateData);
    return this.findById(id);
  }

  static async delete(id) {
    return await db.deleteOne('financial_records', { _id: db.toObjectId(id) });
  }

  static async getSummary(filters = {}) {
    let matchStage = {};
    
    if (filters.user_id) {
      matchStage.user_id = db.toObjectId(filters.user_id);
    }
    
    if (filters.date_from || filters.date_to) {
      matchStage.date = {};
      if (filters.date_from) {
        matchStage.date.$gte = new Date(filters.date_from);
      }
      if (filters.date_to) {
        matchStage.date.$lte = new Date(filters.date_to);
      }
    }
    
    const pipeline = [
      { $match: matchStage },
      {
        $group: {
          _id: {
            type: '$type',
            category: '$category'
          },
          count: { $sum: 1 },
          total: { $sum: '$amount' },
          average: { $avg: '$amount' }
        }
      },
      {
        $project: {
          _id: 0,
          type: '$_id.type',
          category: '$_id.category',
          count: 1,
          total: 1,
          average: 1
        }
      },
      { $sort: { total: -1 } }
    ];
    
    return await db.aggregate('financial_records', pipeline);
  }

  static async getMonthlyTrends(filters = {}) {
    let matchStage = {};
    
    if (filters.user_id) {
      matchStage.user_id = db.toObjectId(filters.user_id);
    }
    
    if (filters.date_from || filters.date_to) {
      matchStage.date = {};
      if (filters.date_from) {
        matchStage.date.$gte = new Date(filters.date_from);
      }
      if (filters.date_to) {
        matchStage.date.$lte = new Date(filters.date_to);
      }
    }
    
    const pipeline = [
      { $match: matchStage },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: '%Y-%m', date: '$date' } },
            type: '$type'
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          month: '$_id.month',
          type: '$_id.type',
          total: 1,
          count: 1
        }
      },
      { $sort: { month: -1, type: 1 } }
    ];
    
    return await db.aggregate('financial_records', pipeline);
  }

  static async getDashboardSummary(filters = {}) {
    let matchStage = {};
    
    if (filters.user_id) {
      matchStage.user_id = db.toObjectId(filters.user_id);
    }
    
    if (filters.date_from || filters.date_to) {
      matchStage.date = {};
      if (filters.date_from) {
        matchStage.date.$gte = new Date(filters.date_from);
      }
      if (filters.date_to) {
        matchStage.date.$lte = new Date(filters.date_to);
      }
    }
    
    const pipeline = [
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total_income: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0]
            }
          },
          total_expenses: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0]
            }
          },
          total_records: { $sum: 1 },
          income_count: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, 1, 0]
            }
          },
          expense_count: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, 1, 0]
            }
          }
        }
      },
      {
        $project: {
          _id: 0,
          total_income: { $ifNull: ['$total_income', 0] },
          total_expenses: { $ifNull: ['$total_expenses', 0] },
          total_records: { $ifNull: ['$total_records', 0] },
          income_count: { $ifNull: ['$income_count', 0] },
          expense_count: { $ifNull: ['$expense_count', 0] }
        }
      }
    ];
    
    const result = await db.aggregate('financial_records', pipeline);
    const summary = result[0] || {
      total_income: 0,
      total_expenses: 0,
      total_records: 0,
      income_count: 0,
      expense_count: 0
    };
    
    // Calculate net balance
    summary.net_balance = summary.total_income - summary.total_expenses;
    
    return summary;
  }

  static async getRecentActivity(filters = {}) {
    let matchStage = {};
    
    if (filters.user_id) {
      matchStage.user_id = db.toObjectId(filters.user_id);
    }
    
    const limit = filters.limit || 10;
    
    const pipeline = [
      { $match: matchStage },
      { $sort: { created_at: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'users',
          localField: 'user_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $project: {
          _id: 0,
          id: '$_id',
          user_id: '$user_id',
          amount: 1,
          type: 1,
          category: 1,
          date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          description: 1,
          created_at: 1,
          updated_at: 1,
          created_by_username: { $arrayElemAt: ['$user.username', 0] }
        }
      }
    ];
    
    return await db.aggregate('financial_records', pipeline);
  }
}

module.exports = MongoFinancialRecord;
