const crypto = require('crypto');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const validate = require('../utils/validate');
const { sendSuccess } = require('../utils/response');
const { getActiveSubscription } = require('../utils/subscription');
const { purchaseSchema } = require('../validations/subscription.validation');

async function getPlans(req, res) {
  const result = await pool.query(
    `SELECT id, name, price, duration_days, features
     FROM subscription_plans
     WHERE is_active = true
     ORDER BY price ASC`
  );

  return sendSuccess(res, 200, null, result.rows);
}

async function purchase(req, res) {
  const data = validate(purchaseSchema, req.body);

  const planResult = await pool.query(
    'SELECT * FROM subscription_plans WHERE id = $1 AND is_active = true',
    [data.plan_id]
  );
  const plan = planResult.rows[0];

  if (!plan) {
    throw new AppError(404, 'Reja topilmadi yoki aktiv emas');
  }

  if (Number(plan.price) === 0 || plan.duration_days === 0) {
    throw new AppError(400, "Free rejani sotib olib bo'lmaydi");
  }

  const activeSub = await getActiveSubscription(req.user.id);
  if (activeSub) {
    throw new AppError(409, 'Sizda allaqachon aktiv Premium obuna bor');
  }

  let cardLast4 = null;
  if (data.payment_method === 'card') {
    cardLast4 = data.payment_details.card_number.slice(-4);
  }

  const transactionId = `txn_${Date.now()}${crypto.randomInt(100, 999)}`;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const subResult = await client.query(
      `INSERT INTO user_subscriptions (user_id, plan_id, start_date, end_date, status, auto_renew)
       VALUES ($1, $2, NOW(), NOW() + ($3 || ' days')::interval, 'active', $4)
       RETURNING id, start_date, end_date, status, auto_renew`,
      [req.user.id, plan.id, String(plan.duration_days), data.auto_renew]
    );
    const subscription = subResult.rows[0];

    const paymentResult = await client.query(
      `INSERT INTO payments (user_subscription_id, amount, payment_method, card_last4, status, external_transaction_id)
       VALUES ($1, $2, $3, $4, 'completed', $5)
       RETURNING id, amount, status, external_transaction_id, payment_method`,
      [subscription.id, plan.price, data.payment_method, cardLast4, transactionId]
    );
    const payment = paymentResult.rows[0];

    await client.query('COMMIT');

    return sendSuccess(res, 201, 'Obuna muvaffaqiyatli sotib olindi', {
      subscription: {
        id: subscription.id,
        plan: {
          id: plan.id,
          name: plan.name
        },
        start_date: subscription.start_date,
        end_date: subscription.end_date,
        status: subscription.status,
        auto_renew: subscription.auto_renew
      },
      payment: {
        id: payment.id,
        amount: payment.amount,
        status: payment.status,
        external_transaction_id: payment.external_transaction_id,
        payment_method: payment.payment_method
      }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { getPlans, purchase };
