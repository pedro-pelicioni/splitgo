import React, { useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import storageService from '../services/storageService';

const PaymentChart = ({ transactions = [] }) => {
  const chartData = useMemo(() => {
    // Combine prop transactions with stored transactions for complete data
    const storedTransactions = storageService.getTransactions();
    const allTransactions = [...transactions, ...storedTransactions];
    
    // Remove duplicates by ID
    const uniqueTransactions = allTransactions.filter((tx, index, self) => 
      index === self.findIndex(t => t.id === tx.id)
    );
    
    if (uniqueTransactions.length === 0) {
      return storageService.getTransactionChartData();
    }

    // Group transactions by hour for the line chart
    const hourlyData = {};
    const now = new Date();
    
    // Initialize last 24 hours
    for (let i = 23; i >= 0; i--) {
      const hour = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hourKey = hour.getHours();
      hourlyData[hourKey] = {
        hour: hourKey,
        payments: 0,
        swaps: 0,
        distributions: 0,
        total: 0
      };
    }

    // Process transactions
    uniqueTransactions.forEach(tx => {
      const txDate = new Date(tx.timestamp);
      const hourKey = txDate.getHours();
      
      if (hourlyData[hourKey]) {
        hourlyData[hourKey][tx.type] = (hourlyData[hourKey][tx.type] || 0) + 1;
        hourlyData[hourKey].total++;
      }
    });

    return Object.values(hourlyData);
  }, [transactions]);

  const typeData = useMemo(() => {
    const types = {};
    transactions.forEach(tx => {
      types[tx.type] = (types[tx.type] || 0) + 1;
    });

    return Object.entries(types).map(([type, count]) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      value: count,
      color: type === 'payment' ? '#8884d8' : 
             type === 'swap' ? '#82ca9d' : '#ffc658'
    }));
  }, [transactions]);

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c'];

  if (!transactions || transactions.length === 0) {
    return (
      <Box textAlign="center" py={4}>
        <Typography variant="body2" color="textSecondary">
          No transaction data to display
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Activity Timeline */}
      <Box mb={3}>
        <Typography variant="subtitle2" gutterBottom>
          24-Hour Activity
        </Typography>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="hour" 
              tickFormatter={(hour) => `${hour}:00`}
            />
            <YAxis />
            <Tooltip 
              labelFormatter={(hour) => `${hour}:00`}
              formatter={(value, name) => [value, name.charAt(0).toUpperCase() + name.slice(1)]}
            />
            <Line 
              type="monotone" 
              dataKey="total" 
              stroke="#8884d8" 
              strokeWidth={2}
              name="Total Transactions"
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>

      {/* Transaction Types */}
      {typeData.length > 0 && (
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Transaction Types
          </Typography>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={typeData}
                cx="50%"
                cy="50%"
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {typeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Box>
      )}
    </Box>
  );
};

export default PaymentChart;
