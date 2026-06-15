const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Test health route
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Smart Travel Planner API is running!' });
});

// Routes (we will add these next)
const authRoutes = require('./routes/authRoutes');
const tripRoutes = require('./routes/tripRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const { errorHandler } = require('./middleware/errorHandler');

app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/weather', weatherRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.url} not found.` });
});

// Error handler (must be last)
app.use(errorHandler);

module.exports = app;