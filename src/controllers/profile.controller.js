const pool = require('../config/db');
const validate = require('../utils/validate');
const { sendSuccess } = require('../utils/response');
const { updateProfileSchema } = require('../validations/profile.validation');

async function getProfile(req, res) {
  const result = await pool.query(
    `SELECT id, username, email, full_name, phone, country, avatar_url, created_at
     FROM users WHERE id = $1`,
    [req.user.id]
  );

  const user = result.rows[0];

  return sendSuccess(res, 200, null, {
    user_id: user.id,
    username: user.username,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    country: user.country,
    avatar_url: user.avatar_url,
    created_at: user.created_at
  });
}

async function updateProfile(req, res) {
  const data = validate(updateProfileSchema, req.body);

  const result = await pool.query(
    `UPDATE users SET
       full_name = COALESCE($1, full_name),
       phone = COALESCE($2, phone),
       country = COALESCE($3, country),
       avatar_url = COALESCE($4, avatar_url),
       updated_at = NOW()
     WHERE id = $5
     RETURNING id, full_name, phone, country, avatar_url, updated_at`,
    [data.full_name, data.phone, data.country, data.avatar_url, req.user.id]
  );

  const user = result.rows[0];

  return sendSuccess(res, 200, 'Profil muvaffaqiyatli yangilandi', {
    user_id: user.id,
    full_name: user.full_name,
    phone: user.phone,
    country: user.country,
    avatar_url: user.avatar_url,
    updated_at: user.updated_at
  });
}

module.exports = { getProfile, updateProfile };
