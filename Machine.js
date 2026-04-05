// models/Machine.js
const mongoose = require('mongoose');

const machineSchema = new mongoose.Schema({
    machineId: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    industry: {
        type: String,
        enum: ['textile', 'automotive', 'food', 'pharmaceutical', 'plastic', 'metal', 'packaging', 'other'],
        default: 'other'
    },
    status: {
        type: String,
        enum: ['online', 'offline', 'maintenance', 'warning', 'danger'],
        default: 'offline'
    },
    healthScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 100
    },
    lastSeen: {
        type: Date,
        default: Date.now
    },
    registeredAt: {
        type: Date,
        default: Date.now
    },
    thresholds: {
        vibration: { normal: Number, warning: Number, danger: Number, default: { normal: 3, warning: 5, danger: 7 } },
        temperature: { normal: Number, warning: Number, danger: Number, default: { normal: 75, warning: 85, danger: 95 } },
        current: { normal: Number, warning: Number, danger: Number, default: { normal: 50, warning: 65, danger: 80 } },
        acoustic: { normal: Number, warning: Number, danger: Number, default: { normal: 65, warning: 75, danger: 85 } }
    },
    metadata: {
        type: Map,
        of: mongoose.Schema.Types.Mixed
    }
}, {
    timestamps: true
});

// Index for faster queries
machineSchema.index({ machineId: 1 });
machineSchema.index({ status: 1 });
machineSchema.index({ healthScore: -1 });

module.exports = mongoose.model('Machine', machineSchema);