import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Chip,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Save,
  Cancel,
  AccountBalance
} from '@mui/icons-material';
import { Keypair } from '@stellar/stellar-sdk';

const ShareholderManager = ({ open, onClose, shareholders, onUpdate }) => {
  const [editingShareholders, setEditingShareholders] = useState([]);
  const [newShareholder, setNewShareholder] = useState({
    name: '',
    wallet: '',
    share: 0,
    isGenerating: false
  });
  const [selectedAsset, setSelectedAsset] = useState('USDC');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    if (open) {
      setEditingShareholders(shareholders.map(s => ({ ...s, isEditing: false })));
      setNewShareholder({ name: '', wallet: '', share: 0, isGenerating: false });
      setError('');
    }
  }, [open, shareholders]);

  const generateNewWallet = async () => {
    setNewShareholder(prev => ({ ...prev, isGenerating: true }));
    
    try {
      // Generate new Stellar keypair
      const keypair = Keypair.random();
      const publicKey = keypair.publicKey();
      
      // Fund the account
      const response = await fetch(`https://friendbot.stellar.org?addr=${publicKey}`);
      if (response.ok) {
        console.log('✅ New shareholder account funded');
      }
      
      setNewShareholder(prev => ({
        ...prev,
        wallet: publicKey,
        isGenerating: false
      }));
      
    } catch (error) {
      console.error('❌ Error generating wallet:', error);
      setError('Failed to generate new wallet');
      setNewShareholder(prev => ({ ...prev, isGenerating: false }));
    }
  };

  const addShareholder = () => {
    if (!newShareholder.name || !newShareholder.wallet || newShareholder.share <= 0) {
      setError('Please fill all fields');
      return;
    }

    const updated = [...editingShareholders, {
      ...newShareholder,
      id: Date.now(),
      isEditing: false
    }];
    
    setEditingShareholders(updated);
    setNewShareholder({ name: '', wallet: '', share: 0, isGenerating: false });
    setError('');
  };

  const removeShareholder = (index) => {
    const updated = editingShareholders.filter((_, i) => i !== index);
    setEditingShareholders(updated);
  };

  const startEdit = (index) => {
    const updated = [...editingShareholders];
    updated[index].isEditing = true;
    setEditingShareholders(updated);
  };

  const cancelEdit = (index) => {
    const updated = [...editingShareholders];
    updated[index] = { ...shareholders[index], isEditing: false };
    setEditingShareholders(updated);
  };

  const saveEdit = (index) => {
    const updated = [...editingShareholders];
    updated[index].isEditing = false;
    setEditingShareholders(updated);
  };

  const updateShareholder = (index, field, value) => {
    const updated = [...editingShareholders];
    updated[index][field] = value;
    setEditingShareholders(updated);
  };

  const getTotalShare = () => {
    return editingShareholders.reduce((sum, s) => sum + parseFloat(s.share || 0), 0);
  };

  const isValidConfiguration = () => {
    const total = getTotalShare();
    return Math.abs(total - 1.0) < 0.001 && editingShareholders.length > 0;
  };

  const handleSave = async () => {
    if (!isValidConfiguration()) {
      setError('Total shares must equal 100% (1.0)');
      return;
    }

    setIsLoading(true);
    try {
      // Convert to backend format
      const shareholdersData = editingShareholders.map(s => ({
        name: s.name,
        wallet: s.wallet,
        share: parseFloat(s.share)
      }));

      await onUpdate(shareholdersData, selectedAsset);
      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const presetConfigurations = [
    {
      name: 'Energy Totem (Default)',
      shareholders: [
        { name: 'Electric Company', share: 0.4 },
        { name: 'Car Brand Royalties', share: 0.2 },
        { name: 'Payment Machine Company', share: 0.2 },
        { name: 'Condominium', share: 0.2 }
      ]
    },
    {
      name: 'Equal Split (4-way)',
      shareholders: [
        { name: 'Partner A', share: 0.25 },
        { name: 'Partner B', share: 0.25 },
        { name: 'Partner C', share: 0.25 },
        { name: 'Partner D', share: 0.25 }
      ]
    },
    {
      name: 'Majority + Minorities',
      shareholders: [
        { name: 'Main Partner', share: 0.7 },
        { name: 'Partner 1', share: 0.1 },
        { name: 'Partner 2', share: 0.1 },
        { name: 'Partner 3', share: 0.1 }
      ]
    }
  ];

  const applyPreset = async (preset) => {
    setIsLoading(true);
    const shareholdersWithWallets = [];
    
    for (const shareholder of preset.shareholders) {
      try {
        const keypair = Keypair.random();
        const publicKey = keypair.publicKey();
        
        // Fund the account
        await fetch(`https://friendbot.stellar.org?addr=${publicKey}`);
        
        shareholdersWithWallets.push({
          ...shareholder,
          wallet: publicKey,
          isEditing: false
        });
        
        // Wait a bit between account creations
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error('Error creating account for', shareholder.name, error);
      }
    }
    
    setEditingShareholders(shareholdersWithWallets);
    setIsLoading(false);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={2}>
          <AccountBalance />
          Shareholder Management
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* Asset Selection */}
        <Box mb={3}>
          <FormControl fullWidth>
            <InputLabel>Preferred Asset</InputLabel>
            <Select
              value={selectedAsset}
              onChange={(e) => setSelectedAsset(e.target.value)}
              label="Preferred Asset"
            >
              <MenuItem value="USDC">USDC - US Dollar Coin</MenuItem>
              <MenuItem value="EURC">EURC - Euro Coin</MenuItem>
              <MenuItem value="XLM">XLM - Native Stellar</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* Preset Configurations */}
        <Box mb={3}>
          <Typography variant="h6" gutterBottom>
            Quick Setup Presets
          </Typography>
          <Box display="flex" gap={1} flexWrap="wrap">
            {presetConfigurations.map((preset, index) => (
              <Button
                key={index}
                variant="outlined"
                size="small"
                onClick={() => applyPreset(preset)}
                disabled={isLoading}
              >
                {preset.name}
              </Button>
            ))}
          </Box>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* Current Shareholders */}
        <Typography variant="h6" gutterBottom>
          Current Shareholders
        </Typography>
        
        <List>
          {editingShareholders.map((shareholder, index) => (
            <ListItem key={index} divider>
              {shareholder.isEditing ? (
                <Box display="flex" gap={2} alignItems="center" width="100%">
                  <TextField
                    size="small"
                    label="Name"
                    value={shareholder.name}
                    onChange={(e) => updateShareholder(index, 'name', e.target.value)}
                  />
                  <TextField
                    size="small"
                    label="Wallet"
                    value={shareholder.wallet}
                    onChange={(e) => updateShareholder(index, 'wallet', e.target.value)}
                    sx={{ minWidth: 200 }}
                  />
                  <TextField
                    size="small"
                    label="Share %"
                    type="number"
                    value={shareholder.share * 100}
                    onChange={(e) => updateShareholder(index, 'share', parseFloat(e.target.value) / 100)}
                    inputProps={{ min: 0, max: 100, step: 0.1 }}
                  />
                  <IconButton onClick={() => saveEdit(index)} color="primary">
                    <Save />
                  </IconButton>
                  <IconButton onClick={() => cancelEdit(index)}>
                    <Cancel />
                  </IconButton>
                </Box>
              ) : (
                <ListItemText
                  primary={
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Typography variant="subtitle1">{shareholder.name}</Typography>
                      <Box display="flex" gap={1} alignItems="center">
                        <Chip label={`${(shareholder.share * 100).toFixed(1)}%`} size="small" />
                        <IconButton onClick={() => startEdit(index)} size="small">
                          <Edit />
                        </IconButton>
                        <IconButton onClick={() => removeShareholder(index)} size="small" color="error">
                          <Delete />
                        </IconButton>
                      </Box>
                    </Box>
                  }
                  secondary={`${shareholder.wallet.substring(0, 8)}...${shareholder.wallet.substring(shareholder.wallet.length - 8)}`}
                />
              )}
            </ListItem>
          ))}
        </List>

        {/* Add New Shareholder */}
        <Box mt={3} p={2} bgcolor="grey.50" borderRadius={1}>
          <Typography variant="h6" gutterBottom>
            Add New Shareholder
          </Typography>
          <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
            <TextField
              size="small"
              label="Name"
              value={newShareholder.name}
              onChange={(e) => setNewShareholder(prev => ({ ...prev, name: e.target.value }))}
            />
            <TextField
              size="small"
              label="Wallet Address"
              value={newShareholder.wallet}
              onChange={(e) => setNewShareholder(prev => ({ ...prev, wallet: e.target.value }))}
              sx={{ minWidth: 200 }}
            />
            <Button
              variant="outlined"
              onClick={generateNewWallet}
              disabled={newShareholder.isGenerating}
              size="small"
            >
              {newShareholder.isGenerating ? 'Generating...' : 'Generate New'}
            </Button>
            <TextField
              size="small"
              label="Share %"
              type="number"
              value={newShareholder.share * 100}
              onChange={(e) => setNewShareholder(prev => ({ ...prev, share: parseFloat(e.target.value) / 100 }))}
              inputProps={{ min: 0, max: 100, step: 0.1 }}
            />
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={addShareholder}
              disabled={!newShareholder.name || !newShareholder.wallet}
            >
              Add
            </Button>
          </Box>
        </Box>

        {/* Summary */}
        <Box mt={2} p={2} bgcolor={isValidConfiguration() ? 'success.light' : 'warning.light'} borderRadius={1}>
          <Typography variant="subtitle2">
            Total Shares: {(getTotalShare() * 100).toFixed(1)}% 
            {isValidConfiguration() ? ' ✅' : ' ⚠️ Must equal 100%'}
          </Typography>
          <Typography variant="caption">
            Shareholders: {editingShareholders.length} | Asset: {selectedAsset}
          </Typography>
        </Box>
      </DialogContent>
      
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={!isValidConfiguration() || isLoading}
        >
          {isLoading ? 'Saving...' : 'Save Configuration'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ShareholderManager;
