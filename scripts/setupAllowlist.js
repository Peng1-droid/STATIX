const { ethers } = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔧 Setting up allowlist...");
  
  // Read deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync("output/deploymentInfo.json", "utf8"));
  const contractAddress = deploymentInfo.contract;
  
  // Read allowlist data
  const allowlistData = JSON.parse(fs.readFileSync("output/allowlist.json", "utf8"));
  const merkleRoot = allowlistData.merkleRoot;
  
  console.log(`📋 Contract address: ${contractAddress}`);
  console.log(`🌳 Merkle root: ${merkleRoot}`);
  console.log(`👥 Total addresses: ${allowlistData.totalAddresses}`);
  
  // Get contract
  const Statix = await ethers.getContractFactory("Statix");
  const contract = Statix.attach(contractAddress);
  
  // Set Merkle root
  console.log("\n🔧 Setting Merkle root...");
  const setMerkleRootTx = await contract.setMerkleRoot(merkleRoot);
  await setMerkleRootTx.wait();
  console.log("✅ Merkle root set successfully");
  
  // Enable allowlist minting
  console.log("\n🔧 Enabling allowlist minting...");
  const enableAllowlistTx = await contract.setAllowlistMintOpen(true);
  await enableAllowlistTx.wait();
  console.log("✅ Allowlist minting enabled");
  
  // Verify setup
  console.log("\n🔍 Verifying setup...");
  const currentMerkleRoot = await contract.merkleRoot();
  const allowlistOpen = await contract.allowlistMintOpen();
  
  console.log(`✅ Current Merkle root: ${currentMerkleRoot}`);
  console.log(`✅ Allowlist mint open: ${allowlistOpen}`);
  
  console.log("\n🎉 Allowlist setup completed!");
  console.log("📝 You can now mint using allowlistMint function with your proof");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  }); 