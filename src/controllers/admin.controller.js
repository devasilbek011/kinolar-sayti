const pool = require('../config/db');
const AppError = require('../utils/AppError');
const validate = require('../utils/validate');
const parseIds = require('../utils/parseIds');
const { sendSuccess } = require('../utils/response');
const { makeUniqueMovieSlug } = require('../utils/slugify');
const {
  adminListSchema,
  createMovieSchema,
  updateMovieSchema,
  movieFileSchema
} = require('../validations/movie.validation');
const { changeRoleSchema } = require('../validations/user.validation');

function fileUrl(folder, filename) {
  return `${process.env.BASE_URL}/uploads/${folder}/${filename}`;
}

async function checkCategoriesExist(categoryIds) {
  if (!categoryIds || categoryIds.length === 0) {
    return;
  }

  const result = await pool.query(
    'SELECT id FROM categories WHERE id = ANY($1::uuid[])',
    [categoryIds]
  );

  if (result.rows.length !== categoryIds.length) {
    throw new AppError(404, 'Kategoriya topilmadi');
  }
}

async function getAdminMovies(req, res) {
  const { page, limit: rawLimit } = validate(adminListSchema, req.query);
  const limit = Math.min(rawLimit, 50);
  const offset = (page - 1) * limit;

  const countResult = await pool.query('SELECT COUNT(*) AS total FROM movies');

  const result = await pool.query(
    `SELECT m.id, m.title, m.slug, m.release_year, m.subscription_type, m.view_count,
       (SELECT COUNT(*) FROM reviews r WHERE r.movie_id = m.id) AS review_count,
       m.created_at,
       u.username AS created_by
     FROM movies m
     LEFT JOIN users u ON u.id = m.created_by
     ORDER BY m.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return sendSuccess(res, 200, null, {
    movies: result.rows,
    total: countResult.rows[0].total
  });
}

async function createMovie(req, res) {
  const body = { ...req.body, category_ids: parseIds(req.body.category_ids) };
  const data = validate(createMovieSchema, body);

  await checkCategoriesExist(data.category_ids);

  const slug = await makeUniqueMovieSlug(data.title);
  const posterUrl = req.file ? fileUrl('posters', req.file.filename) : null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `INSERT INTO movies (title, slug, description, release_year, duration_minutes, poster_url, rating, subscription_type, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, title, slug, created_at`,
      [
        data.title,
        slug,
        data.description || null,
        data.release_year,
        data.duration_minutes,
        posterUrl,
        data.rating,
        data.subscription_type,
        req.user.id
      ]
    );
    const movie = result.rows[0];

    for (const categoryId of data.category_ids) {
      await client.query(
        'INSERT INTO movie_categories (movie_id, category_id) VALUES ($1, $2)',
        [movie.id, categoryId]
      );
    }

    await client.query('COMMIT');

    return sendSuccess(res, 201, "Yangi kino muvaffaqiyatli qo'shildi", movie);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateMovie(req, res) {
  const movieId = req.params.movie_id;
  const body = { ...req.body };
  if (body.category_ids !== undefined) {
    body.category_ids = parseIds(body.category_ids) || [];
  }
  const data = validate(updateMovieSchema, body);

  const movieResult = await pool.query('SELECT id FROM movies WHERE id = $1', [movieId]);
  if (movieResult.rows.length === 0) {
    throw new AppError(404, 'Kino topilmadi');
  }

  await checkCategoriesExist(data.category_ids);

  const fields = [];
  const values = [];

  function addField(column, value) {
    values.push(value);
    fields.push(`${column} = $${values.length}`);
  }

  if (data.title !== undefined) {
    addField('title', data.title);
    addField('slug', await makeUniqueMovieSlug(data.title, movieId));
  }
  if (data.description !== undefined) addField('description', data.description);
  if (data.release_year !== undefined) addField('release_year', data.release_year);
  if (data.duration_minutes !== undefined) addField('duration_minutes', data.duration_minutes);
  if (data.rating !== undefined) addField('rating', data.rating);
  if (data.subscription_type !== undefined) addField('subscription_type', data.subscription_type);
  if (req.file) addField('poster_url', fileUrl('posters', req.file.filename));

  fields.push('updated_at = NOW()');
  values.push(movieId);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE movies SET ${fields.join(', ')}
       WHERE id = $${values.length}
       RETURNING id, title, updated_at`,
      values
    );

    if (data.category_ids !== undefined) {
      await client.query('DELETE FROM movie_categories WHERE movie_id = $1', [movieId]);
      for (const categoryId of data.category_ids) {
        await client.query(
          'INSERT INTO movie_categories (movie_id, category_id) VALUES ($1, $2)',
          [movieId, categoryId]
        );
      }
    }

    await client.query('COMMIT');

    return sendSuccess(res, 200, 'Kino muvaffaqiyatli yangilandi', result.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function deleteMovie(req, res) {
  const result = await pool.query(
    'DELETE FROM movies WHERE id = $1 RETURNING id',
    [req.params.movie_id]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, 'Kino topilmadi');
  }

  return sendSuccess(res, 200, "Kino muvaffaqiyatli o'chirildi");
}

async function uploadMovieFile(req, res) {
  const movieId = req.params.movie_id;
  const data = validate(movieFileSchema, req.body);

  if (!req.file) {
    throw new AppError(400, 'Video fayl yuborilmadi', [
      { field: 'file', message: 'file majburiy' }
    ]);
  }

  const movieResult = await pool.query('SELECT id FROM movies WHERE id = $1', [movieId]);
  if (movieResult.rows.length === 0) {
    throw new AppError(404, 'Kino topilmadi');
  }

  const existing = await pool.query(
    'SELECT id FROM movie_files WHERE movie_id = $1 AND quality = $2 AND language = $3',
    [movieId, data.quality, data.language]
  );

  if (existing.rows.length > 0) {
    throw new AppError(409, 'Bu sifat va til uchun fayl bor');
  }

  const sizeMb = Math.ceil(req.file.size / (1024 * 1024));

  const result = await pool.query(
    `INSERT INTO movie_files (movie_id, file_url, quality, language, size_mb)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, movie_id, quality, language, size_mb, file_url`,
    [movieId, fileUrl('movies', req.file.filename), data.quality, data.language, sizeMb]
  );

  return sendSuccess(res, 201, 'Kino fayli muvaffaqiyatli yuklandi', result.rows[0]);
}

async function changeUserRole(req, res) {
  const { role } = validate(changeRoleSchema, req.body);

  const userResult = await pool.query('SELECT id, role FROM users WHERE id = $1', [req.params.user_id]);
  const user = userResult.rows[0];

  if (!user) {
    throw new AppError(404, 'User topilmadi');
  }

  if (user.role === 'superadmin') {
    throw new AppError(400, "Superadmin rolini o'zgartirib bo'lmaydi");
  }

  const result = await pool.query(
    `UPDATE users SET role = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, username, role`,
    [role, user.id]
  );

  const updated = result.rows[0];

  return sendSuccess(res, 200, "Foydalanuvchi roli o'zgartirildi", {
    user_id: updated.id,
    username: updated.username,
    role: updated.role
  });
}

module.exports = {
  getAdminMovies,
  createMovie,
  updateMovie,
  deleteMovie,
  uploadMovieFile,
  changeUserRole
};
