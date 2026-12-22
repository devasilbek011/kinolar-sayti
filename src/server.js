require('dotenv').config();

const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log("Bazaga ulanildi");

    app.listen(PORT, () => {
      console.log(`Server ishga tushdi: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Bazaga ulanib bo'lmadi:", err.message);
    process.exit(1);
  }
}

start();
