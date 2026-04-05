// test-mqtt.js
const mqtt = require('mqtt');
const client = mqtt.connect('mqtt://broker.emqx.io:1883');

client.on('connect', () => {
    console.log('Connected to MQTT broker');
    
    // Send test data
    const testData = {
        machine_id: 'TEST001',
        vibration_rms: 3.5,
        temperature: 72,
        current_load: 48,
        acoustic_level: 58
    };
    
    client.publish('yantra_kavach/TEST001/sensors', JSON.stringify(testData));
    console.log('Test data sent');
    
    setTimeout(() => {
        client.end();
        process.exit(0);
    }, 1000);
});