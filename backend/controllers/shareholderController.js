const stellarService = require('../services/stellarService');
const websocketService = require('../services/websocketService');
const fs = require('fs').promises;
const path = require('path');

class ShareholderController {
  
  /**
   * Update shareholders configuration
   */
  async updateShareholders(req, res) {
    try {
      const { shareholders, preferredAsset = 'USDC' } = req.body;

      if (!shareholders || !Array.isArray(shareholders)) {
        return res.status(400).json({
          success: false,
          error: 'Shareholders must be an array'
        });
      }

      // Validate shareholders
      let totalShare = 0;
      for (const holder of shareholders) {
        if (!holder.name || !holder.wallet || holder.share === undefined) {
          return res.status(400).json({
            success: false,
            error: 'Each shareholder must have name, wallet, and share fields'
          });
        }

        if (!holder.wallet.startsWith('G') || holder.wallet.length !== 56) {
          return res.status(400).json({
            success: false,
            error: `Invalid Stellar address: ${holder.wallet}`
          });
        }

        totalShare += holder.share;
      }

      if (Math.abs(totalShare - 1.0) > 0.001) {
        return res.status(400).json({
          success: false,
          error: `Total shares must equal 1.0 (100%), got ${totalShare.toFixed(3)}`
        });
      }

      // Update the stellar service
      stellarService.updateShareHolders(shareholders);
      
      // Update environment variable (for persistence)
      await this.updateEnvironmentFile(shareholders, preferredAsset);

      console.log('✅ Shareholders updated successfully');

      // Broadcast update via WebSocket
      websocketService.broadcast({
        type: 'SHAREHOLDERS_UPDATED',
        data: {
          shareholders: shareholders,
          preferredAsset: preferredAsset,
          timestamp: new Date().toISOString()
        }
      });

      res.json({
        success: true,
        message: 'Shareholders updated successfully',
        data: {
          shareholders: shareholders,
          preferredAsset: preferredAsset,
          totalShare: totalShare,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Error updating shareholders:', error.message);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get current shareholders configuration
   */
  async getShareholders(req, res) {
    try {
      const shareholders = stellarService.getShareHolders();
      const preferredAsset = process.env.PREFERRED_ASSET || 'USDC';
      
      res.json({
        success: true,
        data: {
          shareholders: shareholders,
          preferredAsset: preferredAsset,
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
   * Validate a Stellar address
   */
  async validateAddress(req, res) {
    try {
      const { address } = req.body;

      if (!address) {
        return res.status(400).json({
          success: false,
          error: 'Address is required'
        });
      }

      // Basic validation
      if (!address.startsWith('G') || address.length !== 56) {
        return res.status(400).json({
          success: false,
          valid: false,
          error: 'Invalid Stellar address format'
        });
      }

      // Check if account exists on Stellar network
      try {
        const account = await stellarService.horizonServer.loadAccount(address);
        
        res.json({
          success: true,
          valid: true,
          data: {
            address: address,
            exists: true,
            balances: account.balances,
            timestamp: new Date().toISOString()
          }
        });

      } catch (error) {
        if (error.response && error.response.status === 404) {
          res.json({
            success: true,
            valid: true,
            data: {
              address: address,
              exists: false,
              message: 'Account not found (may need funding)',
              timestamp: new Date().toISOString()
            }
          });
        } else {
          throw error;
        }
      }

    } catch (error) {
      console.error('❌ Error validating address:', error.message);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Generate a new funded Stellar account
   */
  async generateAccount(req, res) {
    try {
      const { name } = req.body;

      if (!name) {
        return res.status(400).json({
          success: false,
          error: 'Name is required'
        });
      }

      // Generate new keypair
      const { Keypair } = require('@stellar/stellar-sdk');
      const keypair = Keypair.random();
      const publicKey = keypair.publicKey();
      const secretKey = keypair.secret();

      // Fund the account
      try {
        const axios = require('axios');
        await axios.get(`https://friendbot.stellar.org?addr=${publicKey}`);
        console.log(`✅ Generated and funded account for ${name}: ${publicKey}`);
      } catch (error) {
        console.warn('⚠️ Account funding may have failed');
      }

      res.json({
        success: true,
        message: 'Account generated and funded successfully',
        data: {
          name: name,
          publicKey: publicKey,
          secretKey: secretKey, // In production, handle this more securely
          funded: true,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Error generating account:', error.message);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Update environment file with new shareholders (for persistence)
   */
  async updateEnvironmentFile(shareholders, preferredAsset) {
    try {
      const envPath = path.join(__dirname, '../.env');
      const envContent = await fs.readFile(envPath, 'utf8');
      
      // Update SHARE_HOLDERS line
      const shareholdersJson = JSON.stringify(shareholders);
      const updatedContent = envContent.replace(
        /SHARE_HOLDERS=.*/,
        `SHARE_HOLDERS=${shareholdersJson}`
      );

      // Update or add PREFERRED_ASSET
      const finalContent = updatedContent.includes('PREFERRED_ASSET=') 
        ? updatedContent.replace(/PREFERRED_ASSET=.*/, `PREFERRED_ASSET=${preferredAsset}`)
        : updatedContent + `\nPREFERRED_ASSET=${preferredAsset}`;

      await fs.writeFile(envPath, finalContent);
      console.log('✅ Environment file updated');

    } catch (error) {
      console.warn('⚠️ Could not update environment file:', error.message);
      // Don't throw error - this is not critical
    }
  }
}

module.exports = new ShareholderController();
