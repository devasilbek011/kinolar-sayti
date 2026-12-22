const AppError = require('./AppError');

function parseIds(value) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (Array.isArray(value)) {
    return value;
  }

  const text = String(value).trim();

  if (text.startsWith('[')) {
    try {
      return JSON.parse(text);
    } catch (err) {
      throw new AppError(400, 'Validatsiya xatosi', [
        { field: 'category_ids', message: "category_ids noto'g'ri formatda" }
      ]);
    }
  }

  return text.split(',').map((id) => id.trim()).filter(Boolean);
}

module.exports = parseIds;
