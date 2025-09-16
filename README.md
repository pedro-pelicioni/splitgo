# SplitGo - Web3 Payment Splitting System

A comprehensive payment splitting system built on the Stellar network that automatically distributes incoming XLM payments to multiple stakeholders after converting to USDC/EURC.

## Features

- **Real-time Payment Processing**: Automatic detection and processing of incoming XLM payments
- **Automatic Asset Swapping**: Converts XLM to USDC/EURC using Stellar's built-in DEX
- **Smart Distribution**: Automatically splits converted assets among configured shareholders
- **Live Dashboard**: React-based dashboard with real-time WebSocket updates
- **Transaction Monitoring**: Integration with StellarExpert for transaction tracking
- **Webhook Support**: Secure webhook endpoints for payment notifications

## Use Case: Energy Totem in Condominium

This system is designed for scenarios like an energy charging totem installed in a condominium, where payments need to be automatically split among:

- 🔌 **Electric Company** (40% share)
- 🚗 **Car Brand Royalties** (20% share) 
- 💳 **Payment Machine Company** (20% share)
- 🏢 **Condominium** (20% share)

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   XLM Payment   │───▶│   Webhook API    │───▶│  Stellar Service │
│   (Testnet)     │    │   (Node.js)      │    │   (XLM → USDC)  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │                        │
                                ▼                        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  React Dashboard│◀───│  WebSocket       │◀───│  Distribution   │
│  (Real-time UI) │    │  (Live Updates)  │    │  (Split Payments)│
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Quick Start

### 1. Install Dependencies

```bash
npm run install-all
```

### 2. Configure Environment

Copy the environment template and configure your settings:

```bash
cp backend/env.example backend/.env
```

Edit `backend/.env` with your configuration:

```env
# Stellar Configuration
MAIN_ACCOUNT_SECRET=your_stellar_secret_key
MAIN_ACCOUNT_PUBLIC=your_stellar_public_key

# Shareholders (JSON format)
SHARE_HOLDERS=[
  {"name":"Electric Company","wallet":"GXXX...","share":0.4},
  {"name":"Car Brand Royalties","wallet":"GYYY...","share":0.2},
  {"name":"Payment Machine Company","wallet":"GZZZ...","share":0.2},
  {"name":"Condominium","wallet":"GWWW...","share":0.2}
]
```

### 3. Run the Application

```bash
npm run dev
```

This will start:
- Backend API on `http://localhost:3001`
- Frontend Dashboard on `http://localhost:3000`
- WebSocket server on `ws://localhost:3001/ws`

## API Endpoints

### Payment Processing
- `POST /webhook/payment` - Webhook for incoming payments
- `POST /api/payments/process` - Manual payment processing (testing)
- `POST /api/payments/swap` - Manual asset swap
- `GET /api/payments/balances` - Get account balances

### Shareholders
- `GET /api/shares` - Get shareholders information

### Health Check
- `GET /health` - Service health status

## WebSocket Events

The dashboard receives real-time updates via WebSocket:

- `NEW_PAYMENT` - New payment received
- `SWAP_COMPLETED` - XLM to USDC/EURC swap completed
- `DISTRIBUTION_COMPLETED` - Payment distribution completed
- `ACCOUNT_BALANCES` - Updated account balances
- `PAYMENT_ERROR` - Payment processing errors

## Stellar Network Integration

### Asset Swapping

The system uses Stellar's built-in DEX to swap XLM to USDC/EURC:

```javascript
// Path payment for automatic conversion
Operation.pathPaymentStrictReceive({
  sendAsset: Asset.native(), // XLM
  sendMax: xlmAmount,
  destination: mainAccount,
  destAsset: usdcAsset,
  destAmount: targetAmount
})
```

### Payment Distribution

After swapping, payments are distributed to shareholders:

```javascript
// Multiple payment operations in single transaction
shareholders.forEach(holder => {
  transaction.addOperation(Operation.payment({
    destination: holder.wallet,
    asset: usdcAsset,
    amount: (totalAmount * holder.share).toFixed(7)
  }));
});
```

## Dashboard Features

### Real-time Monitoring
- Live balance updates
- Transaction history with Stellar Expert links
- Connection status indicator
- Payment activity charts

### Manual Testing
- Simulate XLM payments
- Manual asset swapping
- Real-time distribution preview

### Shareholder Management
- Visual share distribution
- Expected payment calculations
- Wallet address management

## Development

### Project Structure

```
SplitGo/
├── backend/
│   ├── controllers/     # API controllers
│   ├── services/        # Business logic
│   ├── routes/          # API routes
│   └── server.js        # Main server
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── hooks/       # Custom hooks
│   │   └── services/    # API & WebSocket services
│   └── public/
└── contracts/           # Future Soroban contracts
```

### Adding New Features

1. **New Shareholders**: Update the `SHARE_HOLDERS` environment variable
2. **New Assets**: Add asset definitions in `stellarService.js`
3. **Custom Logic**: Extend the payment processing in `paymentController.js`

## Security

- Webhook signature verification
- Environment variable configuration
- Stellar testnet for safe development
- Input validation and error handling

## Testing

### Manual Payment Testing

Use the dashboard's "Simulate Payment" button or API:

```bash
curl -X POST http://localhost:3001/api/payments/process \
  -H "Content-Type: application/json" \
  -d '{"amount": "10", "asset": "XLM"}'
```

### Manual Swap Testing

```bash
curl -X POST http://localhost:3001/api/payments/swap \
  -H "Content-Type: application/json" \
  -d '{"amount": "5", "fromAsset": "XLM", "toAsset": "USDC"}'
```

## Deployment

### Environment Variables

Required for production:

```env
STELLAR_NETWORK=testnet
MAIN_ACCOUNT_SECRET=your_secret_key
SHARE_HOLDERS=your_shareholders_json
WEBHOOK_SECRET=secure_random_string
```

### Docker Support (Future)

```bash
docker-compose up -d
```

## Soroban Smart Contract

The system includes a Soroban smart contract for enhanced security and transparency:

### Contract Features
- **On-chain Shareholder Management**: Shareholders stored and managed on-chain
- **Automated Distribution Logic**: Smart contract handles payment splitting
- **Admin Controls**: Pause/unpause and shareholder management
- **Audit Trail**: Complete distribution history on-chain
- **Fallback Support**: Automatic fallback to regular Stellar payments

### Contract Deployment

```bash
# Build and deploy the contract
cd contracts
./scripts/deploy.sh

# Initialize with shareholders
./initialize-example.sh

# Interact with the contract
./scripts/interact.sh status
```

### Backend Integration

Enable contract usage in your environment:

```env
USE_SOROBAN_CONTRACT=true
SPLITGO_CONTRACT_ID=your_deployed_contract_id
SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
```

For detailed contract documentation, see [`contracts/CONTRACT_GUIDE.md`](contracts/CONTRACT_GUIDE.md).

## Future Enhancements

- [x] Soroban smart contract integration
- [ ] Multi-asset support (EURC, other tokens)
- [ ] Advanced analytics and reporting
- [ ] Mobile app support
- [ ] Mainnet deployment
- [ ] Automated testing suite

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly on testnet
5. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

For questions and support:
- Check the GitHub issues
- Review Stellar documentation
- Test on Stellar testnet first

---

**⚠️ Important**: This system is configured for Stellar testnet. Always test thoroughly before mainnet deployment.
