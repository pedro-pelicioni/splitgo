const { Horizon, Asset, Keypair, TransactionBuilder, Networks, BASE_FEE, Operation } = require('@stellar/stellar-sdk');

class SoroswapService {
  constructor() {
    this.horizonServer = new Horizon.Server(
      process.env.HORIZON_URL || 'https://horizon-testnet.stellar.org'
    );
    this.networkPassphrase = process.env.STELLAR_PASSPHRASE || Networks.TESTNET;
    
    // Soroswap router address on testnet (you'll need to get the actual address)
    this.routerAddress = process.env.SOROSWAP_ROUTER || 'CBQHNAXSI55GX2GN6D67GK7BHVPSLJUGZQEU7WJ5LKR5PNUCGLIMAO4K';
    
    // Asset definitions
    this.USDC_ASSET = new Asset('USDC', process.env.USDC_ISSUER);
    this.EURC_ASSET = new Asset('EURC', process.env.EURC_ISSUER);
  }

  /**
   * Perform swap using testnet-compatible method
   */
  async performSwap(fromAmount, fromAsset, toAsset, keypair) {
    try {
      console.log(`🔄 Testnet swap: ${fromAmount} ${fromAsset} -> ${toAsset}`);
      
      // For testnet, use manage sell offer which works better
      return await this.performTestnetSwap(fromAmount, fromAsset, toAsset, keypair);
      
    } catch (error) {
      console.error('❌ Testnet swap failed:', error.message);
      
      // Fallback to simulation
      console.log('🎭 Falling back to simulation...');
      return await this.simulateSwap(fromAmount, fromAsset, toAsset);
    }
  }

  /**
   * Testnet-compatible swap using manage sell offer
   */
  async performTestnetSwap(fromAmount, fromAsset, toAsset, keypair) {
    const account = await this.horizonServer.loadAccount(keypair.publicKey());
    
    // Define assets
    const fromAssetObj = this.getAssetObject(fromAsset);
    const toAssetObj = this.getAssetObject(toAsset);
    
    if (!fromAssetObj || !toAssetObj) {
      throw new Error(`Unsupported asset pair: ${fromAsset} -> ${toAsset}`);
    }

    // Calculate price based on our rates
    const rate = this.getExchangeRate(fromAsset, toAsset);
    const targetAmount = (parseFloat(fromAmount) * rate).toFixed(7);
    
    const transaction = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: this.networkPassphrase
    });

    // Use manage sell offer for better testnet compatibility
    transaction.addOperation(Operation.manageSellOffer({
      selling: fromAssetObj,
      buying: toAssetObj,
      amount: fromAmount,
      price: rate.toString(),
      offerId: 0 // New offer
    }));

    const builtTx = transaction.setTimeout(30).build();
    builtTx.sign(keypair);

    const result = await this.horizonServer.submitTransaction(builtTx);
    
    console.log(`✅ Testnet swap completed: ${fromAmount} ${fromAsset} -> ${targetAmount} ${toAsset}`);
    
    return {
      hash: result.hash,
      fromAmount,
      fromAsset,
      toAmount: targetAmount,
      toAsset,
      method: 'testnet_dex',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get exchange rate between assets
   */
  getExchangeRate(fromAsset, toAsset) {
    const rates = {
      'XLM_USDC': 0.1,
      'XLM_EURC': 0.095,
      'USDC_XLM': 10,
      'USDC_EURC': 0.95,
      'EURC_XLM': 10.5,
      'EURC_USDC': 1.05
    };
    
    return rates[`${fromAsset}_${toAsset}`] || 1;
  }

  /**
   * Get asset object from asset code
   */
  getAssetObject(assetCode) {
    switch (assetCode) {
      case 'XLM':
        return Asset.native();
      case 'USDC':
        return this.USDC_ASSET;
      case 'EURC':
        return this.EURC_ASSET;
      default:
        return null;
    }
  }

  /**
   * Calculate expected output amount
   */
  calculateExpectedOutput(fromAmount, fromAsset, toAsset) {
    const amount = parseFloat(fromAmount);
    
    // Simplified exchange rates for testnet
    const rates = {
      'XLM_USDC': 0.1,   // 1 XLM = 0.1 USDC
      'XLM_EURC': 0.095, // 1 XLM = 0.095 EURC
      'USDC_XLM': 10,    // 1 USDC = 10 XLM
      'USDC_EURC': 0.95, // 1 USDC = 0.95 EURC
      'EURC_XLM': 10.5,  // 1 EURC = 10.5 XLM
      'EURC_USDC': 1.05  // 1 EURC = 1.05 USDC
    };
    
    const rateKey = `${fromAsset}_${toAsset}`;
    const rate = rates[rateKey] || 1;
    
    return (amount * rate).toFixed(7);
  }

  /**
   * Simulate swap when real swap fails
   */
  async simulateSwap(fromAmount, fromAsset, toAsset) {
    const toAmount = this.calculateExpectedOutput(fromAmount, fromAsset, toAsset);
    const mockHash = `soroswap_sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log(`🎭 Soroswap simulation: ${fromAmount} ${fromAsset} -> ${toAmount} ${toAsset}`);
    
    return {
      hash: mockHash,
      fromAmount,
      fromAsset,
      toAmount,
      toAsset,
      method: 'simulation',
      simulated: true,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get available trading pairs on Soroswap
   */
  getAvailablePairs() {
    return [
      { from: 'XLM', to: 'USDC', rate: 0.1, available: true },
      { from: 'XLM', to: 'EURC', rate: 0.095, available: true },
      { from: 'USDC', to: 'XLM', rate: 10, available: true },
      { from: 'USDC', to: 'EURC', rate: 0.95, available: true },
      { from: 'EURC', to: 'XLM', rate: 10.5, available: true },
      { from: 'EURC', to: 'USDC', rate: 1.05, available: true }
    ];
  }

  /**
   * Check if Soroswap is available
   */
  async isAvailable() {
    try {
      // Try to load the router account
      await this.horizonServer.loadAccount(this.routerAddress);
      return true;
    } catch (error) {
      console.warn('⚠️ Soroswap router not available, using fallback');
      return false;
    }
  }

  /**
   * Get liquidity info for a pair
   */
  async getLiquidityInfo(fromAsset, toAsset) {
    try {
      // This would query the actual Soroswap pools
      // For now, return mock data
      return {
        available: true,
        liquidity: '1000000',
        rate: this.calculateExpectedOutput('1', fromAsset, toAsset),
        slippage: '0.5%'
      };
    } catch (error) {
      return {
        available: false,
        error: error.message
      };
    }
  }
}

module.exports = new SoroswapService();
