const express = require('express');
const authRoutes = require('./auth.routes');
const profileRoutes = require('./profile.routes');
const subscriptionRoutes = require('./subscription.routes');
const categoryRoutes = require('./category.routes');
const movieRoutes = require('./movie.routes');
const favoriteRoutes = require('./favorite.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/subscription', subscriptionRoutes);
router.use('/categories', categoryRoutes);
router.use('/movies', movieRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
