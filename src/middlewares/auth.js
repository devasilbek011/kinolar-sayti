const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const AppError = require('../utils/AppError');

function getToken(req) {
  if (req.cookies && req.cookies.auth_token) {
    return req.cookies.auth_token;
  }

  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7);
  }

  return null;
}

async function findUserByToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }

  const result = await pool.query(
    'SELECT id, username, email, role FROM users WHERE id = $1',
    [payload.user_id]
  );

  return result.rows[0] || null;
}

async function checkAuth(req, res, next) {
  const token = getToken(req);

  if (!token) {
    throw new AppError(401, 'Login qilinmagan');
  }

  const user = await findUserByToken(token);

  if (!user) {
    throw new AppError(401, "Token noto'g'ri yoki muddati o'tgan");
  }

  req.user = user;
  next();
}

async function optionalAuth(req, res, next) {
  const token = getToken(req);

  if (token) {
    req.user = await findUserByToken(token);
  }

  next();
}

function checkRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, "Sizda bu amal uchun ruxsat yo'q");
    }
    next();
  };
}

module.exports = { checkAuth, optionalAuth, checkRole };
