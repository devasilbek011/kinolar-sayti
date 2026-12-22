const fs = require('fs');
const multer = require('multer');
const AppError = require('../utils/AppError');

function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: "So'ralgan manzil topilmadi",
    errors: []
  });
}

function errorHandler(err, req, res, next) {
  if (req.file && req.file.path) {
    fs.unlink(req.file.path, () => {});
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors
    });
  }

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Fayl hajmi juda katta (maksimal 5 MB)'
      : "Fayl yuklashda xatolik";
    return res.status(400).json({
      success: false,
      message,
      errors: [{ field: err.field || 'file', message }]
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: "JSON formati noto'g'ri",
      errors: []
    });
  }

  if (err.code === '22P02') {
    return res.status(400).json({
      success: false,
      message: "ID formati noto'g'ri",
      errors: []
    });
  }

  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'Bunday yozuv allaqachon mavjud',
      errors: []
    });
  }

  console.error(err);

  return res.status(500).json({
    success: false,
    message: 'Serverda kutilmagan xatolik yuz berdi',
    errors: []
  });
}

module.exports = { notFound, errorHandler };
