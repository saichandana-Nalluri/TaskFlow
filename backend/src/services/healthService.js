function getHealthStatus() {
  return {
    status: 'UP',
    service: 'taskflow-backend',
    timestamp: new Date().toISOString(),
  };
}
module.exports = { getHealthStatus };