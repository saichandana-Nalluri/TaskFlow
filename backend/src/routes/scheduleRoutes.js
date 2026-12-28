const express = require('express');
const {
  getExecutionOrder,
  getCriticalPath,
  getPriorityOrder,
  getDelayImpact,
} = require('../controllers/scheduleController');

const router = express.Router();

router.post('/order', getExecutionOrder);
router.post('/critical-path', getCriticalPath);
router.post('/priority', getPriorityOrder);
router.post('/delay', getDelayImpact);

module.exports = router;