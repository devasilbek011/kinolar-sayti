const express = require('express');
const { getProfile, updateProfile } = require('../controllers/profile.controller');
const { checkAuth } = require('../middlewares/auth');

const router = express.Router();

router.get('/', checkAuth, getProfile);
router.put('/', checkAuth, updateProfile);

module.exports = router;
