const { Horizon, Asset, Keypair, TransactionBuilder, Networks, BASE_FEE, Operation } = require('@stellar/stellar-sdk');

class SwapService {
  constructor() {
    this.horizonServer = new Horizon.Server(
      process.env.HORIZON_URL || 'https://horizon-testnet.stellar.org'
    );
    this.networkPassphrase = process.env.STELLAR_PASSPHRASE || Networks.TESTNET;
  }

  /**
   * Simplified swap that just simulates the conversion for demo purposes
   */
  async simulateSwap(fromAmount, fromAsset, toAsset, keypair) {
    try {
      console.log(`🎭 Simulating swap: ${fromAmount} ${fromAsset} -> ${toAsset}`);
      
      // For demo purposes, just simulate the conversion
      let toAmount;
      
      if (fromAsset === 'XLM' && (toAsset === 'USDC' || toAsset === 'EURC')) {
        toAmount = (parseFloat(fromAmount) * 0.1).toFixed(2); // 1 XLM = 0.1 USD/EUR
      } else if ((fromAsset === 'USDC' || fromAsset === 'EURC') && toAsset === 'XLM') {
        toAmount = (parseFloat(fromAmount) * 10).toFixed(7); // 1 USD/EUR = 10 XLM
      } else if (fromAsset === 'USDC' && toAsset === 'EURC') {
        toAmount = (parseFloat(fromAmount) * 0.95).toFixed(2); // 1 USDC = 0.95 EURC
      } else if (fromAsset === 'EURC' && toAsset === 'USDC') {
        toAmount = (parseFloat(fromAmount) * 1.05).toFixed(2); // 1 EURC = 1.05 USDC
      } else {
        toAmount = fromAmount; // Same asset
      }

      // Create a mock transaction hash for demo
      const mockHash = `demo_swap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      console.log(`✅ Simulated swap: ${fromAmount} ${fromAsset} -> ${toAmount} ${toAsset}`);
      
      return {
        hash: mockHash,
        fromAmount,
        fromAsset,
        toAmount,
        toAsset,
        simulated: true,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Swap simulation failed:', error.message);
      throw error;
    }
  }

  /**
   * Real swap using Stellar DEX (for when liquidity is available)
   */
  async performRealSwap(fromAmount, fromAsset, toAsset, keypair) {
    try {
      const account = await this.horizonServer.loadAccount(keypair.publicKey());
      
      // Define assets
      const fromAssetObj = fromAsset === 'XLM' ? Asset.native() :
                          fromAsset === 'USDC' ? new Asset('USDC', process.env.USDC_ISSUER) :
                          fromAsset === 'EURC' ? new Asset('EURC', process.env.EURC_ISSUER) : null;
      
      const toAssetObj = toAsset === 'XLM' ? Asset.native() :
                        toAsset === 'USDC' ? new Asset('USDC', process.env.USDC_ISSUER) :
                        toAsset === 'EURC' ? new Asset('EURC', process.env.EURC_ISSUER) : null;

      if (!fromAssetObj || !toAssetObj) {
        throw new Error('Unsupported asset');
      }

      // Calculate target amount
      const targetAmount = this.calculateTargetAmount(fromAmount, fromAsset, toAsset);

      const transaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      })
        .addOperation(Operation.pathPaymentStrictReceive({
          sendAsset: fromAssetObj,
          sendMax: fromAmount,
          destination: keypair.publicKey(),
          destAsset: toAssetObj,
          destAmount: targetAmount
        }))
        .setTimeout(30)
        .build();

      transaction.sign(keypair);
      const result = await this.horizonServer.submitTransaction(transaction);
      
      console.log(`✅ Real swap completed: ${fromAmount} ${fromAsset} -> ${targetAmount} ${toAsset}`);
      
      return {
        ...result,
        fromAmount,
        fromAsset,
        toAmount: targetAmount,
        toAsset,
        simulated: false
      };
      
    } catch (error) {
      console.error('❌ Real swap failed:', error.message);
      // Fallback to simulation
      console.log('🔄 Falling back to simulation...');
      return await this.simulateSwap(fromAmount, fromAsset, toAsset, keypair);
    }
  }

  calculateTargetAmount(fromAmount, fromAsset, toAsset) {
    const amount = parseFloat(fromAmount);
    
    // Simplified exchange rates for demo
    const rates = {
      'XLM_USDC': 0.1,
      'XLM_EURC': 0.095,
      'USDC_XLM': 10,
      'USDC_EURC': 0.95,
      'EURC_XLM': 10.5,
      'EURC_USDC': 1.05
    };
    
    const rateKey = `${fromAsset}_${toAsset}`;
    const rate = rates[rateKey] || 1;
    
    return (amount * rate).toFixed(7);
  }

  /**
   * Get available trading pairs
   */
  getAvailablePairs() {
    return [
      { from: 'XLM', to: 'USDC', rate: 0.1 },
      { from: 'XLM', to: 'EURC', rate: 0.095 },
      { from: 'USDC', to: 'XLM', rate: 10 },
      { from: 'USDC', to: 'EURC', rate: 0.95 },
      { from: 'EURC', to: 'XLM', rate: 10.5 },
      { from: 'EURC', to: 'USDC', rate: 1.05 }
    ];
  }
}

module.exports = new SwapService();
