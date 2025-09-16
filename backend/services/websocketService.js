const WebSocket = require('ws');

class WebSocketService {
  constructor() {
    this.wss = null;
    this.clients = new Set();
  }

  initialize(wss) {
    this.wss = wss;

    this.wss.on('connection', (ws, req) => {
      console.log('🔌 New WebSocket connection established');
      this.clients.add(ws);

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'CONNECTION_ESTABLISHED',
        data: {
          message: 'Connected to SplitGo WebSocket server',
          timestamp: new Date().toISOString()
        }
      }));

      // Handle incoming messages
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleClientMessage(ws, data);
        } catch (error) {
          console.error('❌ Invalid message format:', error.message);
        }
      });

      // Handle connection close
      ws.on('close', () => {
        console.log('🔌 WebSocket connection closed');
        this.clients.delete(ws);
      });

      // Handle connection error
      ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error.message);
        this.clients.delete(ws);
      });

      // Send initial data
      this.sendInitialData(ws);
    });

    console.log('✅ WebSocket service initialized');
  }

  handleClientMessage(ws, data) {
    console.log('📨 Received client message:', data);

    switch (data.type) {
      case 'PING':
        ws.send(JSON.stringify({
          type: 'PONG',
          data: { timestamp: new Date().toISOString() }
        }));
        break;

      case 'SUBSCRIBE_ACCOUNT':
        // Client wants to subscribe to specific account updates
        ws.subscribedAccount = data.account;
        console.log(`📡 Client subscribed to account: ${data.account}`);
        break;

      case 'REQUEST_BALANCES':
        // Client requesting current balances
        this.sendBalances(ws);
        break;

      case 'REQUEST_SHAREHOLDERS':
        // Client requesting shareholders information
        this.sendShareholdersInfo(ws);
        break;

      default:
        console.log('❓ Unknown message type:', data.type);
    }
  }

  async sendInitialData(ws) {
    try {
      // Send current shareholders info
      await this.sendShareholdersInfo(ws);
      
      // Send current balances
      await this.sendBalances(ws);
      
      // Send connection status
      ws.send(JSON.stringify({
        type: 'INITIAL_DATA_SENT',
        data: {
          message: 'Initial data sent successfully',
          timestamp: new Date().toISOString()
        }
      }));
    } catch (error) {
      console.error('❌ Error sending initial data:', error.message);
    }
  }

  async sendShareholdersInfo(ws) {
    try {
      const stellarService = require('./stellarService');
      const shareholders = stellarService.getShareHolders();
      
      ws.send(JSON.stringify({
        type: 'SHAREHOLDERS_INFO',
        data: {
          shareholders: shareholders,
          timestamp: new Date().toISOString()
        }
      }));
    } catch (error) {
      console.error('❌ Error sending shareholders info:', error.message);
    }
  }

  async sendBalances(ws) {
    try {
      const stellarService = require('./stellarService');
      const balances = await stellarService.getAccountBalances();
      
      ws.send(JSON.stringify({
        type: 'ACCOUNT_BALANCES',
        data: {
          balances: balances,
          timestamp: new Date().toISOString()
        }
      }));
    } catch (error) {
      console.error('❌ Error sending balances:', error.message);
    }
  }

  broadcast(message) {
    if (!this.wss) return;

    const messageString = JSON.stringify(message);
    let sentCount = 0;

    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(messageString);
          sentCount++;
        } catch (error) {
          console.error('❌ Error sending message to client:', error.message);
          this.clients.delete(client);
        }
      } else {
        this.clients.delete(client);
      }
    });

    if (sentCount > 0) {
      console.log(`📡 Broadcasted message to ${sentCount} clients:`, message.type);
    }
  }

  broadcastToAccount(accountId, message) {
    if (!this.wss) return;

    const messageString = JSON.stringify(message);
    let sentCount = 0;

    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN && client.subscribedAccount === accountId) {
        try {
          client.send(messageString);
          sentCount++;
        } catch (error) {
          console.error('❌ Error sending message to client:', error.message);
          this.clients.delete(client);
        }
      }
    });

    if (sentCount > 0) {
      console.log(`📡 Sent account-specific message to ${sentCount} clients for ${accountId}`);
    }
  }

  getConnectedClientsCount() {
    return this.clients.size;
  }

  // Periodic cleanup of dead connections
  startCleanupInterval() {
    setInterval(() => {
      this.clients.forEach((client) => {
        if (client.readyState !== WebSocket.OPEN) {
          this.clients.delete(client);
        }
      });
    }, 30000); // Clean up every 30 seconds
  }
}

module.exports = new WebSocketService();
