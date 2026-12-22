const Joi = require('joi');

const createReviewSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required()
    .messages({
      'number.min': "rating 1 dan 5 gacha bo'lishi kerak",
      'number.max': "rating 1 dan 5 gacha bo'lishi kerak",
      'number.integer': "rating butun son bo'lishi kerak"
    }),
  comment: Joi.string().trim().max(2000).allow('')
});

module.exports = { createReviewSchema };
