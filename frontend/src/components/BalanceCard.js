import React from 'react';
import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemText,
  Chip,
  Avatar,
  ListItemAvatar
} from '@mui/material';
import {
  AccountBalance,
  AttachMoney,
  Euro
} from '@mui/icons-material';

const BalanceCard = ({ balances = [] }) => {
  const getAssetIcon = (assetType, assetCode) => {
    if (assetType === 'native') return <AccountBalance />;
    if (assetCode === 'USDC') return <AttachMoney />;
    if (assetCode === 'EURC') return <Euro />;
    return <AccountBalance />;
  };

  const getAssetName = (assetType, assetCode) => {
    if (assetType === 'native') return 'XLM';
    return assetCode || 'Unknown';
  };

  const formatBalance = (balance, assetType, assetCode) => {
    const value = parseFloat(balance);
    if (assetType === 'native') {
      return `${value.toFixed(4)} XLM`;
    }
    if (assetCode === 'USDC' || assetCode === 'EURC') {
      return `${value.toFixed(2)} ${assetCode}`;
    }
    return `${value.toFixed(7)} ${assetCode}`;
  };

  const getBalanceColor = (balance) => {
    const value = parseFloat(balance);
    if (value === 0) return 'default';
    if (value < 1) return 'warning';
    return 'success';
  };

  if (!balances || balances.length === 0) {
    return (
      <Box textAlign="center" py={4}>
        <Typography variant="body2" color="textSecondary">
          No balances available
        </Typography>
      </Box>
    );
  }

  return (
    <List>
      {balances.map((balance, index) => (
        <ListItem key={index} divider={index < balances.length - 1}>
          <ListItemAvatar>
            <Avatar>
              {getAssetIcon(balance.asset_type, balance.asset_code)}
            </Avatar>
          </ListItemAvatar>
          <ListItemText
            primary={
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h6">
                  {getAssetName(balance.asset_type, balance.asset_code)}
                </Typography>
                <Chip
                  label={formatBalance(balance.balance, balance.asset_type, balance.asset_code)}
                  color={getBalanceColor(balance.balance)}
                  variant="outlined"
                />
              </Box>
            }
            secondary={
              balance.limit && balance.limit !== '922337203685.4775807' ? (
                <Typography variant="caption" color="textSecondary">
                  Limit: {parseFloat(balance.limit).toFixed(2)} {balance.asset_code}
                </Typography>
              ) : null
            }
          />
        </ListItem>
      ))}
    </List>
  );
};

export default BalanceCard;
