const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const validate = require('../utils/validate');
const { sendSuccess } = require('../utils/response');
const { getActiveSubscription } = require('../utils/subscription');
const { registerSchema, loginSchema } = require('../validations/auth.validation');

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 24 * 60 * 60 * 1000
};

async function register(req, res) {
  const { username, email, password } = validate(registerSchema, req.body);

  const existing = await pool.query(
    'SELECT username, email FROM users WHERE LOWER(username) = LOWER($1) OR email = $2',
    [username, email]
  );

  if (existing.rows.length > 0) {
    const errors = [];
    if (existing.rows.some((row) => row.username.toLowerCase() === username.toLowerCase())) {
      errors.push({ field: 'username', message: 'Bu username band' });
    }
    if (existing.rows.some((row) => row.email === email)) {
      errors.push({ field: 'email', message: 'Bu email band' });
    }
    throw new AppError(409, 'Username yoki email band', errors);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users (username, email, password_hash, role)
     VALUES ($1, $2, $3, 'user')
     RETURNING id, username, role, created_at`,
    [username, email, passwordHash]
  );

  const user = result.rows[0];

  return sendSuccess(res, 201, "Ro'yxatdan muvaffaqiyatli o'tdingiz", {
    user_id: user.id,
    username: user.username,
    role: user.role,
    created_at: user.created_at
  });
}

async function login(req, res) {
  const { email, password } = validate(loginSchema, req.body);

  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];

  if (!user) {
    throw new AppError(401, "Email yoki parol noto'g'ri");
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new AppError(401, "Email yoki parol noto'g'ri");
  }

  const token = jwt.sign(
    { user_id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  res.cookie('auth_token', token, cookieOptions);

  const activeSub = await getActiveSubscription(user.id);

  return sendSuccess(res, 200, 'Muvaffaqiyatli kirildi', {
    user_id: user.id,
    username: user.username,
    role: user.role,
    subscription: {
      plan_name: activeSub ? activeSub.plan_name : 'Free',
      expires_at: activeSub ? activeSub.end_date : null
    }
  });
}

async function logout(req, res) {
  res.clearCookie('auth_token', {
    httpOnly: cookieOptions.httpOnly,
    sameSite: cookieOptions.sameSite,
    secure: cookieOptions.secure
  });

  return sendSuccess(res, 200, 'Muvaffaqiyatli tizimdan chiqildi');
}

module.exports = { register, login, logout };
