// models/Alert.js
const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
    machineId: {
        type: String,
        required: true,
        index: true
    },
    machineName: {
        type: String,
        required: true
    },
    severity: {
        type: String,
        enum: ['info', 'warning', 'danger', 'critical'],
        required: true
    },
    type: {
        type: String,
        enum: ['vibration', 'temperature', 'current', 'acoustic', 'health', 'connectivity'],
        required: true
    },
    message: {
        type: String,
        required: true
    },
    value: {
        type: Number
    },
    threshold: {
        type: Number
    },
    acknowledged: {
        type: Boolean,
        default: false
    },
    acknowledgedBy: {
        type: String
    },
    acknowledgedAt: {
        type: Date
    },
    resolved: {
        type: Boolean,
        default: false
    },
    resolvedAt: {
        type: Date
    },
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: true
});

// Indexes
alertSchema.index({ machineId: 1, timestamp: -1 });
alertSchema.index({ severity: 1, resolved: 1 });
alertSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Alert', alertSchema);