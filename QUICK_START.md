# Statix NFT - Quick Start Guide

A fast-track guide to get your Statix NFT project up and running.

## 🚀 Quick Setup (5 minutes)

### 1. Environment Setup
```bash
# Create .env file
echo "SEPOLIA_RPC_URL=https://eth-sepolia.alchemyapi.io/v2/YOUR_API_KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key" > .env
```

### 2. Install Dependencies
```bash
npm install @openzeppelin/contracts erc721a solady hardhat @nomicfoundation/hardhat-toolbox dotenv
```

### 3. Create hardhat.config.js
```javascript
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: "0.8.20",
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL,
      accounts: [process.env.PRIVATE_KEY],
    },
  },
};
```

## 📋 Essential Commands

### Deployment
```bash
# Deploy contract
npx hardhat run scripts/deploy.js --network sepolia

# Verify contract
npx hardhat verify --network sepolia 0xYOUR_CONTRACT_ADDRESS "Statix" "STATIX"
```

### Trait Upload (Run in Order)
```bash
# 1. Upload regular traits
npx hardhat run scripts/uploadRegularTraits.js --network sepolia

# 2. Upload 1/1 traits
npx hardhat run scripts/uploadOneOfOnesCorrect.js --network sepolia

# 3. Upload ghost traits
npx hardhat run scripts/uploadGhosts.js --network sepolia

# 4. Initialize 1/1 shuffle
npx hardhat console --network sepolia
# await contract.initializeOneOfOneShuffle()
```

### Allowlist Setup
```bash
# Create allowlist.txt with wallet addresses
echo "0x1111111111111111111111111111111111111111" > allowlist.txt

# Generate proofs
npx hardhat run scripts/generateAllowlist.js

# Set on contract
npx hardhat run scripts/setupAllowlist.js setup --network sepolia
```

### Frontend Setup
```bash
# Update contract address in frontend/app.js
# Copy proofs
cp output/allowlistProofs.json frontend/

# Test locally
cd frontend && python -m http.server 8000
```

## 🔧 Common Operations

### Check Contract State
```bash
npx hardhat run scripts/checkContractState.js --network sepolia
```

### Control Minting Phases
```bash
# Open allowlist only
npx hardhat run scripts/setupAllowlist.js allowlist --network sepolia

# Open public only
npx hardhat run scripts/setupAllowlist.js public --network sepolia

# Open both
npx hardhat run scripts/setupAllowlist.js both --network sepolia

# Close all
npx hardhat run scripts/setupAllowlist.js close --network sepolia
```

### Troubleshooting
```bash
# Regenerate allowlist
npx hardhat run scripts/generateAllowlist.js

# Check specific address allowlist status
npx hardhat console --network sepolia
# const { getProofForAddress } = require('./scripts/generateAllowlist.js')
# const proof = await getProofForAddress("WALLET_ADDRESS")
```

## 📊 Project Stats

- **Total Supply**: 1,513 NFTs
- **1/1 Traits**: 14 unique pieces
- **Ghost Variants**: 2-3 per 1/1
- **Layers**: Background, Torso, Head
- **Mint Price**: 0.01 ETH (allowlist) / 0.015 ETH (public)
- **Max Per Wallet**: 20 NFTs

## ⚡ Quick Testing Checklist

- [ ] Contract deployed and verified
- [ ] All traits uploaded (regular, 1/1, ghost)
- [ ] 1/1 shuffle initialized
- [ ] Allowlist generated and set
- [ ] Frontend configured with contract address
- [ ] Allowlist proofs copied to frontend
- [ ] Test allowlist minting (2 NFTs at 0.01 ETH)
- [ ] Test public minting (up to 20 NFTs at 0.015 ETH)

## 🚨 Important Notes

1. **Always test on Sepolia first**
2. **Keep private keys secure**
3. **Monitor gas prices**
4. **Upload traits in the correct order**
5. **Verify contract before proceeding**

## 📞 Need Help?

- Check the full [README.md](README.md) for detailed instructions
- Review [SECURITY_SUMMARY.md](SECURITY_SUMMARY.md) for security best practices
- See [docs/](docs/) for additional documentation 