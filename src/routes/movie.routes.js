const express = require('express');
const { getMovies, getMovieBySlug } = require('../controllers/movie.controller');
const { createReview, deleteReview } = require('../controllers/review.controller');
const { checkAuth, optionalAuth } = require('../middlewares/auth');

const router = express.Router();

router.get('/', getMovies);
router.get('/:slug', optionalAuth, getMovieBySlug);
router.post('/:movie_id/reviews', checkAuth, createReview);
router.delete('/:movie_id/reviews/:review_id', checkAuth, deleteReview);

module.exports = router;
