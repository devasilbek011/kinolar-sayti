const Joi = require('joi');

const registerSchema = Joi.object({
  username: Joi.string().trim().min(3).max(50).pattern(/^[a-zA-Z0-9_]+$/).required()
    .messages({ 'string.pattern.base': "username faqat harf, raqam va _ dan iborat bo'lishi kerak" }),
  email: Joi.string().trim().lowercase().email().max(100).required(),
  password: Joi.string().min(8).max(100).required()
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required()
});

module.exports = { registerSchema, loginSchema };
