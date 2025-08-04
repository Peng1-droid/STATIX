const { ethers } = require("hardhat");

async function main() {
    console.log("Deploying Statix single contract...");

    // Deploy the main contract
    console.log("Deploying StatixTest contract...");
    const Statix = await ethers.getContractFactory("Statix");
    const statix = await Statix.deploy("Statix", "STATIX");
    await statix.waitForDeployment();
    const statixAddress = await statix.getAddress();
    console.log("   Statix deployed to:", statixAddress);

    // Save deployment info
    const deploymentInfo = {
        contract: statixAddress,
        network: "sepolia",
        timestamp: new Date().toISOString()
    };

    const fs = require('fs');
    fs.writeFileSync(
        'output/deploymentInfo.json',
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log("\n✅ Deployment complete!");
    console.log("📄 Deployment info saved to: output/deploymentInfo.json");
    console.log("\n📋 Next steps:");
    console.log("1. Upload regular traits using:");
    console.log("   - statix.addTraits(layer, payload, traitRarities)");
    console.log("2. Upload 1/1 traits using:");
    console.log("   - statix.storeChunk(data) to store chunks");
    console.log("   - statix.addOneOfOneTraitSSTORE2(chunkPointers, name)");
    console.log("3. Upload ghost traits using:");
    console.log("   - statix.addGhostTraitsWithBytes(oneOfOneIndex, names, imageBytes, isSvg, svgContents)");
    console.log("4. Initialize the shuffle:");
    console.log("   - statix.initializeOneOfOneShuffle()");
    console.log("5. Set mint phases and prices:");
    console.log("   - statix.setMintPhases(allowlistOpen, publicOpen)");
    console.log("   - statix.setMintPrices(allowlistPrice, publicPrice)");
    console.log("6. Set allowlist Merkle root:");
    console.log("   - statix.setAllowlistMerkleRoot(merkleRoot)");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });