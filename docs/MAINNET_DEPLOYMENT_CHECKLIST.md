# Mainnet Deployment Checklist

## 🔧 Environment Setup

### 1. Create `.env` file
Create a `.env` file in your project root with the following variables:

```bash
# Mainnet Configuration
MAINNET_RPC_URL=your_mainnet_rpc_url_here
PRIVATE_KEY=your_private_key_here

# Optional: Sepolia testnet (keep for testing)
SEPOLIA_RPC_URL=your_sepolia_rpc_url_here

# Optional: API Keys for verification
ETHERSCAN_API_KEY=your_etherscan_api_key_here
```

### 2. Get Required Services

#### Mainnet RPC URL
- **Alchemy**: https://www.alchemy.com/ (Recommended)
- **Infura**: https://infura.io/
- **QuickNode**: https://www.quicknode.com/

#### Etherscan API Key
- Go to https://etherscan.io/
- Create account and get API key from your profile

### 3. Prepare Your Wallet
- Ensure your wallet has sufficient ETH for deployment (recommend 0.2+ ETH)
- Double-check your private key is correct
- Test with a small transaction first

## 🧪 Pre-Deployment Testing

### 1. Test on Sepolia First
```bash
# Deploy to Sepolia testnet
npx hardhat run scripts/deploy.js --network sepolia

# Test all functionality
npx hardhat run scripts/uploadOneOfOnesCorrect.js --network sepolia
npx hardhat run scripts/uploadGhostsCorrect.js --network sepolia
npx hardhat run scripts/uploadAllTraitsSmallBatches.js --network sepolia
```

### 2. Verify Contract Size
```bash
# Check contract size
npx hardhat size-contracts
```
Ensure it's under 24 KiB limit.

### 3. Test Minting
- Test allowlist minting
- Test public minting
- Verify images display correctly
- Test on OpenSea testnet

## 🚀 Mainnet Deployment

### 1. Deploy Contract
```bash
npx hardhat run scripts/deployMainnet.js --network mainnet
```

### 2. Verify Contract
```bash
npx hardhat run scripts/verifyMainnet.js --network mainnet
```

### 3. Upload Assets
```bash
# Upload regular traits
npx hardhat run scripts/uploadAllTraitsSmallBatches.js --network mainnet

# Upload 1/1 traits
npx hardhat run scripts/uploadOneOfOnesCorrect.js --network mainnet

# Upload ghost traits
npx hardhat run scripts/uploadGhostsCorrect.js --network mainnet
```

### 4. Initialize Contract
```bash
# Initialize shuffle
npx hardhat run scripts/initializeShuffle.js --network mainnet

# Set mint phases (if needed)
npx hardhat run scripts/setMintPhases.js --network mainnet

# Set allowlist Merkle root
npx hardhat run scripts/updateMerkleRoot.js --network mainnet
```

## 🔒 Security Checklist

- [ ] Private key is secure and not committed to git
- [ ] Contract has been audited (if applicable)
- [ ] All functions tested on testnet
- [ ] Gas limits are appropriate
- [ ] Emergency pause functions work
- [ ] Owner functions are properly restricted

## 📋 Post-Deployment

### 1. Update Frontend
- Update contract address in `frontend/mint.html`
- Test minting from frontend
- Verify OpenSea integration

### 2. Documentation
- Update deployment info
- Document any issues encountered
- Save transaction hashes

### 3. Monitoring
- Monitor contract for first few hours
- Check gas usage
- Verify all functions work as expected

## ⚠️ Important Notes

1. **Mainnet is irreversible** - double-check everything
2. **Gas costs are real** - ensure sufficient ETH
3. **Test thoroughly** on Sepolia first
4. **Keep private keys secure** - never share or commit
5. **Monitor deployment** - stay available during deployment

## 🆘 Emergency Procedures

If something goes wrong:
1. Use emergency pause function if available
2. Document the issue
3. Have a rollback plan ready
4. Contact team immediately

## 📞 Support

- Hardhat Discord: https://discord.gg/hardhat
- Ethereum Stack Exchange: https://ethereum.stackexchange.com/
- OpenZeppelin Forum: https://forum.openzeppelin.com/ 