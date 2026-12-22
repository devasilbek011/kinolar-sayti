const pool = require('../config/db');
const AppError = require('../utils/AppError');
const validate = require('../utils/validate');
const { sendSuccess } = require('../utils/response');
const { getActiveSubscription } = require('../utils/subscription');
const { listMoviesSchema } = require('../validations/movie.validation');

async function getMovies(req, res) {
  const query = validate(listMoviesSchema, req.query);
  const page = query.page;
  const limit = Math.min(query.limit, 50);
  const offset = (page - 1) * limit;

  const conditions = [];
  const values = [];

  if (query.search) {
    values.push(`%${query.search}%`);
    conditions.push(`m.title ILIKE $${values.length}`);
  }

  if (query.subscription_type) {
    values.push(query.subscription_type);
    conditions.push(`m.subscription_type = $${values.length}`);
  }

  if (query.category) {
    values.push(query.category);
    conditions.push(`EXISTS (
      SELECT 1 FROM movie_categories mc
      JOIN categories c ON c.id = mc.category_id
      WHERE mc.movie_id = m.id AND c.slug = $${values.length}
    )`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(`SELECT COUNT(*) AS total FROM movies m ${where}`, values);
  const total = countResult.rows[0].total;

  const moviesResult = await pool.query(
    `SELECT m.id, m.title, m.slug, m.poster_url, m.release_year, m.rating, m.subscription_type,
       COALESCE((
         SELECT array_agg(c.name ORDER BY c.name)
         FROM movie_categories mc
         JOIN categories c ON c.id = mc.category_id
         WHERE mc.movie_id = m.id
       ), '{}') AS categories
     FROM movies m
     ${where}
     ORDER BY m.created_at DESC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, limit, offset]
  );

  return sendSuccess(res, 200, null, {
    movies: moviesResult.rows,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  });
}

async function checkCanWatch(user, movie) {
  if (!user) {
    return false;
  }

  if (movie.subscription_type === 'free') {
    return true;
  }

  if (user.role === 'admin' || user.role === 'superadmin') {
    return true;
  }

  const activeSub = await getActiveSubscription(user.id);
  return Boolean(activeSub);
}

async function getMovieBySlug(req, res) {
  const movieResult = await pool.query(
    `UPDATE movies SET view_count = view_count + 1
     WHERE slug = $1
     RETURNING *`,
    [req.params.slug]
  );
  const movie = movieResult.rows[0];

  if (!movie) {
    throw new AppError(404, 'Kino topilmadi');
  }

  const categoriesResult = await pool.query(
    `SELECT c.name FROM movie_categories mc
     JOIN categories c ON c.id = mc.category_id
     WHERE mc.movie_id = $1
     ORDER BY c.name`,
    [movie.id]
  );

  const reviewsResult = await pool.query(
    `SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS average_rating, COUNT(*) AS count
     FROM reviews WHERE movie_id = $1`,
    [movie.id]
  );

  let isFavorite = false;
  if (req.user) {
    const favResult = await pool.query(
      'SELECT id FROM favorites WHERE user_id = $1 AND movie_id = $2',
      [req.user.id, movie.id]
    );
    isFavorite = favResult.rows.length > 0;
  }

  const canWatch = await checkCanWatch(req.user, movie);

  let files = [];
  if (canWatch) {
    const filesResult = await pool.query(
      `SELECT quality, language, size_mb, file_url
       FROM movie_files WHERE movie_id = $1
       ORDER BY created_at ASC`,
      [movie.id]
    );
    files = filesResult.rows;
  }

  return sendSuccess(res, 200, null, {
    id: movie.id,
    title: movie.title,
    slug: movie.slug,
    description: movie.description,
    release_year: movie.release_year,
    duration_minutes: movie.duration_minutes,
    poster_url: movie.poster_url,
    rating: movie.rating,
    subscription_type: movie.subscription_type,
    view_count: movie.view_count,
    is_favorite: isFavorite,
    can_watch: canWatch,
    categories: categoriesResult.rows.map((row) => row.name),
    files,
    reviews: {
      average_rating: reviewsResult.rows[0].average_rating,
      count: reviewsResult.rows[0].count
    }
  });
}

module.exports = { getMovies, getMovieBySlug };
