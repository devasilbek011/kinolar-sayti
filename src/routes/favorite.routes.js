const express = require('express');
const { getFavorites, addFavorite, removeFavorite } = require('../controllers/favorite.controller');
const { checkAuth } = require('../middlewares/auth');

const router = express.Router();

router.get('/', checkAuth, getFavorites);
router.post('/', checkAuth, addFavorite);
router.delete('/:movie_id', checkAuth, removeFavorite);

module.exports = router;
