# Statix NFT Allowlist System

This document explains how to implement and manage the allowlist system for the Statix NFT collection using Merkle proofs for gas efficiency.

## Overview

The allowlist system uses Merkle trees to efficiently verify allowlist membership on-chain without storing all addresses in the contract. This approach:

- **Gas Efficient**: Only stores a single Merkle root (32 bytes) instead of all addresses
- **Secure**: Uses cryptographic proofs to verify membership
- **Flexible**: Easy to update allowlist by generating new Merkle root
- **Cost Effective**: Much cheaper than storing addresses in contract storage

## Architecture

### Contract Features
- **Two-phase minting**: Allowlist phase and public phase
- **Different pricing**: Allowlist gets discounted price (0.01 ETH vs 0.015 ETH)
- **Mint limits**: Allowlist members can mint up to 2 NFTs during allowlist phase
- **Merkle verification**: On-chain verification of allowlist membership

### Frontend Features
- **Automatic allowlist detection**: Checks if connected wallet is allowlisted
- **Dynamic pricing**: Shows correct price based on allowlist status
- **Proof management**: Automatically loads and uses correct Merkle proof
- **Status display**: Shows allowlist status to user

## Setup Instructions

### 1. Generate Allowlist

First, create your allowlist addresses:

```bash
# Create allowlist.txt with addresses (one per line)
echo "YOUR_WALLET_ADDRESS_1" > scripts/allowlist.txt
echo "YOUR_WALLET_ADDRESS_2" >> scripts/allowlist.txt
# ... add more addresses
```

### 2. Generate Merkle Tree

```bash
# Generate Merkle tree and proofs
npx hardhat run scripts/generateAllowlist.js
```

This creates:
- `output/allowlist.json` - Complete allowlist data
- `output/allowlistProofs.json` - Proof lookup for frontend
- `scripts/allowlist.txt` - Address list (if not exists)

### 3. Deploy Contract

```bash
# Deploy the updated contract with allowlist functionality
npx hardhat run scripts/deploy.js --network sepolia
```

### 4. Setup Allowlist on Contract

```bash
# Set merkle root and configure mint phases
npx hardhat run scripts/setupAllowlist.js --network sepolia
```

### 5. Upload Frontend Files

Copy the generated files to your frontend:
- `output/allowlistProofs.json` → `frontend/allowlistProofs.json`

### 6. Update Frontend Configuration

Update `frontend/app.js`:
```javascript
const CONTRACT_ADDRESS = "YOUR_DEPLOYED_CONTRACT_ADDRESS";
```

## Usage

### Allowlist Phase

1. **Open allowlist minting only**:
```bash
npx hardhat run scripts/setupAllowlist.js setup --network sepolia
```

2. **Allowlist members can mint**:
   - Connect wallet to frontend
   - If allowlisted, shows "✅ Allowlisted" status
   - Can mint up to 2 NFTs at 0.01 ETH each
   - Frontend automatically uses correct proof

### Public Phase

1. **Open public minting**:
```bash
npx hardhat run scripts/setupAllowlist.js public --network sepolia
```

2. **Anyone can mint**:
   - Public price: 0.015 ETH
   - Standard mint limits apply

### Both Phases

```bash
# Open both allowlist and public minting
npx hardhat run scripts/setupAllowlist.js both --network sepolia
```

### Close All Minting

```bash
# Close all minting phases
npx hardhat run scripts/setupAllowlist.js close --network sepolia
```

## Scripts Reference

### generateAllowlist.js
Generates Merkle tree from allowlist addresses.

**Usage**:
```bash
npx hardhat run scripts/generateAllowlist.js
```

**Features**:
- Loads addresses from `scripts/allowlist.txt`
- Creates sample allowlist if file doesn't exist
- Generates Merkle tree and proofs
- Saves results to `output/` directory
- Verifies proofs for testing

### setupAllowlist.js
Configures allowlist on deployed contract.

**Usage**:
```bash
# Setup allowlist (set root, open allowlist mint)
npx hardhat run scripts/setupAllowlist.js setup --network sepolia

# Open public mint only
npx hardhat run scripts/setupAllowlist.js public --network sepolia

# Open both phases
npx hardhat run scripts/setupAllowlist.js both --network sepolia

# Close all minting
npx hardhat run scripts/setupAllowlist.js close --network sepolia
```

## Contract Functions

### Owner Functions
```solidity
// Set Merkle root for allowlist
function setAllowlistMerkleRoot(bytes32 _merkleRoot) external onlyOwner

// Set mint phases (allowlist, public)
function setMintPhases(bool _allowlistOpen, bool _publicOpen) external onlyOwner

// Set mint prices
function setMintPrices(uint256 _allowlistPrice, uint256 _publicPrice) external onlyOwner
```

### Public Functions
```solidity
// Verify allowlist membership
function isAllowlisted(address _address, bytes32[] calldata _proof) public view returns (bool)

// Allowlist minting
function allowlistMint(uint256 amount, bytes32[] calldata proof) external payable

// Public minting
function mint(uint256 amount) external payable
```

### View Functions
```solidity
// Check mint phases
function allowlistMintOpen() public view returns (bool)
function publicMintOpen() public view returns (bool)

// Check prices
function allowlistMintPrice() public view returns (uint256)
function publicMintPrice() public view returns (uint256)

// Check allowlist usage
function allowlistMinted(address) public view returns (uint256)
function MAX_ALLOWLIST_MINTS() public view returns (uint256)
```

## Frontend Integration

### Automatic Allowlist Detection
The frontend automatically:
1. Loads `allowlistProofs.json` on wallet connection
2. Checks if connected address has a proof
3. Verifies proof on-chain
4. Updates UI to show allowlist status
5. Uses correct minting function and price

### User Experience
- **Allowlisted users**: See "✅ Allowlisted" status, can mint at discount
- **Non-allowlisted users**: See "❌ Not Allowlisted" status, must wait for public phase
- **Dynamic pricing**: Price display updates based on allowlist status
- **Automatic proof handling**: No manual proof entry required

## Security Considerations

### Merkle Tree Security
- **Deterministic**: Same addresses always produce same root
- **Tamper-proof**: Cannot modify allowlist without changing root
- **Verifiable**: Anyone can verify proofs independently

### Contract Security
- **Owner-only functions**: Only owner can set root and phases
- **Proof verification**: On-chain verification prevents spoofing
- **Mint limits**: Enforced per-address limits
- **Price validation**: Prevents over/under payment

### Frontend Security
- **Proof validation**: Verifies proofs on-chain before minting
- **Network validation**: Ensures correct network
- **Transaction preview**: Shows exact transaction details
- **Error handling**: Graceful handling of all error cases

## Troubleshooting

### Common Issues

1. **"Not on allowlist" error**:
   - Check address is in `allowlist.txt`
   - Regenerate Merkle tree
   - Verify proof file is uploaded to frontend

2. **"Exceeds allowlist limit" error**:
   - Check `allowlistMinted` mapping
   - Allowlist limit is 2 NFTs per address

3. **"Minting not open" error**:
   - Check current mint phases
   - Use `setupAllowlist.js` to open appropriate phase

4. **Frontend not showing allowlist status**:
   - Check `allowlistProofs.json` is in frontend directory
   - Verify file is accessible via HTTP
   - Check browser console for errors

### Debugging Commands

```bash
# Check contract state
npx hardhat run scripts/checkContractState.js --network sepolia

# Verify allowlist on contract
npx hardhat console --network sepolia
> const contract = await ethers.getContractAt("Statix", "CONTRACT_ADDRESS")
> await contract.allowlistMintOpen()
> await contract.publicMintOpen()
> await contract.allowlistMintPrice()
> await contract.publicMintPrice()
```

## Best Practices

1. **Test thoroughly** on testnet before mainnet
2. **Keep allowlist.txt secure** - it's the source of truth
3. **Backup generated files** - proofs are needed for minting
4. **Monitor gas costs** - Merkle verification has gas costs
5. **Plan phase transitions** - coordinate allowlist → public transition
6. **Communicate clearly** - inform users about allowlist status and phases

## Example Workflow

1. **Preparation**:
   ```bash
   # Create allowlist
   echo "0x123..." > scripts/allowlist.txt
   npx hardhat run scripts/generateAllowlist.js
   ```

2. **Deployment**:
   ```bash
   npx hardhat run scripts/deploy.js --network sepolia
   npx hardhat run scripts/setupAllowlist.js setup --network sepolia
   ```

3. **Allowlist Phase**:
   - Allowlist members mint at 0.01 ETH
   - Monitor allowlist usage
   - Communicate phase end

4. **Public Phase**:
   ```bash
   npx hardhat run scripts/setupAllowlist.js public --network sepolia
   ```
   - Anyone can mint at 0.015 ETH
   - Continue until sold out

This system provides a secure, efficient, and user-friendly way to manage allowlist minting for your NFT collection. 