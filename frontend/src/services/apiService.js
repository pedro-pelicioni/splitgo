import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

class ApiService {
  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        console.log('📤 API Request:', config.method?.toUpperCase(), config.url);
        return config;
      },
      (error) => {
        console.error('❌ API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        console.log('📥 API Response:', response.status, response.config.url);
        return response;
      },
      (error) => {
        console.error('❌ API Response Error:', error.response?.status, error.message);
        return Promise.reject(error);
      }
    );
  }

  // Payment related endpoints
  async getBalances() {
    try {
      const response = await this.client.get('/payments/balances');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Failed to fetch balances');
    }
  }

  async processManualPayment(amount, asset = 'XLM') {
    try {
      const response = await this.client.post('/payments/process', {
        amount,
        asset
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Failed to process manual payment');
    }
  }

  async performSwap(amount, fromAsset = 'XLM', toAsset = 'USDC') {
    try {
      const response = await this.client.post('/payments/swap', {
        amount,
        fromAsset,
        toAsset
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Failed to perform swap');
    }
  }

  async getPaymentHistory() {
    try {
      const response = await this.client.get('/payments/history');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Failed to fetch payment history');
    }
  }

  // Shareholder related endpoints
  async getShareholders() {
    try {
      const response = await this.client.get('/shares');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Failed to fetch shareholders');
    }
  }

  // Health check
  async healthCheck() {
    try {
      const response = await this.client.get('/health', {
        baseURL: 'http://localhost:3001' // Direct to server root
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Health check failed');
    }
  }

  // Error handling helper
  handleError(error, defaultMessage) {
    const message = error.response?.data?.error || 
                   error.response?.data?.message || 
                   error.message || 
                   defaultMessage;
    
    return new Error(message);
  }

  // Stellar Explorer integration
  async getStellarTransaction(hash) {
    try {
      const response = await axios.get(
        `https://api.stellar.expert/explorer/testnet/tx/${hash}`
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Failed to fetch Stellar transaction');
    }
  }

  async getStellarAccount(accountId) {
    try {
      const response = await axios.get(
        `https://api.stellar.expert/explorer/testnet/account/${accountId}`
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Failed to fetch Stellar account');
    }
  }
}

export default new ApiService();
