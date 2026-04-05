// routes/alerts.js
const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');

// Get all alerts
router.get('/', async (req, res) => {
    try {
        const { limit = 50, resolved, severity, machineId } = req.query;
        
        let query = {};
        if (resolved !== undefined) query.resolved = resolved === 'true';
        if (severity) query.severity = severity;
        if (machineId) query.machineId = machineId;
        
        const alerts = await Alert.find(query)
            .sort({ timestamp: -1 })
            .limit(parseInt(limit));
        
        res.json(alerts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single alert
router.get('/:id', async (req, res) => {
    try {
        const alert = await Alert.findById(req.params.id);
        if (!alert) {
            return res.status(404).json({ error: 'Alert not found' });
        }
        res.json(alert);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Acknowledge alert
router.put('/:id/acknowledge', async (req, res) => {
    try {
        const { acknowledgedBy } = req.body;
        const alert = await Alert.findByIdAndUpdate(
            req.params.id,
            {
                acknowledged: true,
                acknowledgedBy,
                acknowledgedAt: new Date()
            },
            { new: true }
        );
        
        if (!alert) {
            return res.status(404).json({ error: 'Alert not found' });
        }
        
        res.json(alert);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Resolve alert
router.put('/:id/resolve', async (req, res) => {
    try {
        const alert = await Alert.findByIdAndUpdate(
            req.params.id,
            {
                resolved: true,
                resolvedAt: new Date()
            },
            { new: true }
        );
        
        if (!alert) {
            return res.status(404).json({ error: 'Alert not found' });
        }
        
        res.json(alert);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Bulk acknowledge alerts
router.post('/bulk/acknowledge', async (req, res) => {
    try {
        const { alertIds, acknowledgedBy } = req.body;
        
        await Alert.updateMany(
            { _id: { $in: alertIds } },
            {
                acknowledged: true,
                acknowledgedBy,
                acknowledgedAt: new Date()
            }
        );
        
        res.json({ message: `${alertIds.length} alerts acknowledged` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete alert
router.delete('/:id', async (req, res) => {
    try {
        const alert = await Alert.findByIdAndDelete(req.params.id);
        if (!alert) {
            return res.status(404).json({ error: 'Alert not found' });
        }
        res.json({ message: 'Alert deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;