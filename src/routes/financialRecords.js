const express = require('express');
const FinancialRecord = require('../models/FinancialRecord');
const { authenticateToken, requirePermission } = require('../middleware/auth');
const { validate, validateQuery, schemas } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// Get all financial records
router.get('/', requirePermission('read_records'), validateQuery(schemas.query.financialRecords), asyncHandler(async (req, res) => {
  const filters = {
    ...req.query,
    // Non-admin users can only see their own records
    ...(req.user.role_name !== 'admin' && { user_id: req.user.id })
  };
  
  const records = await FinancialRecord.findAll(filters);
  res.json({ records });
}));

// Get financial record by ID
router.get('/:id', requirePermission('read_records'), asyncHandler(async (req, res) => {
  const record = await FinancialRecord.findById(req.params.id);
  
  if (!record) {
    return res.status(404).json({ error: 'Financial record not found' });
  }
  
  // Non-admin users can only access their own records
  if (req.user.role_name !== 'admin' && record.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  res.json({ record });
}));

// Create financial record
router.post('/', requirePermission('write_records'), validate(schemas.financialRecord.create), asyncHandler(async (req, res) => {
  const recordData = {
    ...req.body,
    user_id: req.user.id
  };
  
  const record = await FinancialRecord.create(recordData);
  res.status(201).json({
    message: 'Financial record created successfully',
    record
  });
}));

// Update financial record
router.put('/:id', requirePermission('write_records'), validate(schemas.financialRecord.update), asyncHandler(async (req, res) => {
  const recordId = req.params.id;
  const updateData = req.body;
  
  const existingRecord = await FinancialRecord.findById(recordId);
  if (!existingRecord) {
    return res.status(404).json({ error: 'Financial record not found' });
  }
  
  // Non-admin users can only update their own records
  if (req.user.role_name !== 'admin' && existingRecord.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  const record = await FinancialRecord.update(recordId, updateData);
  res.json({
    message: 'Financial record updated successfully',
    record
  });
}));

// Delete financial record
router.delete('/:id', requirePermission('write_records'), asyncHandler(async (req, res) => {
  const recordId = req.params.id;
  
  const existingRecord = await FinancialRecord.findById(recordId);
  if (!existingRecord) {
    return res.status(404).json({ error: 'Financial record not found' });
  }
  
  // Non-admin users can only delete their own records
  if (req.user.role_name !== 'admin' && existingRecord.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  const deleted = await FinancialRecord.delete(recordId);
  
  if (!deleted) {
    return res.status(404).json({ error: 'Financial record not found' });
  }
  
  res.json({ message: 'Financial record deleted successfully' });
}));

// Get summary statistics
router.get('/summary/stats', requirePermission('read_analytics'), validateQuery(schemas.query.dashboard), asyncHandler(async (req, res) => {
  const filters = {
    ...req.query,
    // Non-admin users can only see their own records
    ...(req.user.role_name !== 'admin' && { user_id: req.user.id })
  };
  
  const summary = await FinancialRecord.getDashboardSummary(filters);
  res.json({ summary });
}));

// Get category-wise summary
router.get('/summary/categories', requirePermission('read_analytics'), validateQuery(schemas.query.dashboard), asyncHandler(async (req, res) => {
  const filters = {
    ...req.query,
    // Non-admin users can only see their own records
    ...(req.user.role_name !== 'admin' && { user_id: req.user.id })
  };
  
  const categorySummary = await FinancialRecord.getSummary(filters);
  res.json({ categories: categorySummary });
}));

// Get monthly trends
router.get('/summary/trends', requirePermission('read_analytics'), validateQuery(schemas.query.dashboard), asyncHandler(async (req, res) => {
  const filters = {
    ...req.query,
    // Non-admin users can only see their own records
    ...(req.user.role_name !== 'admin' && { user_id: req.user.id })
  };
  
  const trends = await FinancialRecord.getMonthlyTrends(filters);
  res.json({ trends });
}));

// Get recent activity
router.get('/summary/recent', requirePermission('read_records'), validateQuery(schemas.query.financialRecords), asyncHandler(async (req, res) => {
  const filters = {
    ...req.query,
    limit: filters.limit || 10,
    // Non-admin users can only see their own records
    ...(req.user.role_name !== 'admin' && { user_id: req.user.id })
  };
  
  const recentActivity = await FinancialRecord.getRecentActivity(filters);
  res.json({ recent_activity: recentActivity });
}));

module.exports = router;
