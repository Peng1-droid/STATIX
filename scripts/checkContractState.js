const { ethers } = require("hardhat");

async function checkContractState() {
    console.log("🔍 Checking contract state...");
    
    if (!process.env.CONTRACT_ADDRESS) {
        console.error("❌ CONTRACT_ADDRESS environment variable not set");
        console.log("💡 Set it with: export CONTRACT_ADDRESS=0x...");
        return;
    }
    
    console.log(`📋 Contract address: ${process.env.CONTRACT_ADDRESS}`);
    
    try {
        // Get the deployed contract
        const Statix = await ethers.getContractFactory("Statix");
        const contract = await Statix.attach(process.env.CONTRACT_ADDRESS);
        console.log("✅ Contract factory created successfully");
        
        // Test basic contract functions
        console.log("\n🔍 Testing basic contract functions...");
        
        // Try to get owner
        try {
            const owner = await contract.owner();
            console.log(`✅ Owner: ${owner}`);
        } catch (error) {
            console.log(`⚠️  Could not get owner: ${error.message}`);
        }
        
        // Try to get total supply
        try {
            const totalSupply = await contract.totalSupply();
            console.log(`✅ Total supply: ${totalSupply}`);
        } catch (error) {
            console.log(`⚠️  Could not get total supply: ${error.message}`);
        }
        
        // Try to get 1/1 count
        try {
            const oneOfOneCount = await contract.getOneOfOneCount();
            console.log(`✅ 1/1 count: ${oneOfOneCount}`);
        } catch (error) {
            console.log(`⚠️  Could not get 1/1 count: ${error.message}`);
        }
        
        // Try to get max supply
        try {
            const maxSupply = await contract.MAX_SUPPLY();
            console.log(`✅ Max supply: ${maxSupply}`);
        } catch (error) {
            console.log(`⚠️  Could not get max supply: ${error.message}`);
        }
        
        // Try to get mint price
        try {
            const mintPrice = await contract.publicMintPrice();
            console.log(`✅ Public mint price: ${ethers.formatEther(mintPrice)} ETH`);
        } catch (error) {
            console.log(`⚠️  Could not get public mint price: ${error.message}`);
        }
        
        // Try to get allowlist mint price
        try {
            const allowlistPrice = await contract.allowlistMintPrice();
            console.log(`✅ Allowlist mint price: ${ethers.formatEther(allowlistPrice)} ETH`);
        } catch (error) {
            console.log(`⚠️  Could not get allowlist mint price: ${error.message}`);
        }
        
        // Try to get mint status
        try {
            const publicMintOpen = await contract.publicMintOpen();
            console.log(`✅ Public mint open: ${publicMintOpen}`);
        } catch (error) {
            console.log(`⚠️  Could not get public mint status: ${error.message}`);
        }
        
        try {
            const allowlistMintOpen = await contract.allowlistMintOpen();
            console.log(`✅ Allowlist mint open: ${allowlistMintOpen}`);
        } catch (error) {
            console.log(`⚠️  Could not get allowlist mint status: ${error.message}`);
        }
        
        // Check if contract is paused
        try {
            const paused = await contract.paused();
            console.log(`✅ Contract paused: ${paused}`);
        } catch (error) {
            console.log(`⚠️  Could not get paused status: ${error.message}`);
        }
        
        // Test if we can call mint function (this should fail if not owner, but we can test the function exists)
        console.log("\n🔍 Testing mint function signature...");
        try {
            const mintFragment = contract.interface.getFunction('mint');
            console.log(`✅ Mint function found: ${mintFragment.name}`);
            console.log(`   Parameters: ${mintFragment.inputs.map(input => `${input.type} ${input.name}`).join(', ')}`);
        } catch (error) {
            console.log(`❌ Mint function not found: ${error.message}`);
        }
        
        // Test if we can call allowlistMint function
        try {
            const allowlistMintFragment = contract.interface.getFunction('allowlistMint');
            console.log(`✅ AllowlistMint function found: ${allowlistMintFragment.name}`);
            console.log(`   Parameters: ${allowlistMintFragment.inputs.map(input => `${input.type} ${input.name}`).join(', ')}`);
        } catch (error) {
            console.log(`❌ AllowlistMint function not found: ${error.message}`);
        }
        
        console.log("\n✅ Contract state check completed!");
        
    } catch (error) {
        console.error("❌ Contract state check failed:", error.message);
        console.log("\n💡 This might indicate:");
        console.log("   - Contract not fully deployed");
        console.log("   - Wrong contract address");
        console.log("   - Contract interface mismatch");
        console.log("   - Network issues");
    }
}

// Run the script
if (require.main === module) {
    checkContractState();
}

module.exports = { checkContractState }; 
checkContractState(); 