const express = require('express');
const { getExecutionOrder, getCriticalPath } = require('../controllers/scheduleController');

const router = express.Router();

router.post('/order', getExecutionOrder);
router.post('/critical-path', getCriticalPath);

module.exports = router;