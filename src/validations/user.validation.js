const Joi = require('joi');

const changeRoleSchema = Joi.object({
  role: Joi.string().valid('user', 'admin').required()
    .messages({ 'any.only': "role faqat user yoki admin bo'lishi mumkin" })
});

module.exports = { changeRoleSchema };
