const pool = require('../config/db');
const AppError = require('../utils/AppError');
const validate = require('../utils/validate');
const { sendSuccess } = require('../utils/response');
const { createReviewSchema } = require('../validations/review.validation');

async function createReview(req, res) {
  const { rating, comment } = validate(createReviewSchema, req.body);
  const movieId = req.params.movie_id;

  const movieResult = await pool.query('SELECT id FROM movies WHERE id = $1', [movieId]);
  if (movieResult.rows.length === 0) {
    throw new AppError(404, 'Kino topilmadi');
  }

  const existing = await pool.query(
    'SELECT id FROM reviews WHERE user_id = $1 AND movie_id = $2',
    [req.user.id, movieId]
  );

  if (existing.rows.length > 0) {
    throw new AppError(409, 'Siz bu kinoga sharh yozgansiz');
  }

  const result = await pool.query(
    `INSERT INTO reviews (user_id, movie_id, rating, comment)
     VALUES ($1, $2, $3, $4)
     RETURNING id, movie_id, rating, comment, created_at`,
    [req.user.id, movieId, rating, comment || null]
  );

  const review = result.rows[0];

  return sendSuccess(res, 201, "Sharh muvaffaqiyatli qo'shildi", {
    id: review.id,
    user: {
      id: req.user.id,
      username: req.user.username
    },
    movie_id: review.movie_id,
    rating: review.rating,
    comment: review.comment,
    created_at: review.created_at
  });
}

async function deleteReview(req, res) {
  const { movie_id, review_id } = req.params;

  const result = await pool.query(
    'SELECT id, user_id FROM reviews WHERE id = $1 AND movie_id = $2',
    [review_id, movie_id]
  );
  const review = result.rows[0];

  if (!review) {
    throw new AppError(404, 'Sharh topilmadi');
  }

  const isAdmin = req.user.role === 'admin' || req.user.role === 'superadmin';

  if (review.user_id !== req.user.id && !isAdmin) {
    throw new AppError(403, "Boshqa userning sharhini o'chira olmaysiz");
  }

  await pool.query('DELETE FROM reviews WHERE id = $1', [review.id]);

  return sendSuccess(res, 200, "Sharh muvaffaqiyatli o'chirildi");
}

module.exports = { createReview, deleteReview };
