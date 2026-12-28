
const express = require('express');
const router = express.Router();

const {
  getResources,
  getResource,
  createResource,
  updateResource,
  deleteResource,
  getResourceSummary
} = require('../controllers/resourceController');

router.get('/', getResources);
router.get('/summary', getResourceSummary);
router.get('/:id', getResource);
router.post('/', createResource);
router.put('/:id', updateResource);
router.delete('/:id', deleteResource);

module.exports = router;
