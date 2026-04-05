const express = require('express');
const FinancialRecord = require('../models/FinancialRecord');
const { authenticateToken, requirePermission } = require('../middleware/auth');
const { validateQuery, schemas } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// Get comprehensive dashboard data
router.get('/', requirePermission('read_dashboard'), validateQuery(schemas.query.dashboard), asyncHandler(async (req, res) => {
  const filters = {
    ...req.query,
    // Non-admin users can only see their own records
    ...(req.user.role_name !== 'admin' && { user_id: req.user.id })
  };
  
  // Get all dashboard data in parallel
  const [summary, categorySummary, trends, recentActivity] = await Promise.all([
    FinancialRecord.getDashboardSummary(filters),
    FinancialRecord.getSummary(filters),
    FinancialRecord.getMonthlyTrends(filters),
    FinancialRecord.getRecentActivity({ ...filters, limit: 5 })
  ]);
  
  // Process trends data for better frontend consumption
  const processedTrends = trends.reduce((acc, trend) => {
    const existingMonth = acc.find(item => item.month === trend.month);
    if (existingMonth) {
      existingMonth[trend.type] = trend.total;
    } else {
      acc.push({
        month: trend.month,
        income: trend.type === 'income' ? trend.total : 0,
        expense: trend.type === 'expense' ? trend.total : 0
      });
    }
    return acc;
  }, []);
  
  // Process category summary
  const processedCategories = categorySummary.reduce((acc, cat) => {
    const existingCategory = acc.find(item => item.category === cat.category);
    if (existingCategory) {
      existingCategory[cat.type] = cat.total;
      existingCategory[`${cat.type}_count`] = cat.count;
    } else {
      acc.push({
        category: cat.category,
        income: cat.type === 'income' ? cat.total : 0,
        expense: cat.type === 'expense' ? cat.total : 0,
        income_count: cat.type === 'income' ? cat.count : 0,
        expense_count: cat.type === 'expense' ? cat.count : 0
      });
    }
    return acc;
  }, []);
  
  res.json({
    dashboard: {
      summary,
      categories: processedCategories,
      trends: processedTrends,
      recent_activity: recentActivity
    }
  });
}));

// Get quick stats for dashboard overview
router.get('/overview', requirePermission('read_dashboard'), asyncHandler(async (req, res) => {
  const filters = {
    // Non-admin users can only see their own records
    ...(req.user.role_name !== 'admin' && { user_id: req.user.id })
  };
  
  const summary = await FinancialRecord.getDashboardSummary(filters);
  const recentActivity = await FinancialRecord.getRecentActivity({ ...filters, limit: 3 });
  
  res.json({
    overview: {
      summary,
      recent_activity: recentActivity
    }
  });
}));

module.exports = router;
