const stellarService = require('../services/stellarService');
const websocketService = require('../services/websocketService');
const swapService = require('../services/swapService');
const soroswapService = require('../services/soroswapService');
const crypto = require('crypto');

class PaymentController {
  
  /**
   * Handle incoming payment webhook
   * This endpoint receives notifications when payments are made to the main account
   */
  async handlePaymentWebhook(req, res) {
    try {
      console.log('📨 Webhook received:', req.body);

      // Verify webhook authenticity (optional but recommended)
      if (!PaymentController.verifyWebhookSignature(req)) {
        console.log('❌ Invalid webhook signature');
        return res.status(401).json({ error: 'Invalid signature' });
      }

      const transactionData = req.body;

      // Validate required fields
      if (!transactionData || !transactionData.id) {
        return res.status(400).json({ error: 'Invalid transaction data' });
      }

      // Broadcast webhook received event
      websocketService.broadcast({
        type: 'WEBHOOK_RECEIVED',
        data: {
          transactionId: transactionData.id,
          timestamp: new Date().toISOString()
        }
      });

      // Process the payment asynchronously
      PaymentController.processPaymentAsync(transactionData);

      // Respond quickly to webhook
      res.status(200).json({
        success: true,
        message: 'Webhook received and processing started',
        transactionId: transactionData.id
      });

    } catch (error) {
      console.error('❌ Webhook processing error:', error.message);
      
      websocketService.broadcast({
        type: 'WEBHOOK_ERROR',
        data: {
          error: error.message,
          timestamp: new Date().toISOString()
        }
      });

      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  /**
   * Process payment asynchronously to avoid blocking webhook response
   */
  static async processPaymentAsync(transactionData) {
    try {
      console.log('⚙️ Starting async payment processing...');

      // Process the incoming payment through Stellar service
      await stellarService.processIncomingPayment(transactionData);

      console.log('✅ Payment processing completed');

    } catch (error) {
      console.error('❌ Async payment processing failed:', error.message);
      
      websocketService.broadcast({
        type: 'PAYMENT_PROCESSING_ERROR',
        data: {
          error: error.message,
          transactionData: transactionData,
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  /**
   * Verify webhook signature for security
   */
  static verifyWebhookSignature(req) {
    const webhookSecret = process.env.WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.log('⚠️ No webhook secret configured, skipping verification');
      return true; // Skip verification if no secret is set
    }

    const signature = req.headers['x-signature'] || req.headers['signature'];
    if (!signature) {
      console.log('❌ No signature header found');
      return false;
    }

    try {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex');

      const providedSignature = signature.replace('sha256=', '');
      
      return crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(providedSignature)
      );
    } catch (error) {
      console.error('❌ Signature verification error:', error.message);
      return false;
    }
  }

  /**
   * Manual payment processing endpoint for testing
   */
  async processManualPayment(req, res) {
    try {
      const { amount, asset = 'XLM' } = req.body;

      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ error: 'Invalid amount' });
      }

      console.log(`🔧 Manual payment processing: ${amount} ${asset}`);

      // Create mock transaction data for manual processing
      const mockTransactionData = {
        id: `manual_${Date.now()}`,
        operations: [{
          type: 'payment',
          asset_type: asset === 'XLM' ? 'native' : 'credit_alphanum4',
          amount: amount.toString(),
          from: 'manual_trigger',
          to: process.env.MAIN_ACCOUNT_PUBLIC
        }],
        timestamp: new Date().toISOString()
      };

      // Process the payment
      await stellarService.processIncomingPayment(mockTransactionData);

      res.json({
        success: true,
        message: 'Manual payment processed successfully',
        data: mockTransactionData
      });

    } catch (error) {
      console.error('❌ Manual payment processing error:', error.message);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get current account balances
   */
  async getBalances(req, res) {
    try {
      const balances = await stellarService.getAccountBalances();
      
      res.json({
        success: true,
        data: {
          balances: balances,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Error getting balances:', error.message);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get shareholders information
   */
  async getShareholders(req, res) {
    try {
      const shareholders = stellarService.getShareHolders();
      
      res.json({
        success: true,
        data: {
          shareholders: shareholders,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Error getting shareholders:', error.message);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Manual asset swap endpoint for testing (Improved)
   */
  async performSwap(req, res) {
    try {
      const { amount, fromAsset = 'XLM', toAsset = 'USDC' } = req.body;

      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ error: 'Invalid amount' });
      }

      console.log(`🔄 Manual swap: ${amount} ${fromAsset} -> ${toAsset}`);

      let result;
      
      // Try Soroswap first, then fallback to other methods
      try {
        console.log('🌊 Attempting Soroswap...');
        result = await soroswapService.performSwap(amount, fromAsset, toAsset, stellarService.mainKeypair);
      } catch (soroswapError) {
        console.log('🔄 Soroswap failed, trying Stellar DEX...');
        
        if (fromAsset === 'XLM' && (toAsset === 'USDC' || toAsset === 'EURC')) {
          try {
            result = await stellarService.swapXLMToAsset(amount, toAsset);
          } catch (stellarError) {
            console.log('🎭 Stellar DEX failed, using simulation...');
            result = await swapService.simulateSwap(amount, fromAsset, toAsset, stellarService.mainKeypair);
          }
        } else {
          // For other pairs, use simulation
          result = await swapService.simulateSwap(amount, fromAsset, toAsset, stellarService.mainKeypair);
        }
      }

      // Broadcast swap completion
      websocketService.broadcast({
        type: 'SWAP_COMPLETED',
        data: {
          fromAmount: amount,
          fromAsset: fromAsset,
          toAmount: result.toAmount || result.targetAmount,
          toAsset: toAsset,
          transactionHash: result.hash,
          simulated: result.simulated || false,
          timestamp: new Date().toISOString()
        }
      });

      res.json({
        success: true,
        message: result.simulated ? 'Swap simulated successfully' : 'Swap completed successfully',
        data: {
          transactionHash: result.hash,
          fromAmount: amount,
          fromAsset: fromAsset,
          toAmount: result.toAmount || result.targetAmount,
          toAsset: toAsset,
          simulated: result.simulated || false,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Swap error:', error.message);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = new PaymentController();
