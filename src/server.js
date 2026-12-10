require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const trackerRoutes = require('./routes/trackerRoutes');
const scanRoutes = require('./routes/scanRoutes');
const reportRoutes = require('./routes/reportRoutes');
const devRoutes = require('./routes/devRoutes');
const analyzeRoutes = require('./routes/analyzeRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
connectDB();

// Health check
app.get('/', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Review Intelligence Backend is running',
    mockMode: process.env.USE_MOCK !== 'false',
  });
});

// Routes
app.use('/api/trackers', trackerRoutes);
app.use('/api/scan', scanRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dev', devRoutes);
app.use('/api/analyze', analyzeRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
