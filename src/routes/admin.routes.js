const express = require('express');
const { createCategory } = require('../controllers/category.controller');
const {
  getAdminMovies,
  createMovie,
  updateMovie,
  deleteMovie,
  uploadMovieFile,
  changeUserRole
} = require('../controllers/admin.controller');
const { checkAuth, checkRole } = require('../middlewares/auth');
const { uploadPoster, uploadVideo } = require('../middlewares/upload');

const router = express.Router();

const adminOnly = [checkAuth, checkRole('admin', 'superadmin')];
const superadminOnly = [checkAuth, checkRole('superadmin')];

router.post('/categories', adminOnly, createCategory);

router.get('/movies', adminOnly, getAdminMovies);
router.post('/movies', adminOnly, uploadPoster.single('poster'), createMovie);
router.put('/movies/:movie_id', adminOnly, uploadPoster.single('poster'), updateMovie);
router.delete('/movies/:movie_id', adminOnly, deleteMovie);
router.post('/movies/:movie_id/files', adminOnly, uploadVideo.single('file'), uploadMovieFile);

router.patch('/users/:user_id/role', superadminOnly, changeUserRole);

module.exports = router;
