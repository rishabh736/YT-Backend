// services/websocketService.js
const { logger } = require('../utils/logger');

let io = null;
let clients = new Map();

class WebSocketService {
    init(socketIo) {
        io = socketIo;
        
        io.on('connection', (socket) => {
            logger.info(`Client connected: ${socket.id}`);
            clients.set(socket.id, {
                id: socket.id,
                connectedAt: new Date(),
                subscriptions: []
            });
            
            // Handle subscription
            socket.on('subscribe', (data) => {
                const { machineId, type } = data;
                const room = `${type}:${machineId}`;
                socket.join(room);
                
                const client = clients.get(socket.id);
                if (client) {
                    client.subscriptions.push(room);
                    clients.set(socket.id, client);
                }
                
                logger.debug(`Client ${socket.id} subscribed to ${room}`);
            });
            
            // Handle unsubscription
            socket.on('unsubscribe', (data) => {
                const { machineId, type } = data;
                const room = `${type}:${machineId}`;
                socket.leave(room);
                
                const client = clients.get(socket.id);
                if (client) {
                    client.subscriptions = client.subscriptions.filter(s => s !== room);
                    clients.set(socket.id, client);
                }
            });
            
            // Handle ping/pong for connection health
            socket.on('ping', () => {
                socket.emit('pong');
            });
            
            // Handle disconnection
            socket.on('disconnect', () => {
                logger.info(`Client disconnected: ${socket.id}`);
                clients.delete(socket.id);
            });
        });
    }
    
    broadcastSensorData(machineId, data) {
        if (!io) return;
        io.to(`sensor:${machineId}`).emit('sensor-data', {
            machineId,
            data,
            timestamp: new Date().toISOString()
        });
        // Also broadcast to all for dashboard overview
        io.emit('global-sensor-data', { machineId, data });
    }
    
    broadcastAlert(alert) {
        if (!io) return;
        io.to(`alert:${alert.machineId}`).emit('new-alert', alert);
        io.emit('global-alert', alert);
    }
    
    broadcastStatusUpdate(machineId, status) {
        if (!io) return;
        io.to(`status:${machineId}`).emit('status-update', { machineId, status });
        io.emit('global-status-update', { machineId, status });
    }
    
    sendToClient(socketId, event, data) {
        if (!io) return;
        const socket = io.sockets.sockets.get(socketId);
        if (socket) {
            socket.emit(event, data);
        }
    }
    
    getConnectedClients() {
        return Array.from(clients.values());
    }
}

module.exports = new WebSocketService();