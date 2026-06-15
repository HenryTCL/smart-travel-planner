const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getWeather } = require('../controllers/tripController');

router.get('/:city', authenticateToken, getWeather);

module.exports = router;