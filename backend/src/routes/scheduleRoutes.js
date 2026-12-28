const express = require('express');
const {
  getExecutionOrder,
  getCriticalPath,
  getPriorityOrder,
  getDelayImpact,
  getStoredCriticalPath,
} = require('../controllers/scheduleController');

const router = express.Router();

router.post('/order', getExecutionOrder);
router.post('/critical-path', getCriticalPath);
router.post('/priority', getPriorityOrder);
router.post('/delay', getDelayImpact);
router.get('/stored/critical-path', getStoredCriticalPath);
module.exports = router;