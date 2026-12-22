const express = require('express');
const { register, login, logout } = require('../controllers/auth.controller');
const { checkAuth } = require('../middlewares/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', checkAuth, logout);

module.exports = router;
