const express = require('express');
const router = express.Router();

const {
  checkReadiness
} = require('../controllers/resourceReadinessController');

router.get('/:taskId', checkReadiness);

module.exports = router;