const AppError = require('./AppError');

function validate(schema, data) {
  const { error, value } = schema.validate(data || {}, { abortEarly: false, stripUnknown: true });

  if (error) {
    const errors = error.details.map((item) => ({
      field: item.path.join('.'),
      message: item.message.replace(/"/g, '')
    }));
    throw new AppError(400, 'Validatsiya xatosi', errors);
  }

  return value;
}

module.exports = validate;
