const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const shareholderController = require('../controllers/shareholderController');

// Get shareholders information
router.get('/', paymentController.getShareholders.bind(paymentController));

// Update shareholders configuration
router.put('/', shareholderController.updateShareholders.bind(shareholderController));

// Validate Stellar address
router.post('/validate', shareholderController.validateAddress.bind(shareholderController));

// Generate new Stellar account
router.post('/generate', shareholderController.generateAccount.bind(shareholderController));

// Get detailed shareholder information
router.get('/detailed', async (req, res) => {
  try {
    const stellarService = require('../services/stellarService');
    const detailedInfo = await stellarService.getDetailedShareholderInfo();
    
    res.json({
      success: true,
      data: {
        shareholders: detailedInfo,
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
