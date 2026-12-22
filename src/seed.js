require('dotenv').config();

const bcrypt = require('bcrypt');
const pool = require('./config/db');

async function seed() {
  const username = process.env.SUPERADMIN_USERNAME || 'superadmin';
  const email = (process.env.SUPERADMIN_EMAIL || 'superadmin@kinolar.uz').toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD || 'Super12345';

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE users SET role = 'superadmin', password_hash = $1, updated_at = NOW()
         WHERE id = $2`,
        [passwordHash, existing.rows[0].id]
      );
      console.log('Superadmin yangilandi');
    } else {
      await pool.query(
        `INSERT INTO users (username, email, password_hash, role, full_name)
         VALUES ($1, $2, $3, 'superadmin', 'Super Admin')`,
        [username, email, passwordHash]
      );
      console.log('Superadmin yaratildi');
    }

    console.log(`Email: ${email}`);
    console.log(`Parol: ${password}`);
  } catch (err) {
    console.error('Seed xatosi:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
