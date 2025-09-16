import React, { useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box, AppBar, Toolbar, Typography, Button } from '@mui/material';
import { Logout } from '@mui/icons-material';
import Dashboard from './components/Dashboard';
import PasskeyAuth from './components/PasskeyAuth';
import authService from './services/authService';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#FDDA24', // Generous Gold
      light: '#FFE55C',
      dark: '#E6C200',
      contrastText: '#0F0F0F',
    },
    secondary: {
      main: '#FDDA24',
      light: '#FFE55C',
      dark: '#E6C200',
      contrastText: '#0F0F0F',
    },
    background: {
      default: 'linear-gradient(135deg, #0F0F0F 0%, #1A1A1A 50%, #0F0F0F 100%)',
      paper: 'rgba(246, 247, 248, 0.95)',
    },
    text: {
      primary: '#F6F7F8',
      secondary: 'rgba(246, 247, 248, 0.7)',
    },
    divider: 'rgba(253, 218, 36, 0.2)',
    success: {
      main: '#FDDA24',
      light: '#FFE55C',
      dark: '#E6C200',
    },
    warning: {
      main: '#FDDA24',
      light: '#FFE55C',
      dark: '#E6C200',
    },
    info: {
      main: '#F6F7F8',
      light: '#FFFFFF',
      dark: '#E0E0E0',
    },
    error: {
      main: '#FF6B6B',
      light: '#FF8E8E',
      dark: '#E55555',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontWeight: 800,
      fontSize: '3rem',
      background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
    },
    h3: {
      fontWeight: 700,
      background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
    },
    h4: {
      fontWeight: 600,
      color: '#F6F7F8',
    },
    h5: {
      fontWeight: 600,
      color: '#F6F7F8',
    },
    h6: {
      fontWeight: 600,
      color: '#F6F7F8',
    },
    button: {
      fontWeight: 600,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          background: 'linear-gradient(135deg, #0F0F0F 0%, #1A1A1A 50%, #0F0F0F 100%)',
          backgroundAttachment: 'fixed',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(135deg, #0F0F0F 0%, #1A1A1A 100%)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(253, 218, 36, 0.2)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          background: 'rgba(15, 15, 15, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(253, 218, 36, 0.1)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95) 0%, rgba(26, 26, 26, 0.95) 100%)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(253, 218, 36, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
          borderRadius: 20,
          '&:hover': {
            border: '1px solid rgba(253, 218, 36, 0.4)',
            transform: 'translateY(-2px)',
            transition: 'all 0.3s ease',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          textTransform: 'none',
          fontWeight: 600,
          padding: '12px 24px',
          fontSize: '1rem',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 4px 20px rgba(253, 218, 36, 0.3)',
            transform: 'translateY(-1px)',
          },
        },
        contained: {
          background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
          color: '#0F0F0F',
          '&:hover': {
            background: 'linear-gradient(135deg, #FFE55C 0%, #FDDA24 100%)',
          },
        },
        outlined: {
          borderColor: '#FDDA24',
          color: '#FDDA24',
          '&:hover': {
            borderColor: '#FFE55C',
            background: 'rgba(253, 218, 36, 0.1)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          fontWeight: 600,
        },
        filled: {
          background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
          color: '#0F0F0F',
        },
        outlined: {
          borderColor: '#FDDA24',
          color: '#FDDA24',
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          height: 8,
          background: 'rgba(15, 15, 15, 0.3)',
        },
        bar: {
          background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
          borderRadius: 8,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            background: 'rgba(15, 15, 15, 0.5)',
            '& fieldset': {
              borderColor: 'rgba(253, 218, 36, 0.3)',
            },
            '&:hover fieldset': {
              borderColor: 'rgba(253, 218, 36, 0.5)',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#FDDA24',
            },
          },
          '& .MuiInputLabel-root': {
            color: 'rgba(246, 247, 248, 0.7)',
            '&.Mui-focused': {
              color: '#FDDA24',
            },
          },
          '& .MuiOutlinedInput-input': {
            color: '#F6F7F8',
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.98) 0%, rgba(26, 26, 26, 0.98) 100%)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(253, 218, 36, 0.2)',
          borderRadius: 20,
        },
      },
    },
    MuiListItem: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          marginBottom: 8,
          '&:hover': {
            background: 'rgba(253, 218, 36, 0.1)',
          },
        },
      },
    },
  },
});

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userKeypair, setUserKeypair] = useState(null);

  const handleAuthenticated = (keypair) => {
    setUserKeypair(keypair);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    authService.signOut();
    setIsAuthenticated(false);
    setUserKeypair(null);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ 
        flexGrow: 1, 
        minHeight: '100vh', 
        background: 'linear-gradient(135deg, #0F0F0F 0%, #1A1A1A 50%, #0F0F0F 100%)',
        backgroundAttachment: 'fixed'
      }}>
        <AppBar position="static" elevation={0} sx={{ 
          background: 'rgba(15, 15, 15, 0.9)',
          backdropFilter: 'blur(20px)',
          borderBottom: '2px solid rgba(253, 218, 36, 0.3)'
        }}>
          <Toolbar sx={{ py: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
              <Typography 
                variant="h5" 
                component="div" 
                sx={{ 
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #FDDA24 0%, #FFE55C 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  mr: 2
                }}
              >
                SplitGo
              </Typography>
              <Typography variant="body2" sx={{ 
                color: 'rgba(246, 247, 248, 0.7)',
                fontWeight: 500
              }}>
                Web3 Payment Splitting
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ 
                px: 2, 
                py: 0.5, 
                borderRadius: 2,
                background: 'rgba(253, 218, 36, 0.1)',
                border: '1px solid rgba(253, 218, 36, 0.3)'
              }}>
                <Typography variant="caption" sx={{ color: '#FDDA24', fontWeight: 600 }}>
                  Stellar Testnet
                </Typography>
              </Box>
              
              {isAuthenticated && userKeypair && (
                <>
                  <Box sx={{ 
                    px: 2, 
                    py: 0.5, 
                    borderRadius: 2,
                    background: 'rgba(246, 247, 248, 0.1)',
                    border: '1px solid rgba(246, 247, 248, 0.2)'
                  }}>
                    <Typography variant="caption" sx={{ color: '#F6F7F8', fontFamily: 'monospace' }}>
                      {userKeypair.publicKey().substring(0, 8)}...
                    </Typography>
                  </Box>
                  <Button
                    variant="outlined"
                    startIcon={<Logout />}
                    onClick={handleLogout}
                    size="small"
                    sx={{ 
                      borderColor: 'rgba(246, 247, 248, 0.3)',
                      color: '#F6F7F8',
                      '&:hover': {
                        borderColor: '#FDDA24',
                        background: 'rgba(253, 218, 36, 0.1)'
                      }
                    }}
                  >
                    Logout
                  </Button>
                </>
              )}
            </Box>
          </Toolbar>
        </AppBar>
        
        {!isAuthenticated ? (
          <PasskeyAuth onAuthenticated={handleAuthenticated} />
        ) : (
          <Dashboard userKeypair={userKeypair} />
        )}
      </Box>
    </ThemeProvider>
  );
}

export default App;
