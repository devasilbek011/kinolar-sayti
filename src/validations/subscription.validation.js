const Joi = require('joi');

const purchaseSchema = Joi.object({
  plan_id: Joi.string().guid().required(),
  payment_method: Joi.string().valid('card', 'paypal', 'bank_transfer').required(),
  auto_renew: Joi.boolean().default(false),
  payment_details: Joi.when('payment_method', {
    is: 'card',
    then: Joi.object({
      card_number: Joi.string().pattern(/^[0-9]{13,19}$/).required()
        .messages({ 'string.pattern.base': "Karta raqami noto'g'ri" }),
      expiry: Joi.string().pattern(/^(0[1-9]|1[0-2])\/[0-9]{2}$/).required()
        .messages({ 'string.pattern.base': "expiry MM/YY formatda bo'lishi kerak" }),
      card_holder: Joi.string().trim().max(100).required()
    }).required(),
    otherwise: Joi.object().unknown(true)
  })
});

module.exports = { purchaseSchema };
