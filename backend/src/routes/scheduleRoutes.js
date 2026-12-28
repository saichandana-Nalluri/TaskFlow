const express = require('express');
const { getExecutionOrder } = require('../controllers/scheduleController');

const router = express.Router();

router.post('/order', getExecutionOrder);

module.exports = router;