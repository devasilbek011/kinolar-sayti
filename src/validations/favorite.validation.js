const Joi = require('joi');

const addFavoriteSchema = Joi.object({
  movie_id: Joi.string().guid().required()
});

module.exports = { addFavoriteSchema };
