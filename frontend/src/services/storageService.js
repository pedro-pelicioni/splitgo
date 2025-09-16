class StorageService {
  constructor() {
    this.TRANSACTIONS_KEY = 'splitgo_transactions';
    this.SHAREHOLDERS_KEY = 'splitgo_shareholders';
    this.BALANCES_KEY = 'splitgo_balances';
  }

  // Transaction storage
  saveTransaction(transaction) {
    try {
      const transactions = this.getTransactions();
      const newTransaction = {
        ...transaction,
        id: transaction.id || `tx_${Date.now()}`,
        timestamp: transaction.timestamp || new Date().toISOString(),
        saved: true
      };
      
      // Add to beginning and keep last 100 transactions
      transactions.unshift(newTransaction);
      const limitedTransactions = transactions.slice(0, 100);
      
      localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(limitedTransactions));
      console.log('💾 Transaction saved to storage:', newTransaction.id);
      
      return newTransaction;
    } catch (error) {
      console.error('❌ Error saving transaction:', error);
      return transaction;
    }
  }

  getTransactions() {
    try {
      const stored = localStorage.getItem(this.TRANSACTIONS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('❌ Error loading transactions:', error);
      return [];
    }
  }

  clearTransactions() {
    localStorage.removeItem(this.TRANSACTIONS_KEY);
  }

  // Shareholders storage
  saveShareholders(shareholders) {
    try {
      localStorage.setItem(this.SHAREHOLDERS_KEY, JSON.stringify(shareholders));
      console.log('💾 Shareholders saved to storage');
    } catch (error) {
      console.error('❌ Error saving shareholders:', error);
    }
  }

  getShareholders() {
    try {
      const stored = localStorage.getItem(this.SHAREHOLDERS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('❌ Error loading shareholders:', error);
      return [];
    }
  }

  // Balances storage
  saveBalances(balances) {
    try {
      const balanceData = {
        balances: balances,
        timestamp: new Date().toISOString()
      };
      localStorage.setItem(this.BALANCES_KEY, JSON.stringify(balanceData));
    } catch (error) {
      console.error('❌ Error saving balances:', error);
    }
  }

  getBalances() {
    try {
      const stored = localStorage.getItem(this.BALANCES_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        // Return balances if they're less than 1 minute old
        const age = Date.now() - new Date(data.timestamp).getTime();
        if (age < 60000) { // 1 minute
          return data.balances;
        }
      }
      return null;
    } catch (error) {
      console.error('❌ Error loading balances:', error);
      return null;
    }
  }

  // Chart data for analytics
  getTransactionChartData() {
    const transactions = this.getTransactions();
    const now = new Date();
    const hourlyData = {};

    // Initialize last 24 hours
    for (let i = 23; i >= 0; i--) {
      const hour = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hourKey = hour.getHours();
      hourlyData[hourKey] = {
        hour: hourKey,
        payments: 0,
        swaps: 0,
        distributions: 0,
        total: 0
      };
    }

    // Process stored transactions
    transactions.forEach(tx => {
      const txDate = new Date(tx.timestamp);
      const hourKey = txDate.getHours();
      
      if (hourlyData[hourKey]) {
        hourlyData[hourKey][tx.type] = (hourlyData[hourKey][tx.type] || 0) + 1;
        hourlyData[hourKey].total++;
      }
    });

    return Object.values(hourlyData);
  }

  getTransactionTypeData() {
    const transactions = this.getTransactions();
    const types = {};
    
    transactions.forEach(tx => {
      types[tx.type] = (types[tx.type] || 0) + 1;
    });

    return Object.entries(types).map(([type, count]) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      value: count,
      color: type === 'payment' ? '#8884d8' : 
             type === 'swap' ? '#82ca9d' : '#ffc658'
    }));
  }

  // Clear all storage (for development)
  clearAll() {
    localStorage.removeItem(this.TRANSACTIONS_KEY);
    localStorage.removeItem(this.SHAREHOLDERS_KEY);
    localStorage.removeItem(this.BALANCES_KEY);
    console.log('🗑️ All storage cleared');
  }

  // Export data for backup
  exportData() {
    return {
      transactions: this.getTransactions(),
      shareholders: this.getShareholders(),
      balances: this.getBalances(),
      exportDate: new Date().toISOString()
    };
  }

  // Import data from backup
  importData(data) {
    try {
      if (data.transactions) {
        localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(data.transactions));
      }
      if (data.shareholders) {
        localStorage.setItem(this.SHAREHOLDERS_KEY, JSON.stringify(data.shareholders));
      }
      if (data.balances) {
        this.saveBalances(data.balances);
      }
      console.log('📥 Data imported successfully');
    } catch (error) {
      console.error('❌ Error importing data:', error);
    }
  }
}

export default new StorageService();
