const db = require('../database/connection');

class FinancialRecord {
  static async create(recordData) {
    const { user_id, amount, type, category, date, description } = recordData;
    
    const result = await db.run(
      'INSERT INTO financial_records (user_id, amount, type, category, date, description) VALUES (?, ?, ?, ?, ?, ?)',
      [user_id, amount, type, category, date, description]
    );
    
    return this.findById(result.id);
  }

  static async findById(id) {
    const record = await db.getSingle(`
      SELECT fr.*, u.username as created_by_username
      FROM financial_records fr
      JOIN users u ON fr.user_id = u.id
      WHERE fr.id = ?
    `, [id]);
    
    return record;
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT fr.*, u.username as created_by_username
      FROM financial_records fr
      JOIN users u ON fr.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.user_id) {
      query += ' AND fr.user_id = ?';
      params.push(filters.user_id);
    }

    if (filters.type) {
      query += ' AND fr.type = ?';
      params.push(filters.type);
    }

    if (filters.category) {
      query += ' AND fr.category = ?';
      params.push(filters.category);
    }

    if (filters.date_from) {
      query += ' AND fr.date >= ?';
      params.push(filters.date_from);
    }

    if (filters.date_to) {
      query += ' AND fr.date <= ?';
      params.push(filters.date_to);
    }

    if (filters.search) {
      query += ' AND (fr.description LIKE ? OR fr.category LIKE ?)';
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    query += ' ORDER BY fr.date DESC, fr.created_at DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }

    if (filters.offset) {
      query += ' OFFSET ?';
      params.push(filters.offset);
    }

    return await db.query(query, params);
  }

  static async update(id, recordData) {
    const { amount, type, category, date, description } = recordData;
    
    await db.run(
      'UPDATE financial_records SET amount = ?, type = ?, category = ?, date = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [amount, type, category, date, description, id]
    );
    
    return this.findById(id);
  }

  static async delete(id) {
    const result = await db.run('DELETE FROM financial_records WHERE id = ?', [id]);
    return result.changes > 0;
  }

  static async getSummary(filters = {}) {
    let query = `
      SELECT 
        type,
        category,
        COUNT(*) as count,
        SUM(amount) as total,
        AVG(amount) as average
      FROM financial_records
      WHERE 1=1
    `;
    const params = [];

    if (filters.user_id) {
      query += ' AND user_id = ?';
      params.push(filters.user_id);
    }

    if (filters.date_from) {
      query += ' AND date >= ?';
      params.push(filters.date_from);
    }

    if (filters.date_to) {
      query += ' AND date <= ?';
      params.push(filters.date_to);
    }

    query += ' GROUP BY type, category ORDER BY total DESC';

    return await db.query(query, params);
  }

  static async getMonthlyTrends(filters = {}) {
    let query = `
      SELECT 
        strftime('%Y-%m', date) as month,
        type,
        SUM(amount) as total,
        COUNT(*) as count
      FROM financial_records
      WHERE 1=1
    `;
    const params = [];

    if (filters.user_id) {
      query += ' AND user_id = ?';
      params.push(filters.user_id);
    }

    if (filters.date_from) {
      query += ' AND date >= ?';
      params.push(filters.date_from);
    }

    if (filters.date_to) {
      query += ' AND date <= ?';
      params.push(filters.date_to);
    }

    query += ' GROUP BY strftime(\'%Y-%m\', date), type ORDER BY month DESC, type';

    return await db.query(query, params);
  }

  static async getDashboardSummary(filters = {}) {
    let query = `
      SELECT 
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expenses,
        COUNT(*) as total_records,
        COUNT(CASE WHEN type = 'income' THEN 1 END) as income_count,
        COUNT(CASE WHEN type = 'expense' THEN 1 END) as expense_count
      FROM financial_records
      WHERE 1=1
    `;
    const params = [];

    if (filters.user_id) {
      query += ' AND user_id = ?';
      params.push(filters.user_id);
    }

    if (filters.date_from) {
      query += ' AND date >= ?';
      params.push(filters.date_from);
    }

    if (filters.date_to) {
      query += ' AND date <= ?';
      params.push(filters.date_to);
    }

    const summary = await db.getSingle(query, params);
    
    // Calculate net balance
    summary.net_balance = (summary.total_income || 0) - (summary.total_expenses || 0);

    return summary;
  }

  static async getRecentActivity(filters = {}) {
    let query = `
      SELECT fr.*, u.username as created_by_username
      FROM financial_records fr
      JOIN users u ON fr.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.user_id) {
      query += ' AND fr.user_id = ?';
      params.push(filters.user_id);
    }

    query += ' ORDER BY fr.created_at DESC LIMIT ?';
    params.push(filters.limit || 10);

    return await db.query(query, params);
  }
}

module.exports = FinancialRecord;
