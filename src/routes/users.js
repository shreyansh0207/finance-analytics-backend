const express = require('express');
const User = require('../models/User');
const { authenticateToken, requirePermission, requireAdmin } = require('../middleware/auth');
const { validate, validateQuery, schemas } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// Get all users (admin only)
router.get('/', requireAdmin, validateQuery(schemas.query.users), asyncHandler(async (req, res) => {
  const filters = req.query;
  const users = await User.findAll(filters);
  
  // Remove password hashes from response
  const usersWithoutPasswords = users.map(user => {
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  });
  
  res.json({ users: usersWithoutPasswords });
}));

// Get user by ID (admin only)
router.get('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  // Remove password hash from response
  delete user.password_hash;
  
  res.json({ user });
}));

// Create user (admin only)
router.post('/', requireAdmin, validate(schemas.user.create), asyncHandler(async (req, res) => {
  const userData = req.body;
  
  try {
    const user = await User.create(userData);
    
    // Remove password hash from response
    delete user.password_hash;
    
    res.status(201).json({
      message: 'User created successfully',
      user
    });
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    throw error;
  }
}));

// Update user (admin only)
router.put('/:id', requireAdmin, validate(schemas.user.update), asyncHandler(async (req, res) => {
  const userId = req.params.id;
  const updateData = req.body;
  
  const existingUser = await User.findById(userId);
  if (!existingUser) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  try {
    const user = await User.update(userId, updateData);
    
    // Remove password hash from response
    delete user.password_hash;
    
    res.json({
      message: 'User updated successfully',
      user
    });
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    throw error;
  }
}));

// Delete user (admin only)
router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const userId = req.params.id;
  
  // Prevent admin from deleting themselves
  if (userId == req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }
  
  const deleted = await User.delete(userId);
  
  if (!deleted) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  res.json({ message: 'User deleted successfully' });
}));

// Update own password
router.put('/password', validate(schemas.user.updatePassword), asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;
  
  const user = await User.findById(req.user.id);
  const isValidPassword = await User.validatePassword(current_password, user.password_hash);
  
  if (!isValidPassword) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }
  
  await User.updatePassword(req.user.id, new_password);
  
  res.json({ message: 'Password updated successfully' });
}));

module.exports = router;
