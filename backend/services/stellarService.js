const {
  Horizon,
  Asset,
  Keypair,
  TransactionBuilder,
  Networks,
  BASE_FEE,
  Operation
} = require('@stellar/stellar-sdk');
const axios = require('axios');
const websocketService = require('./websocketService');
const sorobanService = require('./sorobanService');
const soroswapService = require('./soroswapService');

class StellarService {
  constructor() {
    this.horizonServer = new Horizon.Server(
      process.env.HORIZON_URL || 'https://horizon-testnet.stellar.org'
    );
    this.networkPassphrase = process.env.STELLAR_PASSPHRASE || Networks.TESTNET;
    this.mainKeypair = null;
    this.shareHolders = [];
    this.isMonitoring = false;
    
    // Asset definitions
    this.USDC_ASSET = new Asset('USDC', process.env.USDC_ISSUER);
    this.EURC_ASSET = new Asset('EURC', process.env.EURC_ISSUER);
    
    this.initializeService();
  }

  async initializeService() {
    try {
      // Initialize main account keypair safely
      if (process.env.MAIN_ACCOUNT_SECRET && process.env.MAIN_ACCOUNT_SECRET !== 'YOUR_SECRET_KEY_HERE') {
        try {
          this.mainKeypair = Keypair.fromSecret(process.env.MAIN_ACCOUNT_SECRET);
          console.log(`🔑 Main account initialized: ${this.mainKeypair.publicKey()}`);
        } catch (error) {
          console.warn('⚠️  Invalid MAIN_ACCOUNT_SECRET provided. Using demo mode.');
          this.mainKeypair = null;
        }
      } else {
        console.log('🎭 Running in demo mode - configure MAIN_ACCOUNT_SECRET for real functionality');
      }

      // Initialize shareholders safely
      if (process.env.SHARE_HOLDERS && process.env.SHARE_HOLDERS !== '[]') {
        try {
          this.shareHolders = JSON.parse(process.env.SHARE_HOLDERS);
          console.log(`👥 ${this.shareHolders.length} shareholders configured`);
        } catch (error) {
          console.warn('⚠️  Invalid SHARE_HOLDERS JSON. Using demo shareholders.');
          this.shareHolders = this.getDefaultShareholders();
        }
      } else {
        console.log('🎭 Using demo shareholders');
        this.shareHolders = this.getDefaultShareholders();
      }

      // Ensure main account has trustlines for USDC and EURC
      await this.setupTrustlines();
      
    } catch (error) {
      console.error('❌ Error initializing Stellar service:', error.message);
    }
  }

  getDefaultShareholders() {
    return [
      { name: "Electric Company", wallet: "demo_electric", share: 0.4 },
      { name: "Car Brand Royalties", wallet: "demo_car", share: 0.2 },
      { name: "Payment Machine Company", wallet: "demo_payment", share: 0.2 },
      { name: "Condominium", wallet: "demo_condo", share: 0.2 }
    ];
  }

  async setupTrustlines() {
    if (!this.mainKeypair) {
      console.log('🎭 Skipping trustline setup - no valid keypair');
      return;
    }

    try {
      const account = await this.horizonServer.loadAccount(this.mainKeypair.publicKey());
      
      // Check if trustlines already exist
      const hasUSDC = account.balances.some(balance => 
        balance.asset_code === 'USDC' && balance.asset_issuer === process.env.USDC_ISSUER
      );
      const hasEURC = account.balances.some(balance => 
        balance.asset_code === 'EURC' && balance.asset_issuer === process.env.EURC_ISSUER
      );

      const operations = [];
      
      if (!hasUSDC) {
        operations.push(Operation.changeTrust({
          asset: this.USDC_ASSET,
          limit: '10000000'
        }));
      }

      if (!hasEURC) {
        operations.push(Operation.changeTrust({
          asset: this.EURC_ASSET,
          limit: '10000000'
        }));
      }

      if (operations.length > 0) {
        const transaction = new TransactionBuilder(account, {
          fee: BASE_FEE,
          networkPassphrase: this.networkPassphrase
        });

        operations.forEach(op => transaction.addOperation(op));
        
        const builtTx = transaction.setTimeout(30).build();
        builtTx.sign(this.mainKeypair);

        const result = await this.horizonServer.submitTransaction(builtTx);
        console.log('✅ Trustlines setup completed:', result.hash);
      }
    } catch (error) {
      console.error('❌ Error setting up trustlines:', error.message);
    }
  }

  async swapXLMToAsset(amount, targetAsset = 'USDC') {
    if (!this.mainKeypair) {
      throw new Error('Main account not initialized');
    }

    try {
      const account = await this.horizonServer.loadAccount(this.mainKeypair.publicKey());
      
      // Get the correct asset
      let asset;
      if (targetAsset === 'USDC') {
        asset = this.USDC_ASSET;
      } else if (targetAsset === 'EURC') {
        asset = this.EURC_ASSET;
      } else {
        throw new Error(`Unsupported target asset: ${targetAsset}`);
      }
      
      // Calculate approximate target amount (simplified pricing)
      const targetAmount = (parseFloat(amount) * 0.1).toFixed(7); // Rough XLM to USD/EUR rate

      // First ensure we have trustline for the target asset
      const hasTrustline = account.balances.some(balance => 
        balance.asset_code === targetAsset && 
        balance.asset_issuer === (targetAsset === 'USDC' ? process.env.USDC_ISSUER : process.env.EURC_ISSUER)
      );

      if (!hasTrustline) {
        console.log(`⚠️ No trustline for ${targetAsset}, creating...`);
        
        // Create trustline first
        const trustTransaction = new TransactionBuilder(account, {
          fee: BASE_FEE,
          networkPassphrase: this.networkPassphrase
        })
          .addOperation(Operation.changeTrust({
            asset: asset,
            limit: '10000000'
          }))
          .setTimeout(30)
          .build();

        trustTransaction.sign(this.mainKeypair);
        await this.horizonServer.submitTransaction(trustTransaction);
        
        console.log(`✅ Trustline created for ${targetAsset}`);
        
        // Wait a moment for trustline to settle
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Reload account
        const updatedAccount = await this.horizonServer.loadAccount(this.mainKeypair.publicKey());
      }

      // Now perform the swap
      const swapTransaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      })
        .addOperation(Operation.pathPaymentStrictReceive({
          sendAsset: Asset.native(),
          sendMax: amount,
          destination: this.mainKeypair.publicKey(),
          destAsset: asset,
          destAmount: targetAmount
        }))
        .setTimeout(30)
        .build();

      swapTransaction.sign(this.mainKeypair);
      const result = await this.horizonServer.submitTransaction(swapTransaction);
      
      console.log(`✅ Swap completed: ${amount} XLM -> ${targetAmount} ${targetAsset}`);
      
      // Broadcast swap completion via WebSocket
      websocketService.broadcast({
        type: 'SWAP_COMPLETED',
        data: {
          fromAmount: amount,
          fromAsset: 'XLM',
          toAmount: targetAmount,
          toAsset: targetAsset,
          transactionHash: result.hash,
          timestamp: new Date().toISOString()
        }
      });

      return result;
    } catch (error) {
      console.error('❌ Swap failed:', error.message);
      
      // If swap fails, try a different approach
      if (error.message.includes('path_payment_strict_receive_no_destination')) {
        console.log('🔄 Trying alternative swap method...');
        return await this.swapViaManageOffer(amount, targetAsset);
      }
      
      throw error;
    }
  }

  /**
   * Alternative swap method using manage offer
   */
  async swapViaManageOffer(amount, targetAsset) {
    try {
      const account = await this.horizonServer.loadAccount(this.mainKeypair.publicKey());
      const asset = targetAsset === 'USDC' ? this.USDC_ASSET : this.EURC_ASSET;
      
      // Create a sell offer
      const transaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      })
        .addOperation(Operation.manageSellOffer({
          selling: Asset.native(),
          buying: asset,
          amount: amount,
          price: '0.1', // 1 XLM = 0.1 USD/EUR
          offerId: 0 // New offer
        }))
        .setTimeout(30)
        .build();

      transaction.sign(this.mainKeypair);
      const result = await this.horizonServer.submitTransaction(transaction);
      
      console.log(`✅ Alternative swap completed: ${amount} XLM -> ${targetAsset}`);
      
      return result;
    } catch (error) {
      console.error('❌ Alternative swap failed:', error.message);
      throw error;
    }
  }

  async distributePayments(amount, asset = 'USDC') {
    if (!this.mainKeypair || this.shareHolders.length === 0) {
      throw new Error('Service not properly configured');
    }

    // Check if we should use Soroban contract
    const useSorobanContract = process.env.USE_SOROBAN_CONTRACT === 'true';
    
    if (useSorobanContract && sorobanService.isConfigured()) {
      return await this.distributePaymentsViaContract(amount, asset);
    }

    try {
      // For now, distribute in XLM instead of USDC to avoid trustline issues
      // In a real scenario, you'd ensure all shareholders have USDC trustlines
      console.log('💰 Distributing in XLM to avoid trustline issues');
      
      const account = await this.horizonServer.loadAccount(this.mainKeypair.publicKey());
      const assetObj = Asset.native(); // Use XLM for now

      const transaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      });

      const distributions = [];
      
      // Convert USDC amount back to XLM for distribution (rough conversion)
      const xlmAmount = asset === 'USDC' ? (parseFloat(amount) * 10).toFixed(7) : amount;

      // Calculate and add payment operations for each shareholder
      for (const holder of this.shareHolders) {
        const shareAmount = (parseFloat(xlmAmount) * holder.share).toFixed(7);
        
        transaction.addOperation(Operation.payment({
          destination: holder.wallet,
          asset: assetObj,
          amount: shareAmount
        }));

        distributions.push({
          recipient: holder.name,
          wallet: holder.wallet,
          amount: shareAmount,
          percentage: holder.share * 100,
          asset: 'XLM'
        });
      }

      const builtTx = transaction.setTimeout(30).build();
      builtTx.sign(this.mainKeypair);

      const result = await this.horizonServer.submitTransaction(builtTx);
      
      console.log('✅ Payment distribution completed:', result.hash);

      // Broadcast distribution completion via WebSocket
      websocketService.broadcast({
        type: 'DISTRIBUTION_COMPLETED',
        data: {
          totalAmount: xlmAmount,
          asset: 'XLM',
          distributions: distributions,
          transactionHash: result.hash,
          timestamp: new Date().toISOString(),
          method: 'stellar'
        }
      });

      return { result, distributions };
    } catch (error) {
      console.error('❌ Distribution failed:', error.message);
      throw error;
    }
  }

  async distributePaymentsViaContract(amount, asset = 'USDC') {
    try {
      console.log('🔗 Using Soroban contract for distribution...');
      
      const transactionId = `dist_${Date.now()}`;
      const contractResult = await sorobanService.distributePaymentViaContract(amount, transactionId);
      
      console.log('✅ Contract distribution completed:', contractResult.result.hash);

      // Broadcast distribution completion via WebSocket
      websocketService.broadcast({
        type: 'DISTRIBUTION_COMPLETED',
        data: {
          totalAmount: amount,
          asset: asset,
          distributions: contractResult.distributions,
          transactionHash: contractResult.result.hash,
          timestamp: new Date().toISOString(),
          method: 'soroban'
        }
      });

      return contractResult;
    } catch (error) {
      console.error('❌ Contract distribution failed:', error.message);
      
      // Fallback to regular Stellar payments
      console.log('🔄 Falling back to regular Stellar payments...');
      return await this.distributePayments(amount, asset);
    }
  }

  async processIncomingPayment(transactionData) {
    try {
      console.log('📨 Processing incoming payment:', transactionData);

      // Extract payment amount from transaction
      const xlmAmount = this.extractXLMAmount(transactionData);
      
      if (xlmAmount && parseFloat(xlmAmount) > 0) {
        // Try Soroswap first, then fallback to Stellar DEX
        try {
          console.log('🌊 Using Soroswap for XLM -> USDC conversion...');
          const swapResult = await soroswapService.performSwap(xlmAmount, 'XLM', 'USDC', this.mainKeypair);
          
          // Wait a moment for the swap to settle
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          // Then distribute the USDC to shareholders
          const usdcAmount = swapResult.toAmount || this.calculateSwappedAmount(xlmAmount, 'USDC');
          await this.distributePayments(usdcAmount, 'USDC');
          
        } catch (error) {
          console.log('🔄 Soroswap failed, using Stellar DEX...');
          
          try {
            const swapResult = await this.swapXLMToAsset(xlmAmount, 'USDC');
            await new Promise(resolve => setTimeout(resolve, 2000));
            const usdcAmount = this.calculateSwappedAmount(xlmAmount, 'USDC');
            await this.distributePayments(usdcAmount, 'USDC');
          } catch (stellarError) {
            console.log('🎭 All swaps failed, distributing XLM directly...');
            await this.distributePayments(xlmAmount, 'XLM');
          }
        }
      }
    } catch (error) {
      console.error('❌ Error processing payment:', error.message);
      
      // Broadcast error via WebSocket
      websocketService.broadcast({
        type: 'PAYMENT_ERROR',
        data: {
          error: error.message,
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  extractXLMAmount(transactionData) {
    // Extract XLM amount from transaction data
    // This depends on the webhook payload format
    if (transactionData.operations) {
      const paymentOp = transactionData.operations.find(op => 
        op.type === 'payment' && op.asset_type === 'native'
      );
      return paymentOp ? paymentOp.amount : null;
    }
    return null;
  }

  calculateSwappedAmount(xlmAmount, targetAsset) {
    // Simplified calculation - in production, get actual swap result
    return (parseFloat(xlmAmount) * 0.1).toFixed(7);
  }

  async startTransactionMonitoring() {
    if (this.isMonitoring || !this.mainKeypair) return;
    
    this.isMonitoring = true;
    console.log('🔍 Starting transaction monitoring...');

    try {
      // Monitor payments to main account
      const paymentsCallBuilder = this.horizonServer
        .payments()
        .forAccount(this.mainKeypair.publicKey())
        .cursor('now');

      const stream = paymentsCallBuilder.stream({
        onmessage: (payment) => {
          console.log('💰 New payment received:', payment);
          
          // Broadcast real-time payment via WebSocket
          websocketService.broadcast({
            type: 'NEW_PAYMENT',
            data: {
              payment: payment,
              timestamp: new Date().toISOString()
            }
          });

          // Process the payment if it's XLM
          if (payment.asset_type === 'native') {
            this.processIncomingPayment(payment);
          }
        },
        onerror: (error) => {
          console.error('❌ Payment stream error:', error);
          this.isMonitoring = false;
        }
      });

      console.log('✅ Transaction monitoring started');
      return stream;
    } catch (error) {
      console.error('❌ Error starting monitoring:', error.message);
      this.isMonitoring = false;
    }
  }

  getShareHolders() {
    return this.shareHolders;
  }

  /**
   * Update shareholders configuration dynamically
   */
  updateShareHolders(newShareholders) {
    try {
      // Validate total shares
      const totalShare = newShareholders.reduce((sum, holder) => sum + holder.share, 0);
      if (Math.abs(totalShare - 1.0) > 0.001) {
        throw new Error(`Total shares must equal 1.0, got ${totalShare.toFixed(3)}`);
      }

      // Validate each shareholder
      for (const holder of newShareholders) {
        if (!holder.name || !holder.wallet || holder.share === undefined) {
          throw new Error('Each shareholder must have name, wallet, and share');
        }
        if (!holder.wallet.startsWith('G') || holder.wallet.length !== 56) {
          throw new Error(`Invalid Stellar address: ${holder.wallet}`);
        }
      }

      this.shareHolders = newShareholders;
      console.log(`✅ Updated shareholders: ${newShareholders.length} configured`);

      // Broadcast update via WebSocket
      websocketService.broadcast({
        type: 'SHAREHOLDERS_INFO',
        data: {
          shareholders: this.shareHolders,
          timestamp: new Date().toISOString()
        }
      });

      return true;
    } catch (error) {
      console.error('❌ Error updating shareholders:', error.message);
      throw error;
    }
  }

  /**
   * Add a single shareholder
   */
  addShareholder(name, wallet, share) {
    const newShareholder = { name, wallet, share };
    const updatedShareholders = [...this.shareHolders, newShareholder];
    return this.updateShareHolders(updatedShareholders);
  }

  /**
   * Remove a shareholder by wallet address
   */
  removeShareholder(wallet) {
    const updatedShareholders = this.shareHolders.filter(holder => holder.wallet !== wallet);
    return this.updateShareHolders(updatedShareholders);
  }

  /**
   * Update a specific shareholder's share percentage
   */
  updateShareholderShare(wallet, newShare) {
    const updatedShareholders = this.shareHolders.map(holder => 
      holder.wallet === wallet ? { ...holder, share: newShare } : holder
    );
    return this.updateShareHolders(updatedShareholders);
  }

  /**
   * Validate a Stellar address by checking if account exists
   */
  async validateStellarAddress(address) {
    try {
      if (!address || !address.startsWith('G') || address.length !== 56) {
        return { valid: false, exists: false, error: 'Invalid address format' };
      }

      const account = await this.horizonServer.loadAccount(address);
      return {
        valid: true,
        exists: true,
        balances: account.balances,
        sequence: account.sequence
      };
    } catch (error) {
      if (error.response && error.response.status === 404) {
        return { valid: true, exists: false, error: 'Account not found' };
      }
      return { valid: false, exists: false, error: error.message };
    }
  }

  /**
   * Generate and fund a new Stellar account
   */
  async generateAndFundAccount(name) {
    try {
      const keypair = Keypair.random();
      const publicKey = keypair.publicKey();
      const secretKey = keypair.secret();

      console.log(`🔑 Generated new account for ${name}: ${publicKey}`);

      // Fund the account using friendbot
      try {
        const response = await axios.get(`https://friendbot.stellar.org?addr=${publicKey}`);
        console.log(`✅ Account funded successfully for ${name}`);
      } catch (error) {
        console.warn(`⚠️ Funding may have failed for ${name}:`, error.message);
      }

      return {
        name,
        publicKey,
        secretKey,
        funded: true
      };
    } catch (error) {
      console.error(`❌ Error generating account for ${name}:`, error.message);
      throw error;
    }
  }

  /**
   * Setup trustlines for a shareholder account (for receiving USDC/EURC)
   */
  async setupShareholderTrustlines(secretKey, assets = ['USDC', 'EURC']) {
    try {
      const keypair = Keypair.fromSecret(secretKey);
      const account = await this.horizonServer.loadAccount(keypair.publicKey());

      const operations = [];

      for (const assetCode of assets) {
        const asset = assetCode === 'USDC' ? this.USDC_ASSET : this.EURC_ASSET;
        
        // Check if trustline already exists
        const hasTrustline = account.balances.some(balance => 
          balance.asset_code === assetCode && 
          balance.asset_issuer === (assetCode === 'USDC' ? process.env.USDC_ISSUER : process.env.EURC_ISSUER)
        );

        if (!hasTrustline) {
          operations.push(Operation.changeTrust({
            asset: asset,
            limit: '10000000'
          }));
        }
      }

      if (operations.length > 0) {
        const transaction = new TransactionBuilder(account, {
          fee: BASE_FEE,
          networkPassphrase: this.networkPassphrase
        });

        operations.forEach(op => transaction.addOperation(op));
        
        const builtTx = transaction.setTimeout(30).build();
        builtTx.sign(keypair);

        const result = await this.horizonServer.submitTransaction(builtTx);
        console.log(`✅ Trustlines setup completed for ${keypair.publicKey()}:`, result.hash);
        return result;
      }

      console.log(`✅ Trustlines already exist for ${keypair.publicKey()}`);
      return null;
    } catch (error) {
      console.error('❌ Error setting up shareholder trustlines:', error.message);
      throw error;
    }
  }

  /**
   * Get detailed shareholder information including balances
   */
  async getDetailedShareholderInfo() {
    const detailedInfo = [];

    for (const holder of this.shareHolders) {
      try {
        if (holder.wallet.startsWith('G') && !holder.wallet.includes('demo')) {
          const account = await this.horizonServer.loadAccount(holder.wallet);
          detailedInfo.push({
            ...holder,
            balances: account.balances,
            exists: true,
            lastActivity: account.last_modified_time
          });
        } else {
          detailedInfo.push({
            ...holder,
            balances: [],
            exists: false,
            demo: true
          });
        }
      } catch (error) {
        detailedInfo.push({
          ...holder,
          balances: [],
          exists: false,
          error: error.message
        });
      }
    }

    return detailedInfo;
  }

  /**
   * Set preferred asset for distributions
   */
  setPreferredAsset(asset) {
    this.preferredAsset = asset;
    console.log(`✅ Preferred asset set to: ${asset}`);
  }

  /**
   * Get current preferred asset
   */
  getPreferredAsset() {
    return this.preferredAsset || process.env.PREFERRED_ASSET || 'USDC';
  }

  async getAccountBalances() {
    if (!this.mainKeypair) return null;

    try {
      const account = await this.horizonServer.loadAccount(this.mainKeypair.publicKey());
      return account.balances;
    } catch (error) {
      console.error('❌ Error getting balances:', error.message);
      return null;
    }
  }

  /**
   * Get main account public key
   */
  getMainAccountPublicKey() {
    return this.mainKeypair ? this.mainKeypair.publicKey() : null;
  }

  /**
   * Check if service is properly configured
   */
  isConfigured() {
    return !!(this.mainKeypair && this.shareHolders.length > 0);
  }

  /**
   * Get service status
   */
  getStatus() {
    return {
      mainAccount: this.mainKeypair ? this.mainKeypair.publicKey() : null,
      shareholdersCount: this.shareHolders.length,
      isMonitoring: this.isMonitoring,
      preferredAsset: this.getPreferredAsset(),
      configured: this.isConfigured()
    };
  }
}

module.exports = new StellarService();
