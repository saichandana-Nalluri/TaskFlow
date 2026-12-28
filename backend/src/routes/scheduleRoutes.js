const express = require('express');
const {
  getExecutionOrder,
  getCriticalPath,
  getPriorityOrder,
} = require('../controllers/scheduleController');

const router = express.Router();

router.post('/order', getExecutionOrder);
router.post('/critical-path', getCriticalPath);
router.post('/priority', getPriorityOrder);

module.exports = router;