// routes/api.js
const express = require('express');
const router = express.Router();
const Machine = require('../models/Machine');
const SensorData = require('../models/SensorData');
const Alert = require('../models/Alert');
const { authenticate, authorize } = require('../middleware/auth');
const { validateMachine, validateAlert } = require('../middleware/validation');

// Dashboard summary
router.get('/dashboard/summary', async (req, res) => {
    try {
        const [
            totalMachines,
            onlineMachines,
            warningMachines,
            dangerMachines,
            unreadAlerts,
            avgHealth
        ] = await Promise.all([
            Machine.countDocuments(),
            Machine.countDocuments({ status: 'online' }),
            Machine.countDocuments({ status: 'warning' }),
            Machine.countDocuments({ status: 'danger' }),
            Alert.countDocuments({ resolved: false }),
            Machine.aggregate([
                { $group: { _id: null, avg: { $avg: '$healthScore' } } }
            ])
        ]);
        
        const recentAlerts = await Alert.find({ resolved: false })
            .sort({ timestamp: -1 })
            .limit(10);
        
        const recentData = await SensorData.aggregate([
            { $sort: { timestamp: -1 } },
            { $group: { _id: '$machineId', lastData: { $first: '$$ROOT' } } }
        ]);
        
        res.json({
            totalMachines,
            onlineMachines,
            warningMachines,
            dangerMachines,
            unreadAlerts,
            avgHealth: avgHealth[0]?.avg || 0,
            recentAlerts,
            recentData: recentData.map(d => d.lastData)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// System health
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        services: {
            database: mongoose.connection.readyState === 1,
            mqtt: mqttService.isConnected()
        }
    });
});

// Statistics
router.get('/statistics', async (req, res) => {
    try {
        const { period = '24h' } = req.query;
        let startDate;
        
        switch (period) {
            case '24h': startDate = new Date(Date.now() - 24 * 60 * 60 * 1000); break;
            case '7d': startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); break;
            case '30d': startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); break;
            default: startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
        }
        
        const [alertsBySeverity, alertsByType, topMachines, dataPoints] = await Promise.all([
            Alert.aggregate([
                { $match: { timestamp: { $gte: startDate } } },
                { $group: { _id: '$severity', count: { $sum: 1 } } }
            ]),
            Alert.aggregate([
                { $match: { timestamp: { $gte: startDate } } },
                { $group: { _id: '$type', count: { $sum: 1 } } }
            ]),
            Machine.find().sort({ healthScore: 1 }).limit(5),
            SensorData.countDocuments({ timestamp: { $gte: startDate } })
        ]);
        
        res.json({
            period,
            alertsBySeverity,
            alertsByType,
            worstMachines: topMachines,
            totalDataPoints: dataPoints,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;