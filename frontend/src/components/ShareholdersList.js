import React from 'react';
import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemText,
  Chip,
  LinearProgress,
  Avatar,
  ListItemAvatar,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Business,
  ElectricBolt,
  DirectionsCar,
  CreditCard,
  Home,
  OpenInNew
} from '@mui/icons-material';

const ShareholdersList = ({ shareholders = [] }) => {
  const getShareholderIcon = (name) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('electric') || lowerName.includes('energy')) return <ElectricBolt />;
    if (lowerName.includes('car') || lowerName.includes('brand') || lowerName.includes('royalt')) return <DirectionsCar />;
    if (lowerName.includes('payment') || lowerName.includes('machine')) return <CreditCard />;
    if (lowerName.includes('condomin') || lowerName.includes('building')) return <Home />;
    return <Business />;
  };

  const getShareholderColor = (share) => {
    if (share >= 0.4) return 'primary';
    if (share >= 0.2) return 'secondary';
    if (share >= 0.1) return 'success';
    return 'default';
  };

  const openStellarExpert = (wallet) => {
    if (wallet && wallet.startsWith('G') && wallet !== 'demo') {
      window.open(`https://stellar.expert/explorer/testnet/account/${wallet}`, '_blank');
    }
  };

  const isRealWallet = (wallet) => {
    return wallet && wallet.startsWith('G') && wallet !== 'demo' && !wallet.includes('demo');
  };

  if (!shareholders || shareholders.length === 0) {
    return (
      <Box textAlign="center" py={4}>
        <Typography variant="body2" color="textSecondary">
          No shareholders configured
        </Typography>
      </Box>
    );
  }

  const totalShare = shareholders.reduce((sum, holder) => sum + holder.share, 0);

  return (
    <Box>
      {/* Total validation */}
      {Math.abs(totalShare - 1) > 0.001 && (
        <Box mb={2} p={2} bgcolor="warning.light" borderRadius={1}>
          <Typography variant="caption" color="warning.contrastText">
            ⚠️ Warning: Total shares = {(totalShare * 100).toFixed(1)}% (should be 100%)
          </Typography>
        </Box>
      )}

      <List>
        {shareholders.map((holder, index) => (
          <ListItem key={index} divider={index < shareholders.length - 1}>
            <ListItemAvatar>
              <Avatar color={getShareholderColor(holder.share)}>
                {getShareholderIcon(holder.name)}
              </Avatar>
            </ListItemAvatar>
            <ListItemText
              primary={
                <Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="subtitle1" fontWeight="bold">
                      {holder.name}
                    </Typography>
                    <Chip
                      label={`${(holder.share * 100).toFixed(1)}%`}
                      color={getShareholderColor(holder.share)}
                      size="small"
                    />
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={holder.share * 100}
                    color={getShareholderColor(holder.share)}
                    sx={{ mb: 1, height: 6, borderRadius: 3 }}
                  />
                </Box>
              }
              secondary={
                <Box>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Typography variant="caption" color="textSecondary" component="div">
                      Wallet: {holder.wallet ? `${holder.wallet.substring(0, 8)}...${holder.wallet.substring(holder.wallet.length - 8)}` : 'Not configured'}
                    </Typography>
                    {isRealWallet(holder.wallet) && (
                      <Tooltip title="View on Stellar Expert">
                        <IconButton
                          size="small"
                          onClick={() => openStellarExpert(holder.wallet)}
                          sx={{ ml: 1 }}
                        >
                          <OpenInNew fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                  {isRealWallet(holder.wallet) ? (
                    <Typography variant="caption" color="success.main" component="div">
                      ✅ Real Account - Funded with 10,000 XLM
                    </Typography>
                  ) : (
                    <Typography variant="caption" color="warning.main" component="div">
                      ⚠️ Demo Account - Not real
                    </Typography>
                  )}
                  {holder.expectedAmount !== undefined && (
                    <Typography variant="caption" color="info.main" component="div">
                      Expected Share: ${holder.expectedAmount.toFixed(2)} USDC
                    </Typography>
                  )}
                </Box>
              }
            />
          </ListItem>
        ))}
      </List>

      {/* Summary */}
      <Box mt={2} p={2} bgcolor="grey.50" borderRadius={1}>
        <Typography variant="caption" color="textSecondary">
          Total shareholders: {shareholders.length} | 
          Total allocation: {(totalShare * 100).toFixed(1)}%
        </Typography>
      </Box>
    </Box>
  );
};

export default ShareholdersList;
