const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const http = require('http');
require('dotenv').config();

const paymentController = require('./controllers/paymentController');
const stellarService = require('./services/stellarService');
const websocketService = require('./services/websocketService');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/payments', require('./routes/payments'));
app.use('/api/shares', require('./routes/shares'));
app.use('/api/contract', require('./routes/contract'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Webhook endpoint for receiving payment notifications
app.post('/webhook/payment', paymentController.handlePaymentWebhook);

// Initialize WebSocket server
const wss = new WebSocket.Server({ server, path: '/ws' });
websocketService.initialize(wss);

// Initialize Stellar monitoring
stellarService.startTransactionMonitoring();

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`🚀 SplitGo Backend running on port ${PORT}`);
  console.log(`📡 WebSocket server available at ws://localhost:${PORT}/ws`);
  console.log(`🌟 Stellar network: ${process.env.STELLAR_NETWORK || 'testnet'}`);
});

module.exports = app;
