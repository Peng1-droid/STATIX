# 🚀 Statix Testnet Deployment Plan

## 📋 Pre-Deployment Checklist

### ✅ Prerequisites
- [ ] Node.js and npm installed
- [ ] Hardhat configured for testnet (Sepolia/Goerli)
- [ ] Testnet ETH in deployment wallet
- [ ] All 1/1 and ghost trait files ready in `1of1/` and `ghost/` directories
- [ ] Regular trait files ready (background, torso, head layers)

## 🎯 Step-by-Step Implementation Plan

### Phase 1: Preparation & Validation

#### Step 1: Generate JSON Output
```bash
# Generate comprehensive JSON for 1/1 and ghost traits
npx hardhat run scripts/generateOneOfOneAndGhostJSON.js
```
**Expected Output:**
- ✅ `output/oneOfOneAndGhostTraits.json` - Comprehensive analysis
- ✅ `output/deploymentOneOfOnes.json` - Ready-to-deploy 1/1 traits (SSTORE2 chunked)
- ✅ `output/deploymentGhosts.json` - Ready-to-deploy ghost traits
- ✅ Size validation and format checks

#### Step 2: Verify Trait Counts
```bash
# Check that you have the expected number of traits
cat output/oneOfOneAndGhostTraits.json | grep -A 5 "totalOneOfOnes\|totalGhosts"
```
**Expected:**
- 1/1 traits: 14
- Ghost traits: 14
- All within size limits

#### Step 3: Prepare Regular Traits
```bash
# Run your existing trait preparation scripts
npx hardhat run scripts/prepareLayers.js
npx hardhat run scripts/prepareLayerTraits.js
```
**Expected Output:**
- ✅ Background traits prepared
- ✅ Torso traits prepared  
- ✅ Head traits prepared
- ✅ Rarity files generated

### Phase 2: Contract Compilation & Deployment

#### Step 4: Compile Contract
```bash
# Clean and compile the contract
npx hardhat clean
npx hardhat compile
```
**Expected Output:**
- ✅ Contract compiled successfully
- ✅ Artifacts generated in `artifacts/` directory
- ✅ No compilation errors or warnings
- ✅ Gas optimization warnings (if any) reviewed

#### Step 5: Deploy Contract
```bash
# Deploy contract (1/1s and ghosts uploaded separately)
npx hardhat run scripts/deployWithGeneratedJSON.js --network sepolia
```
**Expected Output:**
- ✅ Contract deployed to testnet
- ✅ Deployment info saved to `output/deploymentInfo.json`
- ⏳ 1/1 traits will be uploaded separately using SSTORE2 chunking
- ⏳ Ghost traits will be uploaded separately using SSTORE2 storage

#### Step 6: Verify Contract State
```bash
# Check contract state after deployment
npx hardhat run scripts/verifyContract.js --network sepolia
```
**Expected Checks:**
- ✅ Contract address valid
- ✅ 1/1 traits count: 0 (not uploaded yet)
- ✅ Ghost traits count: 0 (not uploaded yet)
- ✅ Total supply: 0

### Phase 3: Upload 1/1s and Ghosts

#### Step 7: Upload 1/1 Traits (SSTORE2 Chunking)
```bash
# Upload 1/1 traits using SSTORE2 chunking for large SVGs
npx hardhat run scripts/uploadAllOneOfOnesSSTORE2.js --network sepolia
```
**Expected Output:**
- ✅ 14 1/1 traits uploaded with SSTORE2 chunking
- ✅ Large SVGs split into optimal chunks
- ✅ Gas-efficient storage for complex artwork

#### Step 8: Initialize 1/1 Distribution System
```bash
# Initialize the 1/1 positioning system
npx hardhat run scripts/initializeShuffle.js --network sepolia
```
**Expected Output:**
- ✅ 1/1 distribution system initialized
- ✅ Deterministic probability-based positioning ready
- ✅ All 14 1/1s ready for distribution

#### Step 9: Upload Ghost Traits
```bash
# Upload ghost traits using SSTORE2 storage
npx hardhat run scripts/uploadGhosts.js --network sepolia
```
**Expected Output:**
- ✅ 14 ghost traits uploaded with SSTORE2 storage
- ✅ Ghosts associated with corresponding 1/1s
- ✅ Gas-efficient storage for ghost artwork

### Phase 4: Add Regular Traits

#### Step 10: Add Background Traits
```bash
# Add background layer traits using SSTORE2
npx hardhat run scripts/addTraits.js --network sepolia
```
**Expected Output:**
- ✅ Background traits uploaded
- ✅ SSTORE2 pointers stored
- ✅ Rarity values applied

#### Step 11: Add Torso Traits
```bash
# Add torso layer traits using SSTORE2
npx hardhat run scripts/addTraits.js --network sepolia
```
**Expected Output:**
- ✅ Torso traits uploaded
- ✅ SSTORE2 pointers stored
- ✅ Rarity values applied

#### Step 12: Add Head Traits
```bash
# Add head layer traits using SSTORE2
npx hardhat run scripts/addTraits.js --network sepolia
```
**Expected Output:**
- ✅ Head traits uploaded
- ✅ SSTORE2 pointers stored
- ✅ Rarity values applied

### Phase 5: Testing & Validation

#### Step 13: Test 1/1 Distribution
```bash
# Test the complete 1/1 distribution system
npx hardhat run scripts/testFisherYates.js --network sepolia
```
**Expected Output:**
- ✅ 1/1 distribution analysis
- ✅ Spacing between 1/1s
- ✅ Deterministic probability verification
- ✅ No patterns detected

#### Step 14: Test Individual Token Generation
```bash
# Test tokenURI generation for different token types
npx hardhat run scripts/testSVG.js --network sepolia
```
**Expected Output:**
- ✅ Regular token SVG generation
- ✅ 1/1 token SVG generation
- ✅ Ghost token SVG generation
- ✅ Proper layering for regular tokens

#### Step 15: Test Minting Process
```bash
# Test the complete minting process
npx hardhat run scripts/test-mint.js --network sepolia
```
**Expected Output:**
- ✅ Regular minting works
- ✅ 1/1 minting triggers ghost minting
- ✅ Ghost minting works
- ✅ Proper event emissions

### Phase 6: Full System Test

#### Step 16: Dev Mint All (Testnet Only)
```bash
# Mint all tokens to test complete distribution
npx hardhat run scripts/devMintAll.js --network sepolia
```
**Expected Output:**
- ✅ All 1513 tokens minted
- ✅ 14 1/1s distributed randomly
- ✅ Ghost tokens minted after 1/1s
- ✅ Regular tokens with layered traits

#### Step 17: Analyze Distribution
```bash
# Analyze the final distribution
npx hardhat run scripts/validate-rarity.js --network sepolia
```
**Expected Output:**
- ✅ 1/1 distribution analysis
- ✅ Trait rarity validation
- ✅ Ghost distribution analysis
- ✅ Overall collection statistics

#### Step 18: Test Public Minting
```bash
# Test public minting functionality
npx hardhat run scripts/mint.js --network sepolia
```
**Expected Output:**
- ✅ Mint status can be set
- ✅ Public minting works
- ✅ Payment handling works
- ✅ Refund mechanism works

## 🔍 Validation Checklist

### Contract State Validation
- [ ] Contract deployed successfully
- [ ] 1/1 traits uploaded (14 total, SSTORE2 chunked)
- [ ] 1/1 distribution system initialized
- [ ] Ghost traits uploaded (14 total, SSTORE2 storage)
- [ ] Regular traits added (all layers)
- [ ] Total supply: 0 (ready for minting)

### Functionality Validation
- [ ] 1/1 positioning uses deterministic probability
- [ ] Ghost minting triggers after 1/1s
- [ ] Regular trait layering works
- [ ] SVG generation is correct (including SSTORE2 chunked 1/1s)
- [ ] TokenURI returns valid JSON
- [ ] Events emit correctly

### Gas Optimization Validation
- [ ] 1/1 traits use SSTORE2 chunking
- [ ] Ghost traits use SSTORE2 storage
- [ ] Regular traits use SSTORE2 storage
- [ ] Gas costs are reasonable

## 🚨 Troubleshooting

### Common Issues & Solutions

#### Issue: "1/1 shuffle not initialized"
**Solution:** Run `initializeOneOfOneShuffle()` after uploading all 1/1 traits

#### Issue: "Trait image too large"
**Solution:** SSTORE2 chunking handles large SVGs automatically

#### Issue: "1/1 distribution failed"
**Solution:** Ensure all 1/1 traits are uploaded before initialization

#### Issue: "Ghost traits mismatch"
**Solution:** Verify ghost count matches 1/1 count

## 📊 Success Metrics

### Deployment Success
- ✅ Contract deployed without errors
- ✅ All traits added successfully
- ✅ Fisher-Yates shuffle initialized
- ✅ Gas costs within budget

### Testing Success
- ✅ 1/1s distributed using deterministic probability
- ✅ Ghost minting works correctly
- ✅ Regular trait layering works
- ✅ All token types generate correctly (including SSTORE2 chunked 1/1s)

### Performance Success
- ✅ TokenURI generation under 5 seconds
- ✅ Gas costs reasonable for operations
- ✅ No out-of-gas errors
- ✅ Proper error handling

## 🎯 Next Steps After Testnet

1. **Analyze Results**: Review all test outputs
2. **Optimize if Needed**: Adjust gas limits or trait sizes
3. **Prepare Mainnet**: Update configuration for mainnet
4. **Deploy Mainnet**: Follow same process on mainnet
5. **Launch**: Open minting to public

## 📝 Notes

- **Testnet ETH**: Ensure sufficient testnet ETH for deployment
- **Gas Limits**: Monitor gas usage during deployment
- **Backup**: Keep all generated JSON files for reference
- **Documentation**: Update this plan with any issues encountered

This plan ensures a thorough test of your SSTORE2 chunking and deterministic probability distribution system before mainnet deployment! 🎲✨ 