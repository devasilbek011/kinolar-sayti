const Joi = require('joi');

const updateProfileSchema = Joi.object({
  full_name: Joi.string().trim().max(100),
  phone: Joi.string().trim().pattern(/^\+?[0-9]{9,15}$/)
    .messages({ 'string.pattern.base': "Telefon formati noto'g'ri (masalan: +998901234567)" }),
  country: Joi.string().trim().max(50),
  avatar_url: Joi.string().trim().uri().max(255)
});

module.exports = { updateProfileSchema };
