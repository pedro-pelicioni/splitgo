# 🚀 SplitGo Deploy Guide

## Quick Deploy Commands

### 🎨 Frontend (Vercel)
```bash
# 1. Build test
cd frontend && npm run build

# 2. Deploy to Vercel
vercel --prod
```

### 🔧 Backend (Railway)
```bash
# 1. Deploy to Railway
railway login
railway link
railway up
```

## Environment Variables

### Vercel (Frontend)
```
REACT_APP_API_URL=https://your-backend.railway.app/api
REACT_APP_WS_URL=wss://your-backend.railway.app/ws
```

### Railway (Backend)
```
STELLAR_NETWORK=testnet
HORIZON_URL=https://horizon-testnet.stellar.org
STELLAR_PASSPHRASE=Test SDF Network ; September 2015
MAIN_ACCOUNT_SECRET=your_stellar_secret
MAIN_ACCOUNT_PUBLIC=your_stellar_public
SHARE_HOLDERS=your_shareholders_json
USDC_ISSUER=GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5
EURC_ISSUER=GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5
WEBHOOK_SECRET=your_webhook_secret
PORT=3001
```

## Local Development

```bash
# Start both services
npm run dev

# Or individually:
cd backend && npm run dev
cd frontend && npm start
```
