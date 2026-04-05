// models/SensorData.js
const mongoose = require('mongoose');

const sensorDataSchema = new mongoose.Schema({
    machineId: {
        type: String,
        required: true,
        index: true
    },
    vibration: {
        x: { type: Number, default: 0 },
        y: { type: Number, default: 0 },
        z: { type: Number, default: 0 },
        rms: { type: Number, default: 0 }
    },
    temperature: {
        type: Number,
        required: true,
        default: 0
    },
    current: {
        type: Number,
        required: true,
        default: 0
    },
    acoustic: {
        type: Number,
        required: true,
        default: 0
    },
    healthScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 100
    },
    status: {
        type: String,
        enum: ['normal', 'warning', 'danger'],
        default: 'normal'
    },
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: true
});

// Compound index for time-series queries
sensorDataSchema.index({ machineId: 1, timestamp: -1 });
sensorDataSchema.index({ timestamp: -1 });

// TTL index to auto-delete old data (30 days)
sensorDataSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 });

module.exports = mongoose.model('SensorData', sensorDataSchema);