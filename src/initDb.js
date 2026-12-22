require('dotenv').config();

const fs = require('fs');
const path = require('path');
const pool = require('./config/db');

async function initDb() {
  const sqlPath = path.join(__dirname, '..', 'kinolar_sayti_schema.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  try {
    await pool.query(sql);
    console.log('Jadvallar muvaffaqiyatli yaratildi');
  } catch (err) {
    console.error('Xatolik:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initDb();
