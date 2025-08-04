const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function initializeShuffle() {
    console.log("🎲 Initializing 1/1 shuffle system...");
    
    // Read deployment info
    const deploymentInfoPath = path.join(__dirname, '..', 'output', 'deploymentInfo.json');
    if (!fs.existsSync(deploymentInfoPath)) {
        throw new Error("❌ deploymentInfo.json not found. Please deploy the contract first.");
    }
    
    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentInfoPath, 'utf8'));
    const contractAddress = deploymentInfo.contract || deploymentInfo.contractAddress;
    
    if (!contractAddress) {
        throw new Error("❌ No contract address found in deploymentInfo.json");
    }
    
    // Get the deployed contract
    const Statix = await ethers.getContractFactory("Statix");
    const contract = await Statix.attach(contractAddress);
    console.log(`📋 Contract address: ${contractAddress}`);
    
    try {
        // Check current 1/1 count
        const oneOfOneCount = await contract.getOneOfOneCount();
        console.log(`📊 Current 1/1 count: ${oneOfOneCount}`);
        
        // Initialize the shuffle
        console.log("🎲 Calling initializeOneOfOneShuffle()...");
        const tx = await contract.initializeOneOfOneShuffle();
        const receipt = await tx.wait();
        
        console.log("✅ 1/1 shuffle initialized successfully!");
        console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
        
        // Check if shuffle is initialized
        // Note: You might need to add a getter function to check this
        
    } catch (error) {
        console.error("❌ ERROR initializing shuffle:", error.message);
        
        if (error.message.includes("Must add all 1/1 traits first")) {
            console.log("💡 Make sure all 1/1 traits are uploaded first");
        }
        
        if (error.message.includes("Already initialized")) {
            console.log("💡 Shuffle is already initialized");
        }
        
        if (error.message.includes("Cannot initialize after minting starts")) {
            console.log("💡 Cannot initialize after any tokens have been minted");
        }
    }
}

// Main execution
async function main() {
    try {
        await initializeShuffle();
    } catch (error) {
        console.error("❌ Script failed:", error);
        process.exit(1);
    }
}

// Run the script
if (require.main === module) {
    main();
}

module.exports = { initializeShuffle }; 