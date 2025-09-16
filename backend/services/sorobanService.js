const { rpc, Contract, Keypair, TransactionBuilder, Networks, BASE_FEE } = require('@stellar/stellar-sdk');

class SorobanService {
  constructor() {
    this.rpcUrl = process.env.SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org';
    this.server = new rpc.Server(this.rpcUrl);
    this.networkPassphrase = Networks.TESTNET;
    this.contractId = process.env.SPLITGO_CONTRACT_ID;
    this.adminKeypair = null;
    
    if (process.env.MAIN_ACCOUNT_SECRET && process.env.MAIN_ACCOUNT_SECRET !== 'YOUR_SECRET_KEY_HERE') {
      try {
        this.adminKeypair = Keypair.fromSecret(process.env.MAIN_ACCOUNT_SECRET);
      } catch (error) {
        console.warn('⚠️  Invalid MAIN_ACCOUNT_SECRET provided. Soroban features disabled.');
        this.adminKeypair = null;
      }
    }
  }

  /**
   * Initialize the SplitGo contract with shareholders
   */
  async initializeContract(tokenAddress, shareholders) {
    if (!this.adminKeypair || !this.contractId) {
      throw new Error('Contract ID or admin keypair not configured');
    }

    try {
      const contract = new Contract(this.contractId);
      const account = await this.server.getAccount(this.adminKeypair.publicKey());

      // Convert shareholders to contract format
      const contractShareholders = shareholders.map(holder => ({
        address: holder.wallet,
        name: holder.name,
        share_percentage: Math.round(holder.share * 10000) // Convert to basis points
      }));

      const transaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      })
        .addOperation(
          contract.call(
            'initialize',
            this.adminKeypair.publicKey(),
            tokenAddress,
            contractShareholders
          )
        )
        .setTimeout(30)
        .build();

      const preparedTx = await this.server.prepareTransaction(transaction);
      preparedTx.sign(this.adminKeypair);

      const result = await this.server.sendTransaction(preparedTx);
      
      if (result.status === 'PENDING') {
        // Wait for transaction confirmation
        const confirmedResult = await this.waitForTransaction(result.hash);
        console.log('✅ Contract initialized successfully:', confirmedResult.hash);
        return confirmedResult;
      }

      throw new Error(`Transaction failed: ${result.status}`);
    } catch (error) {
      console.error('❌ Contract initialization failed:', error.message);
      throw error;
    }
  }

  /**
   * Distribute payment using the Soroban contract
   */
  async distributePaymentViaContract(amount, transactionId) {
    if (!this.adminKeypair || !this.contractId) {
      throw new Error('Contract ID or admin keypair not configured');
    }

    try {
      const contract = new Contract(this.contractId);
      const account = await this.server.getAccount(this.adminKeypair.publicKey());

      // Convert amount to contract format (assuming 7 decimal places)
      const contractAmount = Math.round(parseFloat(amount) * 10000000);

      const transaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      })
        .addOperation(
          contract.call(
            'distribute_payment',
            this.adminKeypair.publicKey(),
            contractAmount,
            transactionId
          )
        )
        .setTimeout(30)
        .build();

      const preparedTx = await this.server.prepareTransaction(transaction);
      preparedTx.sign(this.adminKeypair);

      const result = await this.server.sendTransaction(preparedTx);
      
      if (result.status === 'PENDING') {
        const confirmedResult = await this.waitForTransaction(result.hash);
        console.log('✅ Contract distribution completed:', confirmedResult.hash);
        
        // Parse the result to get distribution details
        const distributionData = this.parseDistributionResult(confirmedResult);
        return {
          result: confirmedResult,
          distributions: distributionData
        };
      }

      throw new Error(`Transaction failed: ${result.status}`);
    } catch (error) {
      console.error('❌ Contract distribution failed:', error.message);
      throw error;
    }
  }

  /**
   * Get shareholders from the contract
   */
  async getShareholders() {
    if (!this.contractId) {
      throw new Error('Contract ID not configured');
    }

    try {
      const contract = new Contract(this.contractId);
      const account = await this.server.getAccount(this.adminKeypair.publicKey());

      const transaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      })
        .addOperation(contract.call('get_shareholders'))
        .setTimeout(30)
        .build();

      const preparedTx = await this.server.prepareTransaction(transaction);
      const result = await this.server.simulateTransaction(preparedTx);

      if (result.results && result.results[0]) {
        const shareholders = this.parseShareholdersResult(result.results[0]);
        return shareholders;
      }

      return [];
    } catch (error) {
      console.error('❌ Failed to get shareholders from contract:', error.message);
      throw error;
    }
  }

  /**
   * Add a new shareholder to the contract
   */
  async addShareholder(address, name, sharePercentage) {
    if (!this.adminKeypair || !this.contractId) {
      throw new Error('Contract ID or admin keypair not configured');
    }

    try {
      const contract = new Contract(this.contractId);
      const account = await this.server.getAccount(this.adminKeypair.publicKey());

      const newShareholder = {
        address: address,
        name: name,
        share_percentage: Math.round(sharePercentage * 10000)
      };

      const transaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      })
        .addOperation(
          contract.call(
            'add_shareholder',
            this.adminKeypair.publicKey(),
            newShareholder
          )
        )
        .setTimeout(30)
        .build();

      const preparedTx = await this.server.prepareTransaction(transaction);
      preparedTx.sign(this.adminKeypair);

      const result = await this.server.sendTransaction(preparedTx);
      
      if (result.status === 'PENDING') {
        const confirmedResult = await this.waitForTransaction(result.hash);
        console.log('✅ Shareholder added successfully:', confirmedResult.hash);
        return confirmedResult;
      }

      throw new Error(`Transaction failed: ${result.status}`);
    } catch (error) {
      console.error('❌ Failed to add shareholder:', error.message);
      throw error;
    }
  }

  /**
   * Pause or unpause the contract
   */
  async setPaused(paused) {
    if (!this.adminKeypair || !this.contractId) {
      throw new Error('Contract ID or admin keypair not configured');
    }

    try {
      const contract = new Contract(this.contractId);
      const account = await this.server.getAccount(this.adminKeypair.publicKey());

      const transaction = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase
      })
        .addOperation(
          contract.call(
            'set_paused',
            this.adminKeypair.publicKey(),
            paused
          )
        )
        .setTimeout(30)
        .build();

      const preparedTx = await this.server.prepareTransaction(transaction);
      preparedTx.sign(this.adminKeypair);

      const result = await this.server.sendTransaction(preparedTx);
      
      if (result.status === 'PENDING') {
        const confirmedResult = await this.waitForTransaction(result.hash);
        console.log(`✅ Contract ${paused ? 'paused' : 'unpaused'} successfully:`, confirmedResult.hash);
        return confirmedResult;
      }

      throw new Error(`Transaction failed: ${result.status}`);
    } catch (error) {
      console.error(`❌ Failed to ${paused ? 'pause' : 'unpause'} contract:`, error.message);
      throw error;
    }
  }

  /**
   * Get contract status information
   */
  async getContractStatus() {
    if (!this.contractId) {
      throw new Error('Contract ID not configured');
    }

    try {
      const contract = new Contract(this.contractId);
      const account = await this.server.getAccount(this.adminKeypair.publicKey());

      // Get multiple contract states in parallel
      const [adminTx, pausedTx, distributionCountTx] = await Promise.all([
        this.simulateContractCall(contract, account, 'get_admin'),
        this.simulateContractCall(contract, account, 'is_paused'),
        this.simulateContractCall(contract, account, 'get_distribution_count')
      ]);

      return {
        contractId: this.contractId,
        admin: this.parseResult(adminTx),
        paused: this.parseResult(pausedTx),
        distributionCount: this.parseResult(distributionCountTx)
      };
    } catch (error) {
      console.error('❌ Failed to get contract status:', error.message);
      throw error;
    }
  }

  /**
   * Get distribution history from contract
   */
  async getDistribution(index) {
    if (!this.contractId) {
      throw new Error('Contract ID not configured');
    }

    try {
      const contract = new Contract(this.contractId);
      const account = await this.server.getAccount(this.adminKeypair.publicKey());

      const result = await this.simulateContractCall(contract, account, 'get_distribution', index);
      return this.parseDistributionData(result);
    } catch (error) {
      console.error('❌ Failed to get distribution:', error.message);
      throw error;
    }
  }

  // Helper methods

  async simulateContractCall(contract, account, method, ...args) {
    const transaction = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: this.networkPassphrase
    })
      .addOperation(contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const preparedTx = await this.server.prepareTransaction(transaction);
    return await this.server.simulateTransaction(preparedTx);
  }

  async waitForTransaction(hash) {
    let attempts = 0;
    const maxAttempts = 30;

    while (attempts < maxAttempts) {
      try {
        const result = await this.server.getTransaction(hash);
        if (result.status === 'SUCCESS') {
          return result;
        } else if (result.status === 'FAILED') {
          throw new Error(`Transaction failed: ${result.resultXdr}`);
        }
      } catch (error) {
        if (error.status !== 404) {
          throw error;
        }
      }

      await new Promise(resolve => setTimeout(resolve, 2000));
      attempts++;
    }

    throw new Error('Transaction confirmation timeout');
  }

  parseDistributionResult(result) {
    // Parse the contract result to extract distribution information
    // This is a simplified implementation - actual parsing depends on contract response format
    try {
      if (result.resultXdr) {
        // Parse XDR result to get distribution data
        // Implementation depends on the actual contract response structure
        return [];
      }
      return [];
    } catch (error) {
      console.error('❌ Failed to parse distribution result:', error.message);
      return [];
    }
  }

  parseShareholdersResult(result) {
    // Parse shareholders from contract result
    try {
      // Implementation depends on the actual contract response structure
      return [];
    } catch (error) {
      console.error('❌ Failed to parse shareholders result:', error.message);
      return [];
    }
  }

  parseResult(result) {
    // Generic result parser
    try {
      if (result.results && result.results[0]) {
        // Parse based on result type
        return result.results[0].xdr;
      }
      return null;
    } catch (error) {
      console.error('❌ Failed to parse result:', error.message);
      return null;
    }
  }

  parseDistributionData(result) {
    // Parse distribution data from contract
    try {
      return this.parseResult(result);
    } catch (error) {
      console.error('❌ Failed to parse distribution data:', error.message);
      return null;
    }
  }

  // Configuration methods
  setContractId(contractId) {
    this.contractId = contractId;
  }

  getContractId() {
    return this.contractId;
  }

  isConfigured() {
    return !!(this.contractId && this.adminKeypair);
  }
}

module.exports = new SorobanService();
