#!/bin/bash

# SplitGo Complete Setup Script
# This script sets up the entire SplitGo system including dependencies and configuration

set -e

echo "🚀 Welcome to SplitGo Setup!"
echo "This script will set up your Web3 payment splitting system."
echo ""

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
echo "🔍 Checking prerequisites..."

# Check Node.js
if ! command_exists node; then
    echo "❌ Node.js not found. Please install Node.js 16+ first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//')
NODE_MAJOR=$(echo $NODE_VERSION | cut -d. -f1)
if [ $NODE_MAJOR -lt 16 ]; then
    echo "❌ Node.js version $NODE_VERSION found. Please upgrade to Node.js 16+."
    exit 1
fi
echo "✅ Node.js $NODE_VERSION found"

# Check npm
if ! command_exists npm; then
    echo "❌ npm not found. Please install npm."
    exit 1
fi
echo "✅ npm found"

# Check Rust (optional, for contracts)
if command_exists rustc; then
    RUST_VERSION=$(rustc --version)
    echo "✅ Rust found: $RUST_VERSION"
    RUST_AVAILABLE=true
else
    echo "⚠️  Rust not found. Smart contract features will be disabled."
    echo "   To enable contracts, install Rust: https://rustup.rs/"
    RUST_AVAILABLE=false
fi

# Check Soroban CLI (optional, for contracts)
if command_exists soroban; then
    SOROBAN_VERSION=$(soroban --version)
    echo "✅ Soroban CLI found: $SOROBAN_VERSION"
    SOROBAN_AVAILABLE=true
else
    echo "⚠️  Soroban CLI not found. Smart contract deployment will be disabled."
    if [ "$RUST_AVAILABLE" = true ]; then
        echo "   Install with: cargo install --locked soroban-cli"
    fi
    SOROBAN_AVAILABLE=false
fi

echo ""

# Install dependencies
echo "📦 Installing dependencies..."

# Install main dependencies
echo "Installing main project dependencies..."
npm install

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "✅ All dependencies installed successfully!"
echo ""

# Setup environment
echo "⚙️  Setting up environment configuration..."

if [ ! -f "backend/.env" ]; then
    cp backend/env.example backend/.env
    echo "✅ Created backend/.env from template"
    echo ""
    echo "🔧 IMPORTANT: Please edit backend/.env with your configuration:"
    echo "   1. Add your Stellar account secret key (MAIN_ACCOUNT_SECRET)"
    echo "   2. Add your Stellar account public key (MAIN_ACCOUNT_PUBLIC)"
    echo "   3. Configure your shareholders in SHARE_HOLDERS"
    echo "   4. Set webhook secret (WEBHOOK_SECRET)"
    echo ""
    echo "Example shareholders configuration:"
    echo '[{"name":"Electric Company","wallet":"GXXX...","share":0.4},{"name":"Car Brand","wallet":"GYYY...","share":0.2}]'
else
    echo "✅ backend/.env already exists"
fi

echo ""

# Contract setup
if [ "$RUST_AVAILABLE" = true ]; then
    echo "🔗 Setting up smart contract..."
    
    # Add wasm32 target if not already added
    rustup target add wasm32-unknown-unknown
    
    # Build contract
    cd contracts
    if cargo build --target wasm32-unknown-unknown --release; then
        echo "✅ Smart contract built successfully!"
        
        if [ "$SOROBAN_AVAILABLE" = true ]; then
            echo ""
            echo "📋 Smart contract deployment options:"
            echo "   1. Run: cd contracts && ./scripts/deploy.sh"
            echo "   2. Update initialize-example.sh with your addresses"
            echo "   3. Run: ./initialize-example.sh"
            echo "   4. Set USE_SOROBAN_CONTRACT=true in backend/.env"
        else
            echo "⚠️  Soroban CLI not available. Contract built but not deployable."
        fi
    else
        echo "❌ Failed to build smart contract"
    fi
    cd ..
else
    echo "⚠️  Skipping smart contract setup (Rust not available)"
fi

echo ""

# Create quick start script
cat > start.sh << 'EOF'
#!/bin/bash

echo "🚀 Starting SplitGo..."

# Check if .env exists
if [ ! -f "backend/.env" ]; then
    echo "❌ backend/.env not found. Please copy from backend/env.example and configure."
    exit 1
fi

# Start both frontend and backend
npm run dev
EOF

chmod +x start.sh

echo "✅ Created start.sh script"
echo ""

# Summary
echo "🎉 SplitGo setup completed successfully!"
echo ""
echo "📋 Next Steps:"
echo ""
echo "1. 🔧 Configure your environment:"
echo "   Edit backend/.env with your Stellar keys and shareholders"
echo ""
echo "2. 🌟 (Optional) Deploy smart contract:"
echo "   cd contracts && ./scripts/deploy.sh"
echo ""
echo "3. 🚀 Start the application:"
echo "   ./start.sh"
echo "   OR"
echo "   npm run dev"
echo ""
echo "📊 The application will be available at:"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:3001"
echo "   WebSocket: ws://localhost:3001/ws"
echo ""
echo "📚 Documentation:"
echo "   Main: README.md"
echo "   Contracts: contracts/CONTRACT_GUIDE.md"
echo ""
echo "🔐 Security Notes:"
echo "   - Never commit your .env file"
echo "   - Use testnet for development"
echo "   - Test thoroughly before mainnet deployment"
echo ""
echo "Happy splitting! 💰✨"
EOF

chmod +x setup.sh
