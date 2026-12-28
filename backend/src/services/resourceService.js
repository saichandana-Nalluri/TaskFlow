
const db = require('../../database/db');

function getAllResources() {
  return db.prepare(
    'SELECT * FROM resources ORDER BY createdAt DESC'
  ).all();
}

function getResourceById(id) {
  return db.prepare(
    'SELECT * FROM resources WHERE id = ?'
  ).get(id) || null;
}

function createResource(resource) {
  db.prepare(`
    INSERT INTO resources
    (id, name, category, quantity, unit, location, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    resource.id,
    resource.name,
    resource.category,
    resource.quantity,
    resource.unit,
    resource.location || '',
    resource.status || 'Available'
  );

  return getResourceById(resource.id);
}

function updateResource(id, resource) {
  const existing = getResourceById(id);
  if (!existing) return null;

  const updated = { ...existing, ...resource, id };

  db.prepare(`
    UPDATE resources
    SET name = ?, category = ?, quantity = ?,
        unit = ?, location = ?, status = ?,
        updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    updated.name,
    updated.category,
    updated.quantity,
    updated.unit,
    updated.location || '',
    updated.status || 'Available',
    id
  );

  return getResourceById(id);
}

function deleteResource(id) {
  return db.prepare(
    'DELETE FROM resources WHERE id = ?'
  ).run(id).changes > 0;
}
function getResourceSummary() {
  const resources = getAllResources();

  const totalResources = resources.length;

  const available = resources.filter(
    resource => resource.status === 'Available'
  ).length;

  const unavailable = resources.filter(
    resource => resource.status !== 'Available'
  ).length;

  const lowStock = resources.filter(
    resource => resource.quantity <= 10
  );

  return {
    totalResources,
    available,
    unavailable,
    lowStockCount: lowStock.length,
    lowStockResources: lowStock
  };
}

module.exports = {
  getAllResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  getResourceSummary
};
