const express = require('express');
const cors = require('cors');
const healthRoutes = require('./routes/healthRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const taskRoutes = require('./routes/taskRoutes');
const resourceRoutes = require('./routes/resourceRoutes');
const taskResourceRoutes = require('./routes/taskResourceRoutes');
const resourceReadinessRoutes = require('./routes/resourceReadinessRoutes');
const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());
app.use('/api/tasks', taskRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/task-resources', taskResourceRoutes);
app.use('/api/resource-readiness', resourceReadinessRoutes);
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

module.exports = app;