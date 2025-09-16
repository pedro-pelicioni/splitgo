import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Alert,
  CircularProgress,
  Chip,
  Divider,
  Stack
} from '@mui/material';
import {
  Fingerprint,
  Key,
  AccountBalance,
  Visibility,
  VisibilityOff,
  ContentCopy
} from '@mui/icons-material';
import authService from '../services/authService';

const PasskeyAuth = ({ onAuthenticated }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [username, setUsername] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [stellarAccount, setStellarAccount] = useState(null);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [isPasskeySupported, setIsPasskeySupported] = useState(false);

  useEffect(() => {
    // Check passkey support
    setIsPasskeySupported(authService.isPasskeySupported());
    
    // Always start fresh - clear everything
    const startFresh = async () => {
      console.log('🆕 Starting completely fresh - clearing all data');
      authService.clearAllData();
      localStorage.clear(); // Clear everything for fresh demo
      setStellarAccount(null);
    };
    
    startFresh();
  }, []);

  const handleRegister = async () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await authService.registerPasskey(username.trim());
      
      if (result.success) {
        setStellarAccount({
          publicKey: result.stellarPublicKey,
          secretKey: result.stellarSecretKey
        });
        setSuccess('Passkey registered successfully! Your Stellar account has been created and funded.');
        onAuthenticated(authService.getStellarKeypair());
      }
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthenticate = async () => {
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await authService.authenticatePasskey();
      
      if (result.success) {
        const credentials = authService.getUserCredentials();
        setStellarAccount({
          publicKey: credentials.stellarPublicKey,
          secretKey: credentials.stellarSecretKey
        });
        setSuccess('Authentication successful!');
        onAuthenticated(authService.getStellarKeypair());
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setSuccess('Copied to clipboard!');
    setTimeout(() => setSuccess(''), 2000);
  };

  const handleClearData = () => {
    authService.clearAllData();
    setStellarAccount(null);
    setUsername('');
    setError('');
    setSuccess('All data cleared. You can now create a completely new account.');
    
    // Also clear any stored transactions for fresh demo
    localStorage.clear();
    console.log('🗑️ All data cleared for fresh demo');
  };

  if (!isPasskeySupported) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <Card sx={{ maxWidth: 500, mx: 2 }}>
          <CardContent sx={{ textAlign: 'center', p: 4 }}>
            <Typography variant="h5" gutterBottom color="error">
              Passkeys Not Supported
            </Typography>
            <Typography variant="body1" color="textSecondary" mb={3}>
              Your browser or device doesn't support passkeys. Please use a modern browser with WebAuthn support.
            </Typography>
            <Button
              variant="outlined"
              onClick={() => window.location.reload()}
            >
              Refresh Page
            </Button>
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (stellarAccount) {
    return (
      <Box 
        display="flex" 
        justifyContent="center" 
        alignItems="center" 
        minHeight="80vh"
        sx={{
          background: 'linear-gradient(135deg, #0F0F0F 0%, #1A1A1A 50%, #0F0F0F 100%)',
          p: 2
        }}
      >
        <Card sx={{ 
          maxWidth: 700, 
          mx: 2,
          background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95) 0%, rgba(26, 26, 26, 0.95) 100%)',
          backdropFilter: 'blur(20px)',
          border: '2px solid rgba(253, 218, 36, 0.3)',
          borderRadius: 24,
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
        }}>
          <CardContent sx={{ p: 5 }}>
            <Box display="flex" alignItems="center" mb={4} justifyContent="center">
              <Box sx={{
                p: 2,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
                mr: 3
              }}>
                <AccountBalance sx={{ fontSize: 40, color: '#0F0F0F' }} />
              </Box>
              <Typography 
                variant="h4" 
                sx={{
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                Account Created!
              </Typography>
            </Box>

            <Box sx={{ 
              p: 4, 
              mb: 4, 
              borderRadius: 3,
              background: 'linear-gradient(135deg, rgba(253, 218, 36, 0.1) 0%, rgba(255, 229, 92, 0.1) 100%)',
              border: '1px solid rgba(253, 218, 36, 0.3)'
            }}>
              <Typography variant="h6" gutterBottom sx={{ 
                color: '#FDDA24',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                ✨ Your Stellar Testnet Account
              </Typography>
              
              <Box mb={2}>
                <Typography variant="subtitle2" color="textSecondary">
                  Public Key:
                </Typography>
                <Box display="flex" alignItems="center" gap={1}>
                  <Typography variant="body2" fontFamily="monospace" sx={{ wordBreak: 'break-all' }}>
                    {stellarAccount.publicKey}
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => copyToClipboard(stellarAccount.publicKey)}
                  >
                    <ContentCopy fontSize="small" />
                  </Button>
                </Box>
              </Box>

              <Box mb={2}>
                <Typography variant="subtitle2" color="textSecondary">
                  Secret Key:
                </Typography>
                <Box display="flex" alignItems="center" gap={1}>
                  <Typography 
                    variant="body2" 
                    fontFamily="monospace" 
                    sx={{ wordBreak: 'break-all' }}
                  >
                    {showSecretKey ? stellarAccount.secretKey : '•'.repeat(56)}
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => setShowSecretKey(!showSecretKey)}
                  >
                    {showSecretKey ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </Button>
                  {showSecretKey && (
                    <Button
                      size="small"
                      onClick={() => copyToClipboard(stellarAccount.secretKey)}
                    >
                      <ContentCopy fontSize="small" />
                    </Button>
                  )}
                </Box>
              </Box>

              <Chip 
                label="✅ Funded with 10,000 XLM" 
                color="success" 
                variant="outlined" 
              />
            </Box>

            <Stack direction="row" spacing={2} justifyContent="center">
              <Button
                variant="contained"
                onClick={() => window.location.href = '/'}
                size="large"
              >
                Continue to Dashboard
              </Button>
              <Button
                variant="outlined"
                onClick={handleClearData}
                color="warning"
              >
                Start Fresh Demo
              </Button>
            </Stack>
            
            <Box mt={2} textAlign="center">
              <Typography variant="caption" color="textSecondary">
                💡 For hackathon demos, click "Start Fresh Demo" to create a completely new account and clear all data
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box 
      display="flex" 
      justifyContent="center" 
      alignItems="center" 
      minHeight="80vh"
      sx={{
        background: 'linear-gradient(135deg, #0F0F0F 0%, #1A1A1A 50%, #0F0F0F 100%)',
        p: 2
      }}
    >
      <Card sx={{ 
        maxWidth: 600, 
        mx: 2,
        background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95) 0%, rgba(26, 26, 26, 0.95) 100%)',
        backdropFilter: 'blur(20px)',
        border: '2px solid rgba(253, 218, 36, 0.3)',
        borderRadius: 24,
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
      }}>
        <CardContent sx={{ p: 5 }}>
          <Box display="flex" flexDirection="column" alignItems="center" mb={4}>
            <Box sx={{
              p: 3,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
              mb: 3,
              boxShadow: '0 8px 30px rgba(253, 218, 36, 0.3)'
            }}>
              <Fingerprint sx={{ fontSize: 48, color: '#0F0F0F' }} />
            </Box>
            
            <Typography 
              variant="h3" 
              fontWeight={800}
              textAlign="center"
              sx={{
                background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                mb: 2
              }}
            >
              SplitGo Auth
            </Typography>
            
            <Typography variant="h6" color="textSecondary" textAlign="center" sx={{ mb: 2 }}>
              Secure Web3 Payment Splitting
            </Typography>
          </Box>

          <Typography variant="body1" color="textSecondary" mb={4} textAlign="center">
            Create a new Stellar account with biometric authentication. 
            Your account will be automatically funded with 10,000 XLM for testing.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mb: 3 }}>
              {success}
            </Alert>
          )}

          {!isRegistering ? (
            <Stack spacing={3}>
              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={isLoading ? <CircularProgress size={20} /> : <Fingerprint />}
                onClick={handleAuthenticate}
                disabled={isLoading}
              >
                {isLoading ? 'Authenticating...' : 'Sign In with Passkey'}
              </Button>

              <Divider>
                <Typography variant="body2" color="textSecondary">
                  New user?
                </Typography>
              </Divider>

              <Button
                variant="outlined"
                size="large"
                fullWidth
                startIcon={<Key />}
                onClick={() => setIsRegistering(true)}
              >
                Create New Account
              </Button>

              {authService.hasStoredCredentials() && (
                <Button
                  variant="text"
                  color="warning"
                  onClick={handleClearData}
                  size="small"
                >
                  Clear Stored Data
                </Button>
              )}
            </Stack>
          ) : (
            <Stack spacing={3}>
              <TextField
                fullWidth
                label="Username"
                variant="outlined"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                disabled={isLoading}
              />

              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={isLoading ? <CircularProgress size={20} /> : <Fingerprint />}
                onClick={handleRegister}
                disabled={isLoading || !username.trim()}
              >
                {isLoading ? 'Creating Account...' : 'Register Passkey & Create Stellar Account'}
              </Button>

              <Button
                variant="text"
                onClick={() => setIsRegistering(false)}
                disabled={isLoading}
              >
                Back to Sign In
              </Button>
            </Stack>
          )}

          <Box mt={4} p={2} bgcolor="grey.50" borderRadius={1}>
            <Typography variant="caption" color="textSecondary">
              🔒 Your passkey and Stellar keys are stored securely on your device.
              <br />
              🌟 A new testnet account will be created and funded automatically.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default PasskeyAuth;
