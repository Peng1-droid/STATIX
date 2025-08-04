# Statix NFT Project - Complete User Guide

A fully on-chain generative NFT project with 1/1 traits, ghost variants, and allowlist functionality.

## 📋 Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Deployment Guide](#deployment-guide)
- [Trait Upload Process](#trait-upload-process)
- [Allowlist Setup](#allowlist-setup)
- [Frontend Configuration](#frontend-configuration)
- [Testing](#testing)
- [Mainnet Deployment](#mainnet-deployment)
- [Security Considerations](#security-considerations)
- [Troubleshooting](#troubleshooting)

## 🎯 Overview

Statix is a fully on-chain generative NFT collection featuring:
- **1,513 total supply** with 14 unique 1/1 traits
- **Ghost variants** for each 1/1 trait (2-3 variants per 1/1)
- **Layered trait system** (Background, Torso, Head)
- **Allowlist and public minting phases**
- **Deterministic 1/1 positioning** using Fisher-Yates shuffle
- **On-chain SVG generation** with SSTORE2 storage

## 🔧 Prerequisites

Before starting, ensure you have:

- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **MetaMask** wallet
- **Ethereum testnet ETH** (Sepolia for testing)
- **Code editor** (VS Code recommended)

## 📁 Project Structure

```
statix-github-ready/
├── contracts/
│   ├── Statix.sol          # Main NFT contract
│   ├── SSTORE2.sol         # Storage optimization
│   └── utils/
│       └── Bytecode.sol    # Utility functions
├── scripts/
│   ├── deploy.js           # Contract deployment
│   ├── uploadRegularTraits.js      # Layer traits upload
│   ├── uploadOneOfOnesCorrect.js   # 1/1 traits upload
│   ├── uploadGhosts.js     # Ghost traits upload
│   ├── generateAllowlist.js        # Allowlist generation
│   ├── setupAllowlist.js   # Allowlist configuration
│   └── checkContractState.js       # Contract verification
├── frontend/
│   ├── index.html          # Main minting page
│   ├── app.js              # Frontend logic
│   └── package.json        # Frontend dependencies
├── layers/                 # Trait images (PNG)
│   ├── background/
│   ├── torso/
│   └── head/
├── 1of1/                   # 1/1 trait files (JSON + images)
├── ghost/                  # Ghost trait files (JSON + images)
└── docs/                   # Documentation
```

## 🚀 Setup Instructions

### Step 1: Clone and Install Dependencies

```bash
# Clone the repository
git clone <your-repo-url>
cd statix-github-ready

# Install dependencies (if package.json exists)
npm install

# Install Hardhat globally (if not already installed)
npm install -g hardhat
```

### Step 2: Environment Configuration

Create a `.env` file in the project root:

```bash
# .env
MAINNET_RPC_URL=https://eth-mainnet.alchemyapi.io/v2/YOUR_API_KEY
SEPOLIA_RPC_URL=https://eth-sepolia.alchemyapi.io/v2/YOUR_API_KEY
PRIVATE_KEY=your_private_key_here_without_0x_prefix
ETHERSCAN_API_KEY=your_etherscan_api_key_here
```

**Important Security Notes:**
- Never commit your `.env` file to version control
- Use a dedicated wallet for deployment (not your main wallet)
- Keep your private key secure and never share it

### Step 3: Hardhat Configuration

Create `hardhat.config.js` in the project root:

```javascript
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL,
      accounts: [process.env.PRIVATE_KEY],
    },
    mainnet: {
      url: process.env.MAINNET_RPC_URL,
      accounts: [process.env.PRIVATE_KEY],
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
  },
};
```

### Step 4: Install Required Dependencies

```bash
npm install @openzeppelin/contracts erc721a solady hardhat @nomicfoundation/hardhat-toolbox dotenv
```

## 🏗️ Deployment Guide

### Step 1: Deploy to Testnet (Sepolia)

```bash
# Deploy the contract
npx hardhat run scripts/deploy.js --network sepolia
```

This will:
- Deploy the Statix contract
- Save deployment info to `output/deploymentInfo.json`
- Display the contract address

**Expected Output:**
```
Deploying Statix single contract...
Deploying StatixTest contract...
   Statix deployed to: 0x...
✅ Deployment complete!
📄 Deployment info saved to: output/deploymentInfo.json
```

### Step 2: Verify Contract on Etherscan

```bash
# Verify the contract (replace with your contract address)
npx hardhat verify --network sepolia 0xYOUR_CONTRACT_ADDRESS "Statix" "STATIX"
```

## 🎨 Trait Upload Process

The trait upload process must be done in a specific order:

### Step 1: Upload Regular Layer Traits

```bash
# Upload background, torso, and head traits
npx hardhat run scripts/uploadRegularTraits.js --network sepolia
```

This script will:
- Read trait images from `layers/` directory
- Upload them using SSTORE2 for gas optimization
- Set rarity weights for each trait

### Step 2: Upload 1/1 Traits

```bash
# Upload the 14 unique 1/1 traits
npx hardhat run scripts/uploadOneOfOnesCorrect.js --network sepolia
```

This script will:
- Read 1/1 trait files from `1of1/` directory
- Split large SVG files into chunks
- Store chunks using SSTORE2
- Create 1/1 trait entries

### Step 3: Upload Ghost Traits

```bash
# Upload ghost variants for each 1/1
npx hardhat run scripts/uploadGhosts.js --network sepolia
```

This script will:
- Read ghost trait files from `ghost/` directory
- Upload ghost variants for each 1/1 trait
- Support both SVG and PNG/GIF formats

### Step 4: Initialize 1/1 Shuffle

```bash
# Initialize the deterministic 1/1 positioning
npx hardhat console --network sepolia
```

In the console:
```javascript
const contract = await ethers.getContractAt("Statix", "YOUR_CONTRACT_ADDRESS")
await contract.initializeOneOfOneShuffle()
```

## 🔐 Allowlist Setup

### Step 1: Create Allowlist

Create `allowlist.txt` in the project root with wallet addresses (one per line):

```txt
0x1111111111111111111111111111111111111111
0x2222222222222222222222222222222222222222
0x3333333333333333333333333333333333333333
```

### Step 2: Generate Merkle Tree

```bash
# Generate allowlist proofs
npx hardhat run scripts/generateAllowlist.js
```

This creates:
- `output/allowlistProofs.json` - Proofs for frontend
- `output/merkleRoot.txt` - Merkle root for contract

### Step 3: Set Allowlist on Contract

```bash
# Set allowlist Merkle root and configure minting
npx hardhat run scripts/setupAllowlist.js setup --network sepolia
```

## 🌐 Frontend Configuration

### Step 1: Update Contract Address

Edit `frontend/app.js`:

```javascript
// Replace with your deployed contract address
const CONTRACT_ADDRESS = "0xYOUR_DEPLOYED_CONTRACT_ADDRESS";
```

### Step 2: Copy Allowlist Proofs

```bash
# Copy proofs to frontend directory
cp output/allowlistProofs.json frontend/
```

### Step 3: Install Frontend Dependencies

```bash
cd frontend
npm install
```

### Step 4: Test Locally

```bash
# Start local server
cd frontend
python -m http.server 8000
# or
npx serve .
```

Visit `http://localhost:8000` to test the minting interface.

## 🧪 Testing

### Test Allowlist Minting

1. Connect an allowlisted wallet to the frontend
2. Should show "✅ Allowlisted" status
3. Can mint up to 2 NFTs at allowlist price (0.01 ETH)

### Test Public Minting

```bash
# Open public minting
npx hardhat run scripts/setupAllowlist.js public --network sepolia
```

1. Connect any wallet to the frontend
2. Can mint up to 20 NFTs at public price (0.015 ETH)

### Verify Contract State

```bash
# Check contract configuration
npx hardhat run scripts/checkContractState.js --network sepolia
```

## 🚀 Mainnet Deployment

### Step 1: Prepare for Mainnet

1. **Test thoroughly** on Sepolia testnet
2. **Verify all traits** are uploaded correctly
3. **Test allowlist functionality**
4. **Ensure sufficient ETH** for deployment and gas

### Step 2: Deploy to Mainnet

```bash
# Deploy to mainnet
npx hardhat run scripts/deploy.js --network mainnet
```

### Step 3: Upload Traits to Mainnet

```bash
# Upload all traits (this will cost significant gas)
npx hardhat run scripts/uploadRegularTraits.js --network mainnet
npx hardhat run scripts/uploadOneOfOnesCorrect.js --network mainnet
npx hardhat run scripts/uploadGhosts.js --network mainnet
```

### Step 4: Initialize and Configure

```bash
# Initialize 1/1 shuffle
npx hardhat console --network mainnet
# await contract.initializeOneOfOneShuffle()

# Set allowlist
npx hardhat run scripts/setupAllowlist.js setup --network mainnet
```

## 🔒 Security Considerations

### Environment Security
- ✅ Never commit `.env` files
- ✅ Use environment variables for all secrets
- ✅ Keep private keys secure
- ✅ Use dedicated deployment wallets

### Contract Security
- ✅ All functions have proper access controls
- ✅ Reentrancy protection implemented
- ✅ Pausable functionality for emergencies
- ✅ Merkle proof verification for allowlist

### Frontend Security
- ✅ Contract address verification
- ✅ Transaction confirmation dialogs
- ✅ Rate limiting on minting
- ✅ Input validation

## 🛠️ Troubleshooting

### Common Issues

**"Contract not found"**
- Verify contract address in frontend
- Check network connection
- Ensure contract is deployed

**"Trait upload failed"**
- Check gas limits
- Verify image file sizes
- Ensure proper file formats

**"Allowlist not working"**
- Regenerate allowlist proofs
- Verify Merkle root is set
- Check wallet address format

**"Frontend not loading"**
- Check `allowlistProofs.json` exists
- Verify contract address
- Check browser console for errors

### Gas Optimization Tips

1. **Batch uploads** - Upload multiple traits in single transactions
2. **Optimize images** - Compress PNG files before upload
3. **Use SSTORE2** - Already implemented for gas efficiency
4. **Monitor gas prices** - Deploy during low gas periods

### Support Commands

```bash
# Check contract state
npx hardhat run scripts/checkContractState.js --network sepolia

# Regenerate allowlist
npx hardhat run scripts/generateAllowlist.js

# Reset minting phases
npx hardhat run scripts/setupAllowlist.js close --network sepolia
```

## 📚 Additional Resources

- [Security Summary](SECURITY_SUMMARY.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Allowlist Documentation](docs/ALLOWLIST_README.md)
- [IPFS Hosting Guide](docs/IPFS_HOSTING_GUIDE.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

**⚠️ Important Notes:**
- Always test on testnet before mainnet deployment
- Keep your private keys secure
- Monitor gas prices for cost-effective deployment
- Verify all contract interactions before proceeding

For additional support, check the documentation in the `docs/` directory or create an issue in the repository. 