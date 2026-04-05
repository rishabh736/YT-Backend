// routes/machines.js
const express = require('express');
const router = express.Router();
const Machine = require('../models/Machine');
const SensorData = require('../models/SensorData');
const Alert = require('../models/Alert');
const { authenticate } = require('../middleware/auth');

// Get all machines
router.get('/', async (req, res) => {
    try {
        const machines = await Machine.find().sort({ createdAt: -1 });
        res.json(machines);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single machine
router.get('/:machineId', async (req, res) => {
    try {
        const machine = await Machine.findOne({ machineId: req.params.machineId });
        if (!machine) {
            return res.status(404).json({ error: 'Machine not found' });
        }
        res.json(machine);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Register new machine
router.post('/', async (req, res) => {
    try {
        const { machineId, name, location, industry } = req.body;
        
        const existingMachine = await Machine.findOne({ machineId });
        if (existingMachine) {
            return res.status(400).json({ error: 'Machine already exists' });
        }
        
        const machine = new Machine({
            machineId,
            name,
            location,
            industry,
            registeredAt: new Date()
        });
        
        await machine.save();
        res.status(201).json(machine);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update machine
router.put('/:machineId', async (req, res) => {
    try {
        const machine = await Machine.findOneAndUpdate(
            { machineId: req.params.machineId },
            { $set: req.body },
            { new: true }
        );
        
        if (!machine) {
            return res.status(404).json({ error: 'Machine not found' });
        }
        
        res.json(machine);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete machine
router.delete('/:machineId', async (req, res) => {
    try {
        const machine = await Machine.findOneAndDelete({ machineId: req.params.machineId });
        if (!machine) {
            return res.status(404).json({ error: 'Machine not found' });
        }
        
        // Delete associated data
        await SensorData.deleteMany({ machineId: req.params.machineId });
        await Alert.deleteMany({ machineId: req.params.machineId });
        
        res.json({ message: 'Machine deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get machine history
router.get('/:machineId/history', async (req, res) => {
    try {
        const { limit = 100, startDate, endDate } = req.query;
        
        let query = { machineId: req.params.machineId };
        if (startDate || endDate) {
            query.timestamp = {};
            if (startDate) query.timestamp.$gte = new Date(startDate);
            if (endDate) query.timestamp.$lte = new Date(endDate);
        }
        
        const data = await SensorData.find(query)
            .sort({ timestamp: -1 })
            .limit(parseInt(limit));
        
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get machine analytics
router.get('/:machineId/analytics', async (req, res) => {
    try {
        const { period = '24h' } = req.query;
        let startDate;
        
        switch (period) {
            case '24h': startDate = new Date(Date.now() - 24 * 60 * 60 * 1000); break;
            case '7d': startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); break;
            case '30d': startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); break;
            default: startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
        }
        
        const [stats, trend, alerts] = await Promise.all([
            SensorData.aggregate([
                { $match: { machineId: req.params.machineId, timestamp: { $gte: startDate } } },
                { $group: {
                    _id: null,
                    avgVibration: { $avg: '$vibration.rms' },
                    avgTemperature: { $avg: '$temperature' },
                    avgCurrent: { $avg: '$current' },
                    avgAcoustic: { $avg: '$acoustic' },
                    avgHealth: { $avg: '$healthScore' },
                    maxHealth: { $max: '$healthScore' },
                    minHealth: { $min: '$healthScore' },
                    dataPoints: { $sum: 1 }
                }}
            ]),
            SensorData.aggregate([
                { $match: { machineId: req.params.machineId, timestamp: { $gte: startDate } } },
                { $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d-%H', date: '$timestamp' } },
                    avgHealth: { $avg: '$healthScore' },
                    avgVibration: { $avg: '$vibration.rms' }
                }},
                { $sort: { _id: 1 } }
            ]),
            Alert.find({ 
                machineId: req.params.machineId,
                timestamp: { $gte: startDate }
            }).sort({ timestamp: -1 }).limit(50)
        ]);
        
        res.json({
            period,
            summary: stats[0] || {},
            trend: trend,
            recentAlerts: alerts,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Send command to machine
router.post('/:machineId/command', async (req, res) => {
    try {
        const { command, params } = req.body;
        const mqttService = require('../services/mqttService');
        
        const success = mqttService.publishCommand(req.params.machineId, command, params);
        
        if (success) {
            res.json({ message: 'Command sent successfully', command, params });
        } else {
            res.status(500).json({ error: 'Failed to send command' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;