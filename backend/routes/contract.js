const express = require('express');
const router = express.Router();
const sorobanService = require('../services/sorobanService');

// Get contract status
router.get('/status', async (req, res) => {
  try {
    const status = await sorobanService.getContractStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get shareholders from contract
router.get('/shareholders', async (req, res) => {
  try {
    const shareholders = await sorobanService.getShareholders();
    res.json({
      success: true,
      data: {
        shareholders: shareholders,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Add new shareholder to contract
router.post('/shareholders', async (req, res) => {
  try {
    const { address, name, sharePercentage } = req.body;

    if (!address || !name || sharePercentage === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: address, name, sharePercentage'
      });
    }

    if (sharePercentage < 0 || sharePercentage > 1) {
      return res.status(400).json({
        success: false,
        error: 'Share percentage must be between 0 and 1'
      });
    }

    const result = await sorobanService.addShareholder(address, name, sharePercentage);
    
    res.json({
      success: true,
      message: 'Shareholder added successfully',
      data: {
        transactionHash: result.hash,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Distribute payment via contract
router.post('/distribute', async (req, res) => {
  try {
    const { amount, transactionId } = req.body;

    if (!amount || !transactionId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: amount, transactionId'
      });
    }

    if (parseFloat(amount) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Amount must be greater than 0'
      });
    }

    const result = await sorobanService.distributePaymentViaContract(amount, transactionId);
    
    res.json({
      success: true,
      message: 'Payment distributed successfully via contract',
      data: {
        transactionHash: result.result.hash,
        distributions: result.distributions,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Pause/unpause contract
router.post('/pause', async (req, res) => {
  try {
    const { paused } = req.body;

    if (typeof paused !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'Paused field must be a boolean'
      });
    }

    const result = await sorobanService.setPaused(paused);
    
    res.json({
      success: true,
      message: `Contract ${paused ? 'paused' : 'unpaused'} successfully`,
      data: {
        transactionHash: result.hash,
        paused: paused,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get distribution by index
router.get('/distributions/:index', async (req, res) => {
  try {
    const index = parseInt(req.params.index);

    if (isNaN(index) || index < 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid distribution index'
      });
    }

    const distribution = await sorobanService.getDistribution(index);
    
    if (!distribution) {
      return res.status(404).json({
        success: false,
        error: 'Distribution not found'
      });
    }

    res.json({
      success: true,
      data: {
        distribution: distribution,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Initialize contract (admin only)
router.post('/initialize', async (req, res) => {
  try {
    const { tokenAddress, shareholders } = req.body;

    if (!tokenAddress || !shareholders || !Array.isArray(shareholders)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: tokenAddress, shareholders (array)'
      });
    }

    // Validate shareholders
    let totalShare = 0;
    for (const holder of shareholders) {
      if (!holder.wallet || !holder.name || holder.share === undefined) {
        return res.status(400).json({
          success: false,
          error: 'Each shareholder must have wallet, name, and share fields'
        });
      }
      totalShare += holder.share;
    }

    if (Math.abs(totalShare - 1.0) > 0.001) {
      return res.status(400).json({
        success: false,
        error: 'Total shares must equal 1.0 (100%)'
      });
    }

    const result = await sorobanService.initializeContract(tokenAddress, shareholders);
    
    res.json({
      success: true,
      message: 'Contract initialized successfully',
      data: {
        transactionHash: result.hash,
        tokenAddress: tokenAddress,
        shareholderCount: shareholders.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get contract configuration
router.get('/config', async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        contractId: sorobanService.getContractId(),
        isConfigured: sorobanService.isConfigured(),
        rpcUrl: process.env.SOROBAN_RPC_URL,
        useSorobanContract: process.env.USE_SOROBAN_CONTRACT === 'true',
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
