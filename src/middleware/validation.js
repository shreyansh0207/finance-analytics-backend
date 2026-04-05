const Joi = require('joi');

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }
    
    next();
  };
};

const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.query);
    
    if (error) {
      return res.status(400).json({
        error: 'Query validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }
    
    next();
  };
};

const schemas = {
  user: {
    create: Joi.object({
      username: Joi.string().alphanum().min(3).max(30).required(),
      email: Joi.string().email().required(),
      password: Joi.string().min(6).required(),
      role_id: Joi.number().integer().positive().required()
    }),
    update: Joi.object({
      username: Joi.string().alphanum().min(3).max(30),
      email: Joi.string().email(),
      role_id: Joi.number().integer().positive(),
      status: Joi.string().valid('active', 'inactive')
    }).min(1),
    login: Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().required()
    }),
    updatePassword: Joi.object({
      current_password: Joi.string().required(),
      new_password: Joi.string().min(6).required()
    })
  },
  
  financialRecord: {
    create: Joi.object({
      amount: Joi.number().positive().precision(2).required(),
      type: Joi.string().valid('income', 'expense').required(),
      category: Joi.string().min(1).max(50).required(),
      date: Joi.date().iso().required(),
      description: Joi.string().max(500).allow('')
    }),
    update: Joi.object({
      amount: Joi.number().positive().precision(2),
      type: Joi.string().valid('income', 'expense'),
      category: Joi.string().min(1).max(50),
      date: Joi.date().iso(),
      description: Joi.string().max(500).allow('')
    }).min(1)
  },
  
  role: {
    create: Joi.object({
      name: Joi.string().alphanum().min(2).max(30).required(),
      permissions: Joi.array().items(Joi.string()).min(1).required()
    }),
    update: Joi.object({
      name: Joi.string().alphanum().min(2).max(30),
      permissions: Joi.array().items(Joi.string()).min(1)
    }).min(1)
  },
  
  query: {
    financialRecords: Joi.object({
      type: Joi.string().valid('income', 'expense'),
      category: Joi.string(),
      date_from: Joi.date().iso(),
      date_to: Joi.date().iso(),
      search: Joi.string(),
      limit: Joi.number().integer().positive().max(100),
      offset: Joi.number().integer().min(0)
    }),
    dashboard: Joi.object({
      date_from: Joi.date().iso(),
      date_to: Joi.date().iso()
    }),
    users: Joi.object({
      status: Joi.string().valid('active', 'inactive'),
      role_id: Joi.number().integer().positive()
    })
  }
};

module.exports = {
  validate,
  validateQuery,
  schemas
};
