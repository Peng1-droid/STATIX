// Contract configuration
const CONTRACT_ADDRESS = "YOUR_DEPLOYED_CONTRACT_ADDRESS"; // Replace with your contract address
const CONTRACT_ABI = [
    "function mint(uint256 amount) external payable",
    "function totalSupply() external view returns (uint256)",
    "function isOpen() external view returns (bool)",
    "function PRICE() external view returns (uint256)",
    "function MAX_SUPPLY() external view returns (uint256)",
    "function minted(address) external view returns (uint256)",
    "function MAX_PER_WALLET() external view returns (uint256)",
    "function allowlistMint(uint256 amount, bytes32[] calldata proof) external payable",
    "function isAllowlisted(address _address, bytes32[] calldata _proof) public view returns (bool)",
    "function allowlistMintOpen() public view returns (bool)",
    "function publicMintOpen() public view returns (bool)",
    "function allowlistMintPrice() public view returns (uint256)",
    "function publicMintPrice() public view returns (uint256)",
    "function allowlistMinted(address) public view returns (uint256)",
    "function MAX_ALLOWLIST_MINTS() public view returns (uint256)"
];

// Security configuration
const SECURITY_CONFIG = {
    SHOW_CONTRACT_INFO: true,
    REQUIRE_CONFIRMATION: true,
    RATE_LIMIT_MS: 3000, // 3 seconds between transactions
    LARGE_MINT_THRESHOLD: 5 // Require extra confirmation for mints > 5
};

// Global variables
let provider;
let signer;
let contract;
let userAddress;
let mintAmount = 1;
let lastTransactionTime = 0;
const PRICE_PER_TOKEN = 0.015; // ETH
let isConnected = false;
let mintingInProgress = false;
let allowlistProof = null;
let isAllowlisted = false;

// Initialize the dApp
async function init() {
    try {
        // Check if MetaMask is installed
        if (typeof window.ethereum === 'undefined') {
            showStatus('Please install MetaMask to use this dApp', 'error');
            return;
        }

        // Request account access
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        
        // Set up provider and signer
        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        userAddress = await signer.getAddress();
        
        // Set up contract
        contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        
        // Show contract information for security
        if (SECURITY_CONFIG.SHOW_CONTRACT_INFO) {
            showContractInfo();
        }
        
        // Update UI
        updateStats();
        showConnectSection(false);
        
        // Listen for account changes
        window.ethereum.on('accountsChanged', handleAccountChange);
        
        showStatus('Wallet connected!', 'success');
        
    } catch (error) {
        console.error('Error initializing:', error);
        showStatus('Failed to connect wallet: ' + error.message, 'error');
    }
}

// Connect wallet button handler
async function connectWallet() {
    try {
        // Check if MetaMask is installed
        if (typeof window.ethereum === 'undefined') {
            showStatus('Please install MetaMask to use this dApp', 'error');
            return;
        }

        // Request account access
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        
        // Set up provider and signer
        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        userAddress = await signer.getAddress();
        isConnected = true;
        
        // Set up contract
        contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        
        // Check allowlist status
        await checkAllowlistStatus();

        // Show contract information for security
        if (SECURITY_CONFIG.SHOW_CONTRACT_INFO) {
            showContractInfo();
        }
        
        // Update UI
        updateUI();
        updateStats();
        
        // Listen for account changes
        window.ethereum.on('accountsChanged', handleAccountChange);
        
        showStatus('Wallet connected!', 'success');
        
    } catch (error) {
        console.error('Error connecting wallet:', error);
        showStatus('Failed to connect wallet: ' + error.message, 'error');
    }
}

// Handle account changes
async function handleAccountChange(accounts) {
    if (accounts.length === 0) {
        // User disconnected wallet
        showConnectSection(true);
        showStatus('Wallet disconnected', 'info');
    } else {
        // User switched accounts
        userAddress = accounts[0];
        signer = provider.getSigner();
        contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        updateStats();
        showStatus('Account changed', 'info');
    }
}

// Update minting statistics
async function updateStats() {
    try {
        const totalSupply = await contract.totalSupply();
        const maxSupply = await contract.MAX_SUPPLY();
        const remaining = maxSupply.sub(totalSupply);
        
        document.getElementById('minted').textContent = totalSupply.toString();
        document.getElementById('remaining').textContent = remaining.toString();
        
        // Update price display
        updatePriceDisplay();
        
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

// Update price display
function updatePriceDisplay() {
    const totalPrice = (mintAmount * PRICE_PER_TOKEN).toFixed(3);
    document.getElementById('total-price').textContent = totalPrice;
}

// Increase mint amount
function increaseAmount() {
    if (mintAmount < 20) { // MAX_PER_WALLET
        mintAmount++;
        document.getElementById('amount').textContent = mintAmount;
        updatePriceDisplay();
    }
}

// Decrease mint amount
function decreaseAmount() {
    if (mintAmount > 1) {
        mintAmount--;
        document.getElementById('amount').textContent = mintAmount;
        updatePriceDisplay();
    }
}

// Security functions
function showContractInfo() {
    const contractInfo = `
🔒 SECURITY INFO:
Contract Address: ${CONTRACT_ADDRESS}
Network: Ethereum Mainnet
Verify on Etherscan: https://etherscan.io/address/${CONTRACT_ADDRESS}

⚠️ Always verify the contract address before minting!
    `;
    console.log(contractInfo);
    showStatus('Contract info logged to console. Press F12 to view.', 'info');
}

function checkRateLimit() {
    const now = Date.now();
    if (now - lastTransactionTime < SECURITY_CONFIG.RATE_LIMIT_MS) {
        const waitTime = Math.ceil((SECURITY_CONFIG.RATE_LIMIT_MS - (now - lastTransactionTime)) / 1000);
        throw new Error(`Please wait ${waitTime} seconds before making another transaction`);
    }
    lastTransactionTime = now;
}

function validateTransaction(amount, price) {
    if (amount <= 0 || amount > 20) {
        throw new Error('Invalid mint amount');
    }
    const expectedPrice = amount * PRICE_PER_TOKEN;
    if (Math.abs(price - expectedPrice) > 0.001) {
        throw new Error('Price mismatch detected');
    }
}

function confirmLargeMint(amount) {
    if (amount > SECURITY_CONFIG.LARGE_MINT_THRESHOLD) {
        return confirm(`⚠️ You're about to mint ${amount} NFTs for ${(amount * PRICE_PER_TOKEN).toFixed(3)} ETH. Are you sure?`);
    }
    return true;
}

function previewTransaction(amount, price) {
    if (!SECURITY_CONFIG.REQUIRE_CONFIRMATION) return true;
    
    const preview = `
📋 TRANSACTION PREVIEW:
Amount: ${amount} NFT(s)
Price: ${price.toFixed(3)} ETH
Contract: ${CONTRACT_ADDRESS}
Network: Ethereum Mainnet

Do you want to proceed?
    `;
    return confirm(preview);
}

// Mint function
async function mint() {
    if (!isConnected || !contract || mintingInProgress) return;

    try {
        // Security checks
        checkRateLimit();
        validateTransaction(mintAmount, mintAmount * PRICE_PER_TOKEN);

        if (!confirmLargeMint(mintAmount)) {
            return;
        }

        let tx;
        let mintPrice;
        let totalPriceWei;

        // Check mint phases and prices
        const allowlistOpen = await contract.allowlistMintOpen();
        const publicOpen = await contract.publicMintOpen();
        const allowlistPrice = await contract.allowlistMintPrice();
        const publicPrice = await contract.publicMintPrice();

        if (allowlistOpen && isAllowlisted && allowlistProof) {
            // Allowlist mint
            const allowlistMinted = await contract.allowlistMinted(userAddress);
            const maxAllowlistMints = await contract.MAX_ALLOWLIST_MINTS();
            
            if (allowlistMinted.add(mintAmount).gt(maxAllowlistMints)) {
                showStatus(`Exceeds allowlist limit. You can mint ${maxAllowlistMints.sub(allowlistMinted)} more.`, 'error');
                return;
            }

            mintPrice = allowlistPrice.mul(mintAmount);
            totalPriceWei = mintPrice;
            
            if (!previewTransaction(mintAmount, ethers.utils.formatEther(mintPrice))) {
                return;
            }
            
            tx = await contract.allowlistMint(mintAmount, allowlistProof, {
                value: mintPrice
            });
            
            showStatus(`Allowlist mint initiated! Transaction: ${tx.hash}`, 'info');
        } else if (publicOpen) {
            // Public mint
            mintPrice = publicPrice.mul(mintAmount);
            totalPriceWei = mintPrice;
            
            if (!previewTransaction(mintAmount, ethers.utils.formatEther(mintPrice))) {
                return;
            }
            
            tx = await contract.mint(mintAmount, {
                value: mintPrice
            });
            
            showStatus(`Public mint initiated! Transaction: ${tx.hash}`, 'info');
        } else {
            showStatus('Minting is not currently open for your wallet.', 'error');
            return;
        }

        // Disable mint button
        const mintBtn = document.getElementById('mintButton');
        mintBtn.disabled = true;
        mintBtn.textContent = 'Minting...';
        mintingInProgress = true;

        // Wait for transaction confirmation
        const receipt = await tx.wait();
        
        showStatus(`Successfully minted ${mintAmount} NFT(s)! Transaction: ${receipt.transactionHash}`, 'success');
        
        // Update stats
        await updateStats();
        
        // Recheck allowlist status
        await checkAllowlistStatus();
        
        // Reset mint amount
        mintAmount = 1;
        document.getElementById('amount').textContent = mintAmount;
        updatePriceDisplay();
        
    } catch (error) {
        console.error('Minting error:', error);
        
        if (error.code === 4001) {
            showStatus('Transaction was rejected by user', 'error');
        } else if (error.message.includes('insufficient funds')) {
            showStatus('Insufficient ETH balance', 'error');
        } else if (error.message.includes('Exceeds max supply')) {
            showStatus('All NFTs have been minted!', 'error');
        } else if (error.message.includes('Please wait')) {
            showStatus(error.message, 'error');
        } else {
            showStatus('Minting failed: ' + error.message, 'error');
        }
    } finally {
        // Re-enable mint button
        const mintBtn = document.getElementById('mintButton');
        mintBtn.disabled = false;
        mintBtn.textContent = 'Mint Now';
        mintingInProgress = false;
    }
}

// Show/hide connect section
function showConnectSection(show) {
    document.getElementById('connect-section').style.display = show ? 'block' : 'none';
    document.getElementById('mint-section').style.display = show ? 'none' : 'block';
}

// Show status message
function showStatus(message, type) {
    const statusDiv = document.getElementById('status');
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            statusDiv.textContent = '';
            statusDiv.className = 'status';
        }, 5000);
    }
}

// Auto-initialize when page loads
window.addEventListener('load', () => {
    // Check if wallet is already connected
    if (typeof window.ethereum !== 'undefined' && window.ethereum.selectedAddress) {
        init();
    }
});

async function checkAllowlistStatus() {
    if (!isConnected || !contract) return;

    try {
        // Load allowlist proofs
        const response = await fetch('./allowlistProofs.json');
        if (response.ok) {
            const proofs = await response.json();
            const userProof = proofs[userAddress.toLowerCase()];
            
            if (userProof) {
                allowlistProof = userProof.proof;
                
                // Verify allowlist status on contract
                const isAllowlistedOnContract = await contract.isAllowlisted(userAddress, allowlistProof);
                isAllowlisted = isAllowlistedOnContract;
                
                console.log('Allowlist status:', isAllowlisted);
            } else {
                isAllowlisted = false;
                allowlistProof = null;
            }
        } else {
            isAllowlisted = false;
            allowlistProof = null;
        }
    } catch (error) {
        console.error('Error checking allowlist status:', error);
        isAllowlisted = false;
        allowlistProof = null;
    }
}

function updateMintButton() {
    const mintButton = document.getElementById('mintButton');
    
    if (!isConnected) {
        mintButton.textContent = 'Connect Wallet to Mint';
        mintButton.disabled = true;
    } else if (mintingInProgress) {
        mintButton.textContent = 'Minting...';
        mintButton.disabled = true;
    } else {
        mintButton.textContent = 'Mint Now';
        mintButton.disabled = false;
    }
}

function updateUI() {
    const connectSection = document.getElementById('connect-section');
    const walletInfo = document.getElementById('walletInfo');
    const mintSection = document.getElementById('mint-section');
    const allowlistStatus = document.getElementById('allowlistStatus');

    if (isConnected) {
        connectSection.style.display = 'none';
        walletInfo.style.display = 'block';
        mintSection.style.display = 'block';
        
        // Update wallet info
        document.getElementById('userAddress').textContent = userAddress;
        
        // Update allowlist status
        if (isAllowlisted) {
            allowlistStatus.textContent = '✅ Allowlisted';
            allowlistStatus.className = 'allowlist-status allowlisted';
        } else {
            allowlistStatus.textContent = '❌ Not Allowlisted';
            allowlistStatus.className = 'allowlist-status not-allowlisted';
        }
    } else {
        connectSection.style.display = 'block';
        walletInfo.style.display = 'none';
        mintSection.style.display = 'none';
        allowlistStatus.textContent = '';
        allowlistStatus.className = 'allowlist-status';
    }

    updateMintButton();
}

function showError(message) {
    showStatus(message, 'error');
}

function showSuccess(message) {
    showStatus(message, 'success');
}

// Listen for account changes
if (window.ethereum) {
    window.ethereum.on('accountsChanged', function (accounts) {
        if (accounts.length > 0) {
            connectWallet();
        } else {
            disconnectWallet();
        }
    });

    window.ethereum.on('chainChanged', function (chainId) {
        window.location.reload();
    });
}

function disconnectWallet() {
    isConnected = false;
    contract = null;
    signer = null;
    userAddress = null;
    allowlistProof = null;
    isAllowlisted = false;
    updateUI();
    showStatus('Wallet disconnected', 'info');
} 