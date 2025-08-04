# 🚀 Statix Storage Optimization Strategy

## Overview

The Statix contract uses an optimized storage strategy that balances gas efficiency with functionality for different trait types:

- **1/1 Traits**: Direct storage in tokenURI (no SSTORE2)
- **Ghost Traits**: SSTORE2 storage for gas efficiency
- **Regular Traits**: SSTORE2 storage for gas efficiency

## 🎯 Storage Strategy Breakdown

### 1/1 Traits - Direct Storage
```solidity
struct OneOfOnePayload {
    string name;
    string image; // Base64 encoded image - stored directly in tokenURI
    bool isSvg;   // Flag to indicate if the image is SVG format
}
```

**Why Direct Storage?**
- ✅ **Immediate Access**: No SSTORE2 read operations needed
- ✅ **Simpler Logic**: Direct base64 encoding in tokenURI
- ✅ **Cost Effective**: Only 12 1/1s, so storage cost is minimal
- ✅ **Better UX**: Faster tokenURI generation for 1/1s

**Storage Method:**
- SVG: Stored as complete SVG string
- PNG/GIF: Stored as base64, wrapped in SVG in tokenURI

### Ghost Traits - SSTORE2 Storage
```solidity
struct GhostPayload {
    address image; // SSTORE2 pointer to PNG/GIF bytes (only for non-SVG)
    string name;
    string svgContent; // SVG content (only for SVG format)
    bool isSvg;   // Flag to indicate if the image is SVG format
}
```

**Why SSTORE2 Storage?**
- ✅ **Gas Efficient**: SSTORE2 is optimized for large data storage
- ✅ **Cost Effective**: Multiple ghosts per 1/1, so gas savings matter
- ✅ **Scalable**: Can handle many ghost traits efficiently

**Storage Method:**
- SVG: Stored as SVG content string (no SSTORE2 needed)
- PNG/GIF: Stored using SSTORE2, read during tokenURI generation

### Regular Traits - SSTORE2 Storage
```solidity
struct Trait {
    address image; // SSTORE2 pointer to PNG bytes
    string name;
}
```

**Why SSTORE2 Storage?**
- ✅ **Gas Efficient**: Many regular traits, so gas optimization is crucial
- ✅ **Standard Approach**: Proven method for large trait collections
- ✅ **Cost Effective**: Significant gas savings across many traits

## 📊 Gas Cost Comparison

| Trait Type | Storage Method | Gas Cost | Use Case |
|------------|----------------|----------|----------|
| 1/1 Traits | Direct | Low | 12 total, immediate access needed |
| Ghost Traits | SSTORE2 | Medium | Multiple per 1/1, efficient storage |
| Regular Traits | SSTORE2 | High | Many traits, maximum efficiency |

## 🔧 Implementation Details

### 1/1 Trait Storage
```solidity
function _buildSVG(StatixDNA memory dna) internal view returns (string memory) {
    if (dna.isOneOfOne) {
        OneOfOnePayload storage oneOfOneTrait = _oneOfOneTraits[dna.oneOfOneIndex];
        if (oneOfOneTrait.isSvg) {
            // Direct SVG return - no SSTORE2 needed
            return oneOfOneTrait.image;
        }
        // Direct base64 wrap - no SSTORE2 needed
        return string(abi.encodePacked(
            '<svg width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
            '<image href="data:image/png;base64,',
            oneOfOneTrait.image,
            '" x="0" y="0" width="100%" height="100%"/>',
            '</svg>'
        ));
    }
}
```

### Ghost Trait Storage
```solidity
if (dna.isGhost) {
    GhostPayload storage ghostTrait = _ghostTraits[dna.ghostOneOfOneIndex][0];
    if (ghostTrait.isSvg) {
        // Direct SVG return
        return ghostTrait.svgContent;
    }
    // SSTORE2 read for PNG/GIF
    bytes memory imageData = SSTORE2.read(ghostTrait.image);
    string memory mimeType = _isGif(imageData) ? "image/gif" : "image/png";
    return string(abi.encodePacked(
        '<svg width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">',
        '<image href="data:', mimeType, ';base64,',
        Base64.encode(imageData),
        '" x="0" y="0" width="100%" height="100%"/>',
        '</svg>'
    ));
}
```

## 🎲 Fisher-Yates Integration

The storage optimization works seamlessly with the Fisher-Yates shuffler:

1. **1/1 Positioning**: Completely unpredictable using Fisher-Yates
2. **Storage Access**: Optimized for each trait type
3. **Gas Efficiency**: Balanced approach for different trait categories

## 📋 Deployment Process

1. **Generate JSON**: `npx hardhat run scripts/generateOneOfOneAndGhostJSON.js`
2. **Deploy Contract**: `npx hardhat run scripts/deployWithGeneratedJSON.js`
3. **Add Regular Traits**: Use existing SSTORE2-based scripts
4. **Open Minting**: Set mint status and deploy

## ✅ Benefits

- **🎯 Optimized for Each Use Case**: Different storage strategies for different trait types
- **⚡ Gas Efficient**: SSTORE2 where it matters, direct storage where it's better
- **🔒 Unpredictable**: Fisher-Yates shuffler prevents 1/1 prediction
- **💰 Cost Effective**: Balanced approach minimizes overall gas costs
- **🚀 Fast Access**: 1/1s have immediate access without SSTORE2 reads

This storage strategy ensures that your Statix collection is both gas-efficient and completely unpredictable! 🎲✨ 