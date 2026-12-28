const express = require('express');
const router = express.Router();

const {
  assignResource,
  getTaskResources,
  removeResource
} = require('../controllers/taskResourceController');

router.post('/', assignResource);
router.get('/:taskId', getTaskResources);
router.delete('/:taskId/:resourceId', removeResource);

module.exports = router;