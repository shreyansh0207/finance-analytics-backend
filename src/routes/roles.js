const express = require('express');
const Role = require('../models/Role');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// Get all roles (admin only)
router.get('/', requireAdmin, asyncHandler(async (req, res) => {
  const roles = await Role.findAll();
  res.json({ roles });
}));

// Get role by ID (admin only)
router.get('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const role = await Role.findById(req.params.id);
  
  if (!role) {
    return res.status(404).json({ error: 'Role not found' });
  }
  
  res.json({ role });
}));

// Create role (admin only)
router.post('/', requireAdmin, validate(schemas.role.create), asyncHandler(async (req, res) => {
  const roleData = req.body;
  
  try {
    const role = await Role.create(roleData);
    res.status(201).json({
      message: 'Role created successfully',
      role
    });
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Role name already exists' });
    }
    throw error;
  }
}));

// Update role (admin only)
router.put('/:id', requireAdmin, validate(schemas.role.update), asyncHandler(async (req, res) => {
  const roleId = req.params.id;
  const updateData = req.body;
  
  const existingRole = await Role.findById(roleId);
  if (!existingRole) {
    return res.status(404).json({ error: 'Role not found' });
  }
  
  try {
    const role = await Role.update(roleId, updateData);
    res.json({
      message: 'Role updated successfully',
      role
    });
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Role name already exists' });
    }
    throw error;
  }
}));

// Delete role (admin only)
router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const roleId = req.params.id;
  
  try {
    const deleted = await Role.delete(roleId);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Role not found' });
    }
    
    res.json({ message: 'Role deleted successfully' });
  } catch (error) {
    if (error.message && error.message.includes('Cannot delete role')) {
      return res.status(400).json({ error: error.message });
    }
    throw error;
  }
}));

// Get users by role (admin only)
router.get('/:id/users', requireAdmin, asyncHandler(async (req, res) => {
  const roleId = req.params.id;
  
  const role = await Role.findById(roleId);
  if (!role) {
    return res.status(404).json({ error: 'Role not found' });
  }
  
  const users = await Role.getUsersByRole(roleId);
  res.json({ users });
}));

module.exports = router;
