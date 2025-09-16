import React from 'react';
import { Chip, Tooltip } from '@mui/material';
import { Wifi, WifiOff } from '@mui/icons-material';

const ConnectionStatus = ({ isConnected }) => {
  return (
    <Tooltip title={isConnected ? 'Connected to WebSocket' : 'Disconnected from WebSocket'}>
      <Chip
        icon={isConnected ? <Wifi /> : <WifiOff />}
        label={isConnected ? 'Connected' : 'Disconnected'}
        color={isConnected ? 'success' : 'error'}
        variant="outlined"
        size="small"
      />
    </Tooltip>
  );
};

export default ConnectionStatus;
