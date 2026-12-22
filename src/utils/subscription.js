const pool = require('../config/db');

async function getActiveSubscription(userId) {
  await pool.query(
    `UPDATE user_subscriptions
     SET status = 'expired'
     WHERE user_id = $1 AND status = 'active' AND end_date <= NOW()`,
    [userId]
  );

  const result = await pool.query(
    `SELECT us.id, us.end_date, sp.name AS plan_name
     FROM user_subscriptions us
     JOIN subscription_plans sp ON sp.id = us.plan_id
     WHERE us.user_id = $1
       AND us.status = 'active'
       AND us.end_date > NOW()
       AND sp.price > 0
     ORDER BY us.end_date DESC
     LIMIT 1`,
    [userId]
  );

  return result.rows[0] || null;
}

module.exports = { getActiveSubscription };
