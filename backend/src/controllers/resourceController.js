
const resourceService = require('../services/resourceService');

function getResources(req, res) {
  res.json({
    valid: true,
    resources: resourceService.getAllResources()
  });
}

function getResource(req, res) {
  const resource = resourceService.getResourceById(req.params.id);

  if (!resource) {
    return res.status(404).json({ error: 'Resource not found' });
  }

  res.json({ valid: true, resource });
}

function createResource(req, res) {
  const { id, name, category, quantity, unit } = req.body;

  if (
    !id || !name || !category || !unit ||
    typeof quantity !== 'number' ||
    !Number.isFinite(quantity) ||
    quantity < 0
  ) {
    return res.status(400).json({
      valid: false,
      error: 'Provide id, name, category, unit and a non-negative numeric quantity.'
    });
  }

  try {
    const resource = resourceService.createResource(req.body);
    return res.status(201).json({ valid: true, resource });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
      return res.status(409).json({ error: 'Resource ID already exists' });
    }
    return res.status(400).json({ error: 'Could not create resource' });
  }
}

function updateResource(req, res) {
  const updated = resourceService.updateResource(req.params.id, req.body);

  if (!updated) {
    return res.status(404).json({ error: 'Resource not found' });
  }

  res.json({ valid: true, resource: updated });
}

function deleteResource(req, res) {
  const deleted = resourceService.deleteResource(req.params.id);

  if (!deleted) {
    return res.status(404).json({ error: 'Resource not found' });
  }

  res.json({ valid: true, message: 'Resource deleted successfully' });
}
function getResourceSummary(req, res) {
  res.json({
    valid: true,
    summary: resourceService.getResourceSummary()
  });
}
module.exports = {
  getResources,
  getResource,
  createResource,
  updateResource,
  deleteResource,
  getResourceSummary
};
