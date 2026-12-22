const pool = require('../config/db');
const AppError = require('../utils/AppError');
const validate = require('../utils/validate');
const { sendSuccess } = require('../utils/response');
const { slugify } = require('../utils/slugify');
const { createCategorySchema } = require('../validations/category.validation');

async function getCategories(req, res) {
  const result = await pool.query('SELECT id, name, slug FROM categories ORDER BY name ASC');

  return sendSuccess(res, 200, null, result.rows);
}

async function createCategory(req, res) {
  const { name, description } = validate(createCategorySchema, req.body);
  const slug = slugify(name).slice(0, 50);

  const existing = await pool.query(
    'SELECT id FROM categories WHERE LOWER(name) = LOWER($1) OR slug = $2',
    [name, slug]
  );

  if (existing.rows.length > 0) {
    throw new AppError(409, 'Bunday kategoriya bor');
  }

  const result = await pool.query(
    `INSERT INTO categories (name, slug, description)
     VALUES ($1, $2, $3)
     RETURNING id, name, slug`,
    [name, slug, description || null]
  );

  return sendSuccess(res, 201, "Kategoriya qo'shildi", result.rows[0]);
}

module.exports = { getCategories, createCategory };
