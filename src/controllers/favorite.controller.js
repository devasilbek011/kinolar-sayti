const pool = require('../config/db');
const AppError = require('../utils/AppError');
const validate = require('../utils/validate');
const { sendSuccess } = require('../utils/response');
const { addFavoriteSchema } = require('../validations/favorite.validation');

async function getFavorites(req, res) {
  const result = await pool.query(
    `SELECT m.id, m.title, m.slug, m.poster_url, m.release_year, m.rating, m.subscription_type
     FROM favorites f
     JOIN movies m ON m.id = f.movie_id
     WHERE f.user_id = $1
     ORDER BY f.created_at DESC`,
    [req.user.id]
  );

  return sendSuccess(res, 200, null, {
    movies: result.rows,
    total: result.rows.length
  });
}

async function addFavorite(req, res) {
  const { movie_id } = validate(addFavoriteSchema, req.body);

  const movieResult = await pool.query('SELECT id, title FROM movies WHERE id = $1', [movie_id]);
  const movie = movieResult.rows[0];

  if (!movie) {
    throw new AppError(404, 'Kino topilmadi');
  }

  const existing = await pool.query(
    'SELECT id FROM favorites WHERE user_id = $1 AND movie_id = $2',
    [req.user.id, movie_id]
  );

  if (existing.rows.length > 0) {
    throw new AppError(409, 'Kino allaqachon sevimlilarda');
  }

  const result = await pool.query(
    `INSERT INTO favorites (user_id, movie_id)
     VALUES ($1, $2)
     RETURNING id, movie_id, created_at`,
    [req.user.id, movie_id]
  );

  const favorite = result.rows[0];

  return sendSuccess(res, 201, "Kino sevimlilar ro'yxatiga qo'shildi", {
    id: favorite.id,
    movie_id: favorite.movie_id,
    movie_title: movie.title,
    created_at: favorite.created_at
  });
}

async function removeFavorite(req, res) {
  const result = await pool.query(
    'DELETE FROM favorites WHERE user_id = $1 AND movie_id = $2 RETURNING id',
    [req.user.id, req.params.movie_id]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, "Bu kino sevimlilarda yo'q");
  }

  return sendSuccess(res, 200, "Kino sevimlilar ro'yxatidan o'chirildi");
}

module.exports = { getFavorites, addFavorite, removeFavorite };
