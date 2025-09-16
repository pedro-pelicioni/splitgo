import { useState, useEffect, useCallback } from 'react';
import apiService from '../services/apiService';
import storageService from '../services/storageService';
import { useWebSocket } from './useWebSocket';

export const usePaymentData = () => {
  const [balances, setBalances] = useState([]);
  const [shareholders, setShareholders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const { lastMessage, isConnected } = useWebSocket();

  // Load initial data from storage
  useEffect(() => {
    const storedTransactions = storageService.getTransactions();
    const storedShareholders = storageService.getShareholders();
    const storedBalances = storageService.getBalances();
    
    if (storedTransactions.length > 0) {
      setTransactions(storedTransactions);
    }
    if (storedShareholders.length > 0) {
      setShareholders(storedShareholders);
    }
    if (storedBalances) {
      setBalances(storedBalances);
    }
  }, []);

  // Fetch initial data
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [balancesResponse, shareholdersResponse] = await Promise.all([
        apiService.getBalances(),
        apiService.getShareholders()
      ]);

      if (balancesResponse.success) {
        const newBalances = balancesResponse.data.balances || [];
        setBalances(newBalances);
        storageService.saveBalances(newBalances);
      }

      if (shareholdersResponse.success) {
        const newShareholders = shareholdersResponse.data.shareholders || [];
        setShareholders(newShareholders);
        storageService.saveShareholders(newShareholders);
      }
    } catch (err) {
      setError(err.message);
      console.error('❌ Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Process WebSocket messages
  useEffect(() => {
    if (!lastMessage) return;

    const { type, data } = lastMessage;

    switch (type) {
      case 'ACCOUNT_BALANCES':
        if (data.balances) {
          setBalances(data.balances);
        }
        break;

      case 'SHAREHOLDERS_INFO':
        if (data.shareholders) {
          setShareholders(data.shareholders);
        }
        break;

      case 'NEW_PAYMENT':
        // Add new transaction to the list
        const newPaymentTx = {
          id: data.payment?.id || Date.now(),
          type: 'payment',
          amount: data.payment?.amount,
          asset: data.payment?.asset_type === 'native' ? 'XLM' : data.payment?.asset_code,
          timestamp: data.timestamp,
          status: 'received'
        };
        
        setTransactions(prev => {
          const updated = [newPaymentTx, ...prev.slice(0, 49)];
          storageService.saveTransaction(newPaymentTx);
          return updated;
        });
        break;

      case 'SWAP_COMPLETED':
        // Add swap transaction
        const newSwapTx = {
          id: data.transactionHash,
          type: 'swap',
          fromAmount: data.fromAmount,
          fromAsset: data.fromAsset,
          toAmount: data.toAmount,
          toAsset: data.toAsset,
          timestamp: data.timestamp,
          status: 'completed'
        };
        
        setTransactions(prev => {
          const updated = [newSwapTx, ...prev.slice(0, 49)];
          storageService.saveTransaction(newSwapTx);
          return updated;
        });
        break;

      case 'DISTRIBUTION_COMPLETED':
        // Add distribution transaction
        const newDistTx = {
          id: data.transactionHash,
          type: 'distribution',
          totalAmount: data.totalAmount,
          asset: data.asset,
          distributions: data.distributions,
          timestamp: data.timestamp,
          status: 'completed'
        };
        
        setTransactions(prev => {
          const updated = [newDistTx, ...prev.slice(0, 49)];
          storageService.saveTransaction(newDistTx);
          return updated;
        });
        break;

      case 'PAYMENT_ERROR':
      case 'PAYMENT_PROCESSING_ERROR':
        setError(data.error);
        break;

      default:
        break;
    }
  }, [lastMessage]);

  // Fetch data on mount and when connected
  useEffect(() => {
    if (isConnected) {
      fetchData();
    }
  }, [isConnected, fetchData]);

  // Auto-refresh balances every 10 seconds
  useEffect(() => {
    if (isConnected) {
      const interval = setInterval(async () => {
        try {
          const balancesResponse = await apiService.getBalances();
          if (balancesResponse.success) {
            setBalances(balancesResponse.data.balances || []);
          }
        } catch (error) {
          console.warn('Auto-refresh failed:', error.message);
        }
      }, 10000); // 10 seconds

      return () => clearInterval(interval);
    }
  }, [isConnected]);

  // Manual operations
  const processPayment = useCallback(async (amount, asset = 'XLM') => {
    try {
      const response = await apiService.processManualPayment(amount, asset);
      if (response.success) {
        // Transaction will be updated via WebSocket
        return response;
      }
      throw new Error(response.error || 'Payment processing failed');
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const performSwap = useCallback(async (amount, fromAsset = 'XLM', toAsset = 'USDC') => {
    try {
      const response = await apiService.performSwap(amount, fromAsset, toAsset);
      if (response.success) {
        // Transaction will be updated via WebSocket
        return response;
      }
      throw new Error(response.error || 'Swap failed');
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const refreshData = useCallback(() => {
    fetchData();
  }, [fetchData]);

  // Calculate total values
  const getTotalValue = useCallback((asset = 'USDC') => {
    const balance = balances.find(b => 
      (asset === 'XLM' && b.asset_type === 'native') ||
      (asset !== 'XLM' && b.asset_code === asset)
    );
    return balance ? parseFloat(balance.balance) : 0;
  }, [balances]);

  const getShareholderDistribution = useCallback(() => {
    return shareholders.map(holder => ({
      ...holder,
      expectedAmount: getTotalValue('USDC') * holder.share
    }));
  }, [shareholders, getTotalValue]);

  return {
    balances,
    shareholders,
    transactions,
    loading,
    error,
    isConnected,
    processPayment,
    performSwap,
    refreshData,
    getTotalValue,
    getShareholderDistribution,
    clearError: () => setError(null)
  };
};
