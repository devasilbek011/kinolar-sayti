const pool = require('../config/db');

function slugify(text) {
  const slug = String(text)
    .toLowerCase()
    .replace(/['’‘`ʻʼ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'kino';
}

async function makeUniqueMovieSlug(title, movieId = null) {
  const baseSlug = slugify(title).slice(0, 110);
  let slug = baseSlug;
  let counter = 2;

  while (true) {
    const result = await pool.query(
      'SELECT id FROM movies WHERE slug = $1 AND ($2::uuid IS NULL OR id <> $2::uuid)',
      [slug, movieId]
    );

    if (result.rows.length === 0) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}

module.exports = { slugify, makeUniqueMovieSlug };
