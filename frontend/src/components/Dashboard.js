import React, { useState } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  DialogActions,
  Select,
  MenuItem,
  FormControl,
  InputLabel
} from '@mui/material';
import {
  AccountBalance,
  SwapHoriz,
  People,
  Timeline,
  Refresh,
  Add,
  TrendingUp,
  Settings
} from '@mui/icons-material';
import { usePaymentData } from '../hooks/usePaymentData';
import BalanceCard from './BalanceCard';
import ShareholdersList from './ShareholdersList';
import TransactionHistory from './TransactionHistory';
import ConnectionStatus from './ConnectionStatus';
import PaymentChart from './PaymentChart';
import ShareholderManager from './ShareholderManager';

const Dashboard = () => {
  const {
    balances,
    shareholders,
    transactions,
    loading,
    error,
    isConnected,
    processPayment,
    performSwap,
    refreshData,
    getTotalValue,
    getShareholderDistribution,
    clearError
  } = usePaymentData();

  const [manualPaymentOpen, setManualPaymentOpen] = useState(false);
  const [swapDialogOpen, setSwapDialogOpen] = useState(false);
  const [shareholderManagerOpen, setShareholderManagerOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [swapAmount, setSwapAmount] = useState('');
  const [swapFromAsset, setSwapFromAsset] = useState('XLM');
  const [swapToAsset, setSwapToAsset] = useState('USDC');
  const [operationLoading, setOperationLoading] = useState(false);

  const handleManualPayment = async () => {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) return;
    
    setOperationLoading(true);
    try {
      await processPayment(paymentAmount, 'XLM');
      setManualPaymentOpen(false);
      setPaymentAmount('');
    } catch (err) {
      console.error('Payment failed:', err);
    } finally {
      setOperationLoading(false);
    }
  };

  const handleSwap = async () => {
    if (!swapAmount || parseFloat(swapAmount) <= 0) return;
    
    setOperationLoading(true);
    try {
      await performSwap(swapAmount, swapFromAsset, swapToAsset);
      setSwapDialogOpen(false);
      setSwapAmount('');
    } catch (err) {
      console.error('Swap failed:', err);
    } finally {
      setOperationLoading(false);
    }
  };

  const handleUpdateShareholders = async (newShareholders, preferredAsset) => {
    try {
      const response = await fetch('/api/shares', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          shareholders: newShareholders,
          preferredAsset: preferredAsset
        })
      });

      const result = await response.json();
      
      if (result.success) {
        // Refresh data to show updated shareholders
        refreshData();
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('Failed to update shareholders:', error);
      throw error;
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Loading SplitGo Dashboard...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0F0F0F 0%, #1A1A1A 50%, #0F0F0F 100%)',
      backgroundAttachment: 'fixed'
    }}>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
          <Box>
            <Typography 
              variant="h2" 
              component="h1" 
              sx={{
                fontWeight: 800,
                background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                mb: 1
              }}
            >
              Dashboard
            </Typography>
            <Typography variant="h6" color="textSecondary">
              Real-time Web3 payment splitting
            </Typography>
          </Box>
          <Box display="flex" gap={2} alignItems="center">
            <ConnectionStatus isConnected={isConnected} />
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={refreshData}
              disabled={loading}
              sx={{
                borderColor: 'rgba(253, 218, 36, 0.5)',
                color: '#FDDA24',
                '&:hover': {
                  borderColor: '#FDDA24',
                  background: 'rgba(253, 218, 36, 0.1)'
                }
              }}
            >
              Refresh
            </Button>
          </Box>
        </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" onClose={clearError} sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Main Stats */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{
            background: 'linear-gradient(135deg, rgba(253, 218, 36, 0.1) 0%, rgba(255, 229, 92, 0.05) 100%)',
            border: '1px solid rgba(253, 218, 36, 0.3)',
            '&:hover': {
              border: '1px solid rgba(253, 218, 36, 0.5)',
              boxShadow: '0 12px 40px rgba(253, 218, 36, 0.2)'
            }
          }}>
            <CardContent sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="textSecondary" gutterBottom sx={{ fontWeight: 600 }}>
                    Total XLM
                  </Typography>
                  <Typography 
                    variant="h4" 
                    sx={{ 
                      fontWeight: 700,
                      background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                    }}
                  >
                    {getTotalValue('XLM').toFixed(4)}
                  </Typography>
                </Box>
                <Box sx={{
                  p: 2,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
                  boxShadow: '0 4px 20px rgba(253, 218, 36, 0.3)'
                }}>
                  <AccountBalance sx={{ fontSize: 32, color: '#0F0F0F' }} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{
            background: 'linear-gradient(135deg, rgba(246, 247, 248, 0.1) 0%, rgba(246, 247, 248, 0.05) 100%)',
            border: '1px solid rgba(246, 247, 248, 0.2)',
            '&:hover': {
              border: '1px solid rgba(246, 247, 248, 0.4)',
              boxShadow: '0 12px 40px rgba(246, 247, 248, 0.1)'
            }
          }}>
            <CardContent sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="textSecondary" gutterBottom sx={{ fontWeight: 600 }}>
                    Total USDC
                  </Typography>
                  <Typography 
                    variant="h4" 
                    sx={{ 
                      fontWeight: 700,
                      color: '#F6F7F8'
                    }}
                  >
                    ${getTotalValue('USDC').toFixed(2)}
                  </Typography>
                </Box>
                <Box sx={{
                  p: 2,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #F6F7F8 0%, #FFFFFF 100%)',
                  boxShadow: '0 4px 20px rgba(246, 247, 248, 0.2)'
                }}>
                  <TrendingUp sx={{ fontSize: 32, color: '#0F0F0F' }} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Shareholders
                  </Typography>
                  <Typography variant="h5">
                    {shareholders.length}
                  </Typography>
                </Box>
                <People color="info" fontSize="large" />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Transactions
                  </Typography>
                  <Typography variant="h5">
                    {transactions.length}
                  </Typography>
                </Box>
                <Timeline color="warning" fontSize="large" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Action Buttons */}
      <Box display="flex" gap={3} mb={4} flexWrap="wrap">
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setManualPaymentOpen(true)}
          disabled={!isConnected}
          size="large"
          sx={{
            px: 4,
            py: 1.5,
            background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
            color: '#0F0F0F',
            fontWeight: 700,
            fontSize: '1.1rem',
            boxShadow: '0 6px 25px rgba(253, 218, 36, 0.4)',
            '&:hover': {
              background: 'linear-gradient(135deg, #FFE55C 0%, #FDDA24 100%)',
              transform: 'translateY(-2px)',
              boxShadow: '0 8px 30px rgba(253, 218, 36, 0.5)'
            }
          }}
        >
          Simulate Payment
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<SwapHoriz />}
          onClick={() => setSwapDialogOpen(true)}
          disabled={!isConnected}
          size="large"
          sx={{
            px: 4,
            py: 1.5,
            borderColor: 'rgba(253, 218, 36, 0.5)',
            color: '#FDDA24',
            fontWeight: 600,
            fontSize: '1.1rem',
            '&:hover': {
              borderColor: '#FDDA24',
              background: 'rgba(253, 218, 36, 0.1)',
              transform: 'translateY(-1px)'
            }
          }}
        >
          Asset Swap
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<Settings />}
          onClick={() => setShareholderManagerOpen(true)}
          size="large"
          sx={{
            px: 4,
            py: 1.5,
            borderColor: 'rgba(246, 247, 248, 0.3)',
            color: '#F6F7F8',
            fontWeight: 600,
            fontSize: '1.1rem',
            '&:hover': {
              borderColor: '#F6F7F8',
              background: 'rgba(246, 247, 248, 0.1)',
              transform: 'translateY(-1px)'
            }
          }}
        >
          Manage Shareholders
        </Button>
      </Box>

      {/* Main Content Grid */}
      <Grid container spacing={3}>
        {/* Balance Cards */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ 
            p: 4,
            background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95) 0%, rgba(26, 26, 26, 0.95) 100%)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(253, 218, 36, 0.2)',
            borderRadius: 3,
            '&:hover': {
              border: '1px solid rgba(253, 218, 36, 0.3)',
            }
          }}>
            <Typography 
              variant="h5" 
              gutterBottom 
              sx={{ 
                fontWeight: 700,
                color: '#F6F7F8',
                mb: 3,
                display: 'flex',
                alignItems: 'center',
                gap: 2
              }}
            >
              <AccountBalance sx={{ color: '#FDDA24' }} />
              Account Balances
            </Typography>
            <BalanceCard balances={balances} />
          </Paper>
        </Grid>

        {/* Payment Chart */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ 
            p: 4,
            background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95) 0%, rgba(26, 26, 26, 0.95) 100%)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(253, 218, 36, 0.2)',
            borderRadius: 3,
            '&:hover': {
              border: '1px solid rgba(253, 218, 36, 0.3)',
            }
          }}>
            <Typography 
              variant="h5" 
              gutterBottom 
              sx={{ 
                fontWeight: 700,
                color: '#F6F7F8',
                mb: 3,
                display: 'flex',
                alignItems: 'center',
                gap: 2
              }}
            >
              <Timeline sx={{ color: '#FDDA24' }} />
              Payment Activity
            </Typography>
            <PaymentChart transactions={transactions} />
          </Paper>
        </Grid>

        {/* Shareholders */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Shareholders Distribution
            </Typography>
            <ShareholdersList shareholders={getShareholderDistribution()} />
          </Paper>
        </Grid>

        {/* Transaction History */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Recent Transactions
            </Typography>
            <TransactionHistory transactions={transactions.slice(0, 10)} />
          </Paper>
        </Grid>
      </Grid>

      {/* Manual Payment Dialog */}
      <Dialog open={manualPaymentOpen} onClose={() => setManualPaymentOpen(false)}>
        <DialogTitle>Simulate XLM Payment</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Amount (XLM)"
            type="number"
            fullWidth
            variant="outlined"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
            inputProps={{ min: 0, step: 0.1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setManualPaymentOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleManualPayment}
            disabled={operationLoading || !paymentAmount}
            variant="contained"
          >
            {operationLoading ? <CircularProgress size={20} /> : 'Process Payment'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Swap Dialog */}
      <Dialog open={swapDialogOpen} onClose={() => setSwapDialogOpen(false)}>
        <DialogTitle>Manual Asset Swap</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Amount"
            type="number"
            fullWidth
            variant="outlined"
            value={swapAmount}
            onChange={(e) => setSwapAmount(e.target.value)}
            inputProps={{ min: 0, step: 0.1 }}
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>From Asset</InputLabel>
            <Select
              value={swapFromAsset}
              onChange={(e) => setSwapFromAsset(e.target.value)}
              label="From Asset"
            >
              <MenuItem value="XLM">XLM</MenuItem>
              <MenuItem value="USDC">USDC</MenuItem>
              <MenuItem value="EURC">EURC</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel>To Asset</InputLabel>
            <Select
              value={swapToAsset}
              onChange={(e) => setSwapToAsset(e.target.value)}
              label="To Asset"
            >
              <MenuItem value="USDC">USDC</MenuItem>
              <MenuItem value="EURC">EURC</MenuItem>
              <MenuItem value="XLM">XLM</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSwapDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleSwap}
            disabled={operationLoading || !swapAmount || swapFromAsset === swapToAsset}
            variant="contained"
          >
            {operationLoading ? <CircularProgress size={20} /> : 'Perform Swap'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Shareholder Manager */}
      <ShareholderManager
        open={shareholderManagerOpen}
        onClose={() => setShareholderManagerOpen(false)}
        shareholders={shareholders}
        onUpdate={handleUpdateShareholders}
      />
      </Container>
    </Box>
  );
};

export default Dashboard;
