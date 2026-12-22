const express = require('express');
const { getPlans, purchase } = require('../controllers/subscription.controller');
const { checkAuth } = require('../middlewares/auth');

const router = express.Router();

router.get('/plans', getPlans);
router.post('/purchase', checkAuth, purchase);

module.exports = router;
