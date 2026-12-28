const express = require('express');
const cors = require('cors');
const healthRoutes = require('./routes/healthRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/schedule', scheduleRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

module.exports = app;