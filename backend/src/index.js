require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');
const db = require('./db');

const app = express();
const port = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

// Health Check
app.get('/health', async (req, res) => {
    try {
        await db.query('SELECT 1');
        res.status(200).json({
            status: 'healthy',
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(200).json({
            status: 'healthy',
            database: 'disconnected',
            timestamp: new Date().toISOString()
        });
    }
});

// API Routes
app.use('/api/v1', apiRoutes);

// Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        error: {
            code: 'INTERNAL_SERVER_ERROR',
            description: 'An unexpected error occurred'
        }
    });
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
