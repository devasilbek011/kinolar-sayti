const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const postersDir = path.join(__dirname, '..', '..', 'uploads', 'posters');
const moviesDir = path.join(__dirname, '..', '..', 'uploads', 'movies');

fs.mkdirSync(postersDir, { recursive: true });
fs.mkdirSync(moviesDir, { recursive: true });

function makeStorage(folder) {
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, folder),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, name);
    }
  });
}

const posterTypes = ['image/jpeg', 'image/png', 'image/webp'];
const posterExts = ['.jpg', '.jpeg', '.png', '.webp'];
const videoExts = ['.mp4', '.mkv'];

const uploadPoster = multer({
  storage: makeStorage(postersDir),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (posterTypes.includes(file.mimetype) && posterExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new AppError(400, "Poster faqat jpg, png yoki webp bo'lishi kerak", [
        { field: 'poster', message: "Fayl turi noto'g'ri" }
      ]));
    }
  }
});

const uploadVideo = multer({
  storage: makeStorage(moviesDir),
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (videoExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new AppError(400, "Video faqat mp4 yoki mkv bo'lishi kerak", [
        { field: 'file', message: "Fayl turi noto'g'ri" }
      ]));
    }
  }
});

module.exports = { uploadPoster, uploadVideo };
