import { useState, useEffect, useCallback } from 'react';
import websocketService from '../services/websocketService';

export const useWebSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Connect to WebSocket
    websocketService.connect();

    // Set up event listeners
    const handleConnection = (data) => {
      setIsConnected(data.connected);
      if (data.connected) {
        setError(null);
      }
    };

    const handleError = (data) => {
      setError(data.error);
    };

    const handleMessage = (data) => {
      setLastMessage({
        type: 'message',
        data,
        timestamp: new Date().toISOString()
      });
    };

    // Register listeners
    websocketService.on('connection', handleConnection);
    websocketService.on('error', handleError);
    
    // Listen to all message types
    const messageTypes = [
      'NEW_PAYMENT',
      'SWAP_COMPLETED',
      'DISTRIBUTION_COMPLETED',
      'ACCOUNT_BALANCES',
      'SHAREHOLDERS_INFO',
      'WEBHOOK_RECEIVED',
      'PAYMENT_ERROR',
      'CONNECTION_ESTABLISHED'
    ];

    messageTypes.forEach(type => {
      websocketService.on(type, (data) => {
        setLastMessage({
          type,
          data,
          timestamp: new Date().toISOString()
        });
      });
    });

    // Cleanup on unmount
    return () => {
      websocketService.disconnect();
    };
  }, []);

  const sendMessage = useCallback((type, data) => {
    websocketService.send(type, data);
  }, []);

  const subscribeToAccount = useCallback((accountId) => {
    websocketService.subscribeToAccount(accountId);
  }, []);

  const requestBalances = useCallback(() => {
    websocketService.requestBalances();
  }, []);

  const requestShareholders = useCallback(() => {
    websocketService.requestShareholders();
  }, []);

  return {
    isConnected,
    lastMessage,
    error,
    sendMessage,
    subscribeToAccount,
    requestBalances,
    requestShareholders
  };
};
