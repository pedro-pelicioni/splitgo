import React from 'react';
import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemText,
  Chip,
  Avatar,
  ListItemAvatar,
  Tooltip,
  IconButton
} from '@mui/material';
import {
  Payment,
  SwapHoriz,
  CallSplit,
  OpenInNew,
  CheckCircle,
  Error,
  Schedule
} from '@mui/icons-material';

const TransactionHistory = ({ transactions = [] }) => {
  const getTransactionIcon = (type) => {
    switch (type) {
      case 'payment': return <Payment />;
      case 'swap': return <SwapHoriz />;
      case 'distribution': return <CallSplit />;
      default: return <Payment />;
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle color="success" />;
      case 'failed': return <Error color="error" />;
      case 'pending': return <Schedule color="warning" />;
      default: return <Schedule color="info" />;
    }
  };

  const getTransactionColor = (type) => {
    switch (type) {
      case 'payment': return 'primary';
      case 'swap': return 'secondary';
      case 'distribution': return 'success';
      default: return 'default';
    }
  };

  const formatAmount = (amount, asset) => {
    const value = parseFloat(amount);
    if (asset === 'XLM') return `${value.toFixed(4)} XLM`;
    if (asset === 'USDC' || asset === 'EURC') return `$${value.toFixed(2)} ${asset}`;
    return `${value.toFixed(7)} ${asset}`;
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const openStellarExpert = (transactionId) => {
    if (transactionId && 
        transactionId !== 'manual_' && 
        !transactionId.toString().startsWith('manual_') &&
        !transactionId.toString().startsWith('demo_') &&
        !transactionId.toString().startsWith('soroswap_sim_')) {
      // Use the correct Stellar Expert URL for testnet
      window.open(`https://stellar.expert/explorer/testnet/tx/${transactionId}`, '_blank');
    } else {
      console.log('🎭 Demo transaction - no Stellar Expert link available');
    }
  };

  const getTransactionTitle = (transaction) => {
    switch (transaction.type) {
      case 'payment':
        return `Payment Received: ${formatAmount(transaction.amount, transaction.asset)}`;
      case 'swap':
        return `Swap: ${formatAmount(transaction.fromAmount, transaction.fromAsset)} → ${formatAmount(transaction.toAmount, transaction.toAsset)}`;
      case 'distribution':
        return `Distribution: ${formatAmount(transaction.totalAmount, transaction.asset)} split among ${transaction.distributions?.length || 0} recipients`;
      default:
        return 'Unknown Transaction';
    }
  };

  const getTransactionDetails = (transaction) => {
    switch (transaction.type) {
      case 'distribution':
        return transaction.distributions?.map((dist, idx) => (
          <Typography key={idx} variant="caption" component="div" color="textSecondary">
            • {dist.recipient}: ${parseFloat(dist.amount).toFixed(2)} ({dist.percentage.toFixed(1)}%)
          </Typography>
        ));
      default:
        return (
          <Typography variant="caption" color="textSecondary">
            {formatTimestamp(transaction.timestamp)}
          </Typography>
        );
    }
  };

  if (!transactions || transactions.length === 0) {
    return (
      <Box textAlign="center" py={4}>
        <Typography variant="body2" color="textSecondary">
          No transactions yet
        </Typography>
      </Box>
    );
  }

  return (
    <List>
      {transactions.map((transaction, index) => (
        <ListItem key={transaction.id || index} divider={index < transactions.length - 1}>
          <ListItemAvatar>
            <Avatar color={getTransactionColor(transaction.type)}>
              {getTransactionIcon(transaction.type)}
            </Avatar>
          </ListItemAvatar>
          <ListItemText
            primary={
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box flex={1}>
                  <Typography variant="subtitle2" fontWeight="bold">
                    {getTransactionTitle(transaction)}
                  </Typography>
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  <Chip
                    label={transaction.status}
                    color={transaction.status === 'completed' ? 'success' : 'default'}
                    size="small"
                    icon={getStatusIcon(transaction.status)}
                  />
                  {transaction.id && 
                   !transaction.id.toString().startsWith('manual_') && 
                   !transaction.id.toString().startsWith('demo_') &&
                   !transaction.id.toString().startsWith('soroswap_sim_') && (
                    <Tooltip title="View on Stellar Expert">
                      <IconButton
                        size="small"
                        onClick={() => openStellarExpert(transaction.id)}
                      >
                        <OpenInNew fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              </Box>
            }
            secondary={
              <Box mt={1}>
                {getTransactionDetails(transaction)}
                {transaction.type !== 'distribution' && (
                  <Typography variant="caption" color="textSecondary" component="div">
                    {formatTimestamp(transaction.timestamp)}
                  </Typography>
                )}
              </Box>
            }
          />
        </ListItem>
      ))}
    </List>
  );
};

export default TransactionHistory;
