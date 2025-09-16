const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

// Get current account balances
router.get('/balances', paymentController.getBalances.bind(paymentController));

// Manual payment processing for testing
router.post('/process', paymentController.processManualPayment.bind(paymentController));

// Perform manual asset swap
router.post('/swap', paymentController.performSwap.bind(paymentController));

// Get payment history (placeholder for future implementation)
router.get('/history', (req, res) => {
  res.json({
    success: true,
    message: 'Payment history endpoint - to be implemented',
    data: []
  });
});

module.exports = router;
