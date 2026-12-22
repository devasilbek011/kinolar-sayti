const Joi = require('joi');

const maxYear = new Date().getFullYear() + 5;

const listMoviesSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).default(20),
  category: Joi.string().trim(),
  search: Joi.string().trim().allow(''),
  subscription_type: Joi.string().valid('free', 'premium')
});

const adminListSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).default(20)
});

const createMovieSchema = Joi.object({
  title: Joi.string().trim().min(1).max(100).required(),
  description: Joi.string().trim().allow(''),
  release_year: Joi.number().integer().min(1888).max(maxYear).required(),
  duration_minutes: Joi.number().integer().min(1).required(),
  rating: Joi.number().min(0).max(10).precision(1).default(0),
  subscription_type: Joi.string().valid('free', 'premium').required(),
  category_ids: Joi.array().items(Joi.string().guid()).unique().default([])
});

const updateMovieSchema = Joi.object({
  title: Joi.string().trim().min(1).max(100),
  description: Joi.string().trim().allow(''),
  release_year: Joi.number().integer().min(1888).max(maxYear),
  duration_minutes: Joi.number().integer().min(1),
  rating: Joi.number().min(0).max(10).precision(1),
  subscription_type: Joi.string().valid('free', 'premium'),
  category_ids: Joi.array().items(Joi.string().guid()).unique()
});

const movieFileSchema = Joi.object({
  quality: Joi.string().valid('240p', '360p', '480p', '720p', '1080p', '1440p', '4K').required(),
  language: Joi.string().trim().min(2).max(20).default('uz')
});

module.exports = {
  listMoviesSchema,
  adminListSchema,
  createMovieSchema,
  updateMovieSchema,
  movieFileSchema
};
