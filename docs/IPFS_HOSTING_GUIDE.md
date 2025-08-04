# 🌐 IPFS Hosting Guide for Statix NFT Mint

## Overview

This guide explains how to host your allowlist JSON on IPFS and use it with the fully self-contained `mint.html` template.

## 📋 What You Get

✅ **Fully working mint.html template** - No backend required  
✅ **JS logic for reading Merkle proof from IPFS** - Automatic proof loading  
✅ **IPFS-hosting instructions** - Step-by-step guide  
✅ **Wallet-only interface** - MetaMask integration  

## 🚀 Quick Start

### 1. Generate Allowlist JSON
```bash
# Generate your allowlist and proofs
node scripts/generateAllowlist.js

# Prepare JSON for IPFS
node scripts/prepare-ipfs-json.js
```

### 2. Upload to IPFS
```bash
# Option A: Web Interface
# Go to YOUR_IPFS_GATEWAY and upload output/ipfs-allowlist.json

# Option B: Command Line (if you have IPFS CLI)
ipfs add output/ipfs-allowlist.json
```

### 3. Update mint.html
```javascript
// Replace in mint.html
const PROOF_CID = 'YOUR_IPFS_CID_HERE'; // e.g., 'QmX...'
```

### 4. Host mint.html
```bash
# Upload mint.html to any web server
# No backend required!
```

## 📁 File Structure

```
statix/
├── frontend/
│   └── mint.html              # Main minting interface
├── scripts/
│   ├── generateAllowlist.js   # Generate allowlist + proofs
│   └── prepare-ipfs-json.js   # Prepare JSON for IPFS
└── output/
    ├── allowlist.txt          # Raw allowlist addresses
    ├── allowlistProofs.json   # Merkle proofs
    └── ipfs-allowlist.json    # IPFS-ready JSON
```

## 🔧 Detailed Steps

### Step 1: Generate Allowlist Data

First, ensure you have your allowlist data:

```bash
# Generate allowlist and proofs
node scripts/generateAllowlist.js
```

This creates:
- `scripts/allowlist.txt` - List of allowlist addresses
- `output/allowlistProofs.json` - Merkle proofs for each address

### Step 2: Prepare IPFS JSON

Create a script to prepare the JSON for IPFS:

```javascript
// scripts/prepare-ipfs-json.js
const fs = require('fs');
const path = require('path');

async function prepareIPFSJson() {
    // Load allowlist data
    const addresses = fs.readFileSync('scripts/allowlist.txt', 'utf8')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);

    const proofsData = JSON.parse(fs.readFileSync('output/allowlistProofs.json', 'utf8'));

    // Create IPFS-ready JSON
    const ipfsJson = {
        merkleRoot: proofsData.merkleRoot,
        addresses: addresses,
        proofs: proofsData.proofs,
        metadata: {
            totalAddresses: addresses.length,
            generatedAt: new Date().toISOString(),
            version: "1.0",
            description: "Statix NFT Allowlist",
            contract: "0xA5C12F2559DBA307DDc21f07C71F6E79c7eC93cF"
        }
    };

    // Save to output
    fs.writeFileSync('output/ipfs-allowlist.json', JSON.stringify(ipfsJson, null, 2));
    console.log('✅ IPFS JSON prepared!');
}

prepareIPFSJson();
```

Run it:
```bash
node scripts/prepare-ipfs-json.js
```

### Step 3: Upload to IPFS

#### Option A: Web Interface (Recommended)

1. Go to [IPFS Web Interface](YOUR_IPFS_GATEWAY)
2. Click "Upload" 
3. Select `output/ipfs-allowlist.json`
4. Copy the CID (hash) that appears
5. The CID will look like: `QmX...`

#### Option B: Command Line

If you have IPFS CLI installed:
```bash
ipfs add output/ipfs-allowlist.json
```

### Step 4: Update mint.html

Edit `frontend/mint.html` and replace the CID:

```javascript
// Replace this line in mint.html
const PROOF_CID = 'YOUR_IPFS_CID_HERE';

// With your actual CID
const PROOF_CID = 'QmX...'; // Your actual IPFS CID
```

### Step 5: Host mint.html

Upload `mint.html` to any web server:

- **GitHub Pages**: Free hosting
- **Netlify**: Free hosting with drag & drop
- **Vercel**: Free hosting
- **Your own server**: Any web server

## 🌐 Alternative: Arweave Hosting

If you prefer Arweave (permanent storage):

### 1. Upload to Arweave
```bash
# Use Arweave CLI or web interface
# Go to https://arweave.org/ and upload ipfs-allowlist.json
```

### 2. Update mint.html
```javascript
// Use Arweave ID instead of IPFS CID
const PROOF_ARWEAVE_ID = 'YOUR_ARWEAVE_ID_HERE';
```

## 🔍 How It Works

### 1. Proof Loading
```javascript
// mint.html automatically loads proofs from IPFS
async function loadProofsFromIPFS() {
    const proofUrl = IPFS_GATEWAY + PROOF_CID;
    const response = await fetch(proofUrl);
    allowlistData = await response.json();
}
```

### 2. Allowlist Checking
```javascript
// Check if user's address is in allowlist
const isInAllowlist = allowlistData.addresses.some(addr => 
    addr.toLowerCase() === userAddress.toLowerCase()
);
```

### 3. Proof Retrieval
```javascript
// Get proof for user's address
const proofData = allowlistData.proofs[userAddress.toLowerCase()];
await contract.allowlistMint(amount, proofData.proof, { value });
```

## 🛡️ Security Features

### Built-in Security
- ✅ **Contract validation** - Verifies merkle root against contract
- ✅ **Address validation** - Checks if user is in allowlist
- ✅ **Proof validation** - Ensures proof is valid for user's address
- ✅ **Network validation** - Confirms correct network
- ✅ **User confirmation** - Requires user to confirm transactions

### IPFS Benefits
- ✅ **Decentralized** - No single point of failure
- ✅ **Immutable** - Data cannot be changed once uploaded
- ✅ **Censorship resistant** - Cannot be taken down
- ✅ **Fast** - Distributed network for quick access

## 📊 JSON Structure

The IPFS JSON has this structure:

```json
{
  "merkleRoot": "0xbcf302208b42553f1f843f82238ec9a28aaebdbce49fdf2b0b6689358f937c67",
  "addresses": [
    "0x1111111111111111111111111111111111111111",
    "0x2222222222222222222222222222222222222222"
  ],
  "proofs": {
    "0x1111111111111111111111111111111111111111": {
      "proof": ["0xabc...", "0xdef..."],
      "leaf": "0x..."
    }
  },
  "metadata": {
    "totalAddresses": 100000,
    "generatedAt": "2024-01-01T00:00:00.000Z",
    "version": "1.0",
    "description": "Statix NFT Allowlist",
    "contract": "0xA5C12F2559DBA307DDc21f07C71F6E79c7eC93cF"
  }
}
```

## 🚨 Important Notes

### CID Management
- **Keep CID secure** - Don't share until minting starts
- **Test thoroughly** - Verify CID works before launch
- **Backup CID** - Store CID safely for reference

### File Size Considerations
- **100k addresses**: ~5MB JSON file
- **IPFS loading**: Usually 1-3 seconds
- **Fallback options**: Consider multiple gateways

### Gateway Options
```javascript
// Multiple IPFS gateways for redundancy
const IPFS_GATEWAYS = [
    'YOUR_IPFS_GATEWAY_1',
'YOUR_IPFS_GATEWAY_2', 
'YOUR_IPFS_GATEWAY_3',
'YOUR_IPFS_GATEWAY_4'
];
```

## 🎯 Testing Checklist

Before launching:

- [ ] **Generate allowlist** - Run `generateAllowlist.js`
- [ ] **Prepare IPFS JSON** - Run `prepare-ipfs-json.js`
- [ ] **Upload to IPFS** - Get CID from IPFS
- [ ] **Update mint.html** - Replace `PROOF_CID`
- [ ] **Test allowlist minting** - Verify proofs work
- [ ] **Test public minting** - Verify public mint works
- [ ] **Test wallet connection** - MetaMask integration
- [ ] **Test network switching** - Handle wrong network
- [ ] **Test error handling** - Invalid amounts, insufficient funds
- [ ] **Test mobile compatibility** - Responsive design

## 🔧 Troubleshooting

### Common Issues

**1. IPFS JSON not loading**
```javascript
// Check CID is correct
console.log('Loading from:', IPFS_GATEWAY + PROOF_CID);

// Try different gateway
const response = await fetch('YOUR_IPFS_GATEWAY' + PROOF_CID);
```

**2. Proof validation failing**
```javascript
// Verify merkle root matches contract
const contractRoot = await contract.allowlistMerkleRoot();
console.log('Contract root:', contractRoot);
console.log('JSON root:', allowlistData.merkleRoot);
```

**3. Address not found**
```javascript
// Check address normalization
const normalizedAddress = userAddress.toLowerCase();
console.log('Looking for:', normalizedAddress);
console.log('Available addresses:', allowlistData.addresses.length);
```

## 📈 Performance Optimization

### For Large Allowlists
- **Compress JSON** - Use gzip compression
- **Multiple gateways** - Redundant IPFS gateways
- **CDN caching** - Cache IPFS content
- **Progressive loading** - Load proofs on demand

### File Size Reduction
```javascript
// Remove unnecessary whitespace
const compactJson = JSON.stringify(ipfsJson);

// Or use compression
const compressed = require('gzip-js').zip(JSON.stringify(ipfsJson));
```

## 🎉 Launch Checklist

### Pre-Launch
- [ ] **Contract deployed** - Mainnet contract ready
- [ ] **Allowlist uploaded** - IPFS CID obtained
- [ ] **Frontend tested** - All functionality working
- [ ] **Security audited** - Code review completed
- [ ] **Backup prepared** - Multiple IPFS gateways

### Launch Day
- [ ] **Update CID** - Final allowlist CID in mint.html
- [ ] **Deploy frontend** - Upload mint.html to web server
- [ ] **Test live** - Verify everything works on mainnet
- [ ] **Monitor minting** - Watch for issues
- [ ] **Support ready** - Handle user questions

## 🔗 Useful Links

- **IPFS Web Interface**: YOUR_IPFS_GATEWAY
- **IPFS Gateway**: YOUR_IPFS_GATEWAY
- **Pinata Gateway**: YOUR_PINATA_GATEWAY
- **Cloudflare IPFS**: YOUR_CLOUDFLARE_GATEWAY
- **Arweave**: https://arweave.org/

## 📝 Conclusion

This approach gives you:
- ✅ **Zero backend costs** - No server required
- ✅ **Decentralized hosting** - IPFS is censorship-resistant
- ✅ **Simple deployment** - Just upload HTML file
- ✅ **Full functionality** - Allowlist + public minting
- ✅ **Security** - Built-in validation and checks

Perfect for NFT projects that want a simple, secure, and decentralized minting experience! 