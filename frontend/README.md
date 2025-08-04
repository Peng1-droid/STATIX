# Statix NFT Minting dApp

A simple, beautiful dApp for minting Statix NFTs directly from your browser.

## Features

- ✅ **Wallet Connection** - Connect with MetaMask or any Web3 wallet
- ✅ **Real-time Stats** - See minted count and remaining supply
- ✅ **Amount Selection** - Choose how many NFTs to mint (1-20)
- ✅ **Price Calculation** - Automatic price calculation in ETH
- ✅ **Transaction Status** - Real-time transaction feedback
- ✅ **Responsive Design** - Works on desktop and mobile
- ✅ **Error Handling** - Clear error messages for common issues

## Setup Instructions

### 1. Deploy Your Contract
First, deploy your Statix contract to mainnet and get the contract address.

### 2. Update Contract Address
In `app.js`, replace `YOUR_DEPLOYED_CONTRACT_ADDRESS` with your actual contract address:

```javascript
const CONTRACT_ADDRESS = "0x1234567890abcdef..."; // Your contract address
```

### 3. Host the dApp
You can host this dApp on any static hosting service:

- **GitHub Pages** (Free)
- **Netlify** (Free)
- **Vercel** (Free)
- **AWS S3** (Low cost)
- **Your own server**

### 4. Test the dApp
1. Open the hosted dApp in your browser
2. Connect your MetaMask wallet
3. Select the amount you want to mint
4. Click "Mint Now" and confirm the transaction

## File Structure

```
frontend/
├── index.html      # Main HTML file with styling
├── app.js          # JavaScript logic for minting
└── README.md       # This file
```

## Customization

### Styling
The dApp uses CSS for styling. You can customize:
- Colors in the CSS variables
- Layout and spacing
- Fonts and typography
- Button styles and animations

### Functionality
You can add features like:
- **Whitelist checking** - Check if user is whitelisted
- **Countdown timer** - Show time until mint opens
- **NFT preview** - Show example NFTs
- **Social links** - Twitter, Discord, etc.
- **Transaction history** - Show user's previous mints

## Security Features

- ✅ **Client-side validation** - Checks limits before sending transaction
- ✅ **Error handling** - Clear messages for failed transactions
- ✅ **Gas estimation** - Users can adjust gas if needed
- ✅ **Transaction confirmation** - Users must confirm in their wallet

## Browser Support

- ✅ Chrome/Chromium (with MetaMask)
- ✅ Firefox (with MetaMask)
- ✅ Safari (with MetaMask)
- ✅ Edge (with MetaMask)
- ✅ Mobile browsers (with WalletConnect)

## Troubleshooting

### Common Issues

1. **"Please install MetaMask"**
   - User needs to install MetaMask extension

2. **"Insufficient ETH balance"**
   - User needs more ETH for minting + gas fees

3. **"Transaction was rejected"**
   - User cancelled the transaction in MetaMask

4. **"Minting is not open yet"**
   - Contract owner hasn't opened minting yet

### Development Tips

- Use browser dev tools to debug JavaScript
- Check MetaMask console for transaction errors
- Test on testnet first before mainnet
- Use a smaller mint amount for testing

## Deployment Checklist

Before going live:

- [ ] Contract deployed to mainnet
- [ ] Contract address updated in `app.js`
- [ ] All traits uploaded to contract
- [ ] Minting opened (`setMintStatus(true)`)
- [ ] dApp tested on testnet
- [ ] dApp hosted and accessible
- [ ] MetaMask connection tested
- [ ] Transaction flow tested
- [ ] Error handling tested

## Support

If you need help:
1. Check the browser console for errors
2. Verify your contract address is correct
3. Ensure MetaMask is connected to mainnet
4. Make sure you have enough ETH for minting + gas

---

**Good luck with your NFT launch! 🚀** 