const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function uploadAllTraitsSmallBatches() {
    console.log("🎨 Uploading all traits with small batches and manual resume...");
    
    // Manual resume configuration - update these numbers based on what's already uploaded
    const RESUME_CONFIG = {
        background: 8,  // Change this to number of background traits already uploaded
        torso: 47,       // Change this to number of torso traits already uploaded  
        head: 32         // Change this to number of head traits already uploaded
    };
    
    console.log("📋 Resume configuration:");
    console.log(`   Background: ${RESUME_CONFIG.background} traits already uploaded`);
    console.log(`   Torso: ${RESUME_CONFIG.torso} traits already uploaded`);
    console.log(`   Head: ${RESUME_CONFIG.head} traits already uploaded`);
    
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
    
    // Define layers (0 = background, 1 = torso, 2 = head)
    const layers = [
        { name: 'background', index: 0, file: 'layers/background.json', resumeCount: RESUME_CONFIG.background },
        { name: 'torso', index: 1, file: 'layers/torso.json', resumeCount: RESUME_CONFIG.torso },
        { name: 'head', index: 2, file: 'layers/head.json', resumeCount: RESUME_CONFIG.head }
    ];
    
    const BATCH_SIZE = 2; // Very small batches to avoid WriteError
    const MAX_TRAIT_SIZE = 24575; // SSTORE2 limit
    
    for (const layer of layers) {
        console.log(`\n📁 Processing ${layer.name} layer (index ${layer.index})...`);
        
        const jsonPath = path.join(__dirname, '..', layer.file);
        
        if (!fs.existsSync(jsonPath)) {
            console.log(`   ❌ JSON file not found: ${layer.file}`);
            continue;
        }
        
        // Read and parse JSON file
        const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        console.log(`   Found ${jsonData.length} traits in ${layer.file}`);
        
        // Use manual resume count instead of querying logs
        const contractTraitCount = layer.resumeCount;
        console.log(`   🔍 Manual resume: ${contractTraitCount} traits already uploaded for ${layer.name} layer`);
        console.log(`   📍 Contract trait index will start at: ${contractTraitCount}`);
        
        // Skip the first contractTraitCount traits and process the rest
        const traitsToUpload = jsonData.slice(contractTraitCount);
        console.log(`   📤 Will upload ${traitsToUpload.length} new traits (skipping first ${contractTraitCount})`);
        
        if (traitsToUpload.length === 0) {
            console.log(`   ✅ All traits already uploaded for ${layer.name}`);
            continue;
        }
        
        // Prepare all traits
        const allTraits = [];
        const skippedTraits = [];
        
        for (let i = 0; i < traitsToUpload.length; i++) {
            const trait = traitsToUpload[i];
            
            try {
                // Decode base64 PNG to bytes
                const base64Data = trait.image;
                const pngBytes = Buffer.from(base64Data, 'base64');
                
                // Check size limit
                if (pngBytes.length > MAX_TRAIT_SIZE) {
                    console.log(`   ⚠️  Skipping ${trait.name}: ${pngBytes.length} bytes > ${MAX_TRAIT_SIZE}`);
                    skippedTraits.push(trait.name);
                    continue;
                }
                
                allTraits.push({
                    name: trait.name,
                    image: pngBytes,
                    rarity: trait.rarity || 1,
                    contractIndex: contractTraitCount + i // Track the contract index this trait will have
                });
                
                console.log(`   📄 Prepared: ${trait.name} (${pngBytes.length} bytes, rarity: ${trait.rarity || 1}, contract index: ${contractTraitCount + i})`);
                
            } catch (error) {
                console.error(`   ❌ ERROR processing ${trait.name}:`, error.message);
                skippedTraits.push(trait.name);
            }
        }
        
        // Report on skipped traits
        if (skippedTraits.length > 0) {
            console.log(`\n   ⏭️  Skipped ${skippedTraits.length} existing/large traits:`);
            skippedTraits.forEach(name => console.log(`      - ${name}`));
        }
        
        if (allTraits.length === 0) {
            console.log(`   ✅ All traits already uploaded for ${layer.name}`);
            continue;
        }
        
        console.log(`\n   📤 Uploading ${allTraits.length} new traits in batches of ${BATCH_SIZE}...`);
        
        // Track results
        let successfulBatches = 0;
        let failedBatches = 0;
        let failedTraits = [];
        
        // Upload in small batches
        for (let i = 0; i < allTraits.length; i += BATCH_SIZE) {
            const batch = allTraits.slice(i, i + BATCH_SIZE);
            const batchRarities = batch.map(trait => trait.rarity);
            
            console.log(`   📤 Uploading batch ${Math.floor(i/BATCH_SIZE) + 1}/${Math.ceil(allTraits.length/BATCH_SIZE)} (${batch.length} traits)...`);
            
            try {
                // Prepare payload for contract
                const payload = batch.map(trait => ({
                    name: trait.name,
                    image: trait.image
                }));
                
                const tx = await contract.addTraits(
                    layer.index,
                    payload,
                    batchRarities
                );
                
                const receipt = await tx.wait();
                console.log(`   ✅ Batch uploaded successfully!`);
                console.log(`      Gas used: ${receipt.gasUsed.toString()}`);
                
                // Parse events to see which traits succeeded/failed
                for (const log of receipt.logs) {
                    try {
                        const parsed = contract.interface.parseLog(log);
                        
                        if (parsed.name === 'TraitAdded') {
                            console.log(`      ✅ Added: ${parsed.args.name}`);
                        } else if (parsed.name === 'TraitAddFailed') {
                            console.log(`      ❌ Failed: ${parsed.args.name} - ${parsed.args.reason}`);
                            failedTraits.push({
                                name: parsed.args.name,
                                reason: parsed.args.reason
                            });
                        }
                    } catch (error) {
                        // Ignore logs that can't be parsed
                    }
                }
                
                successfulBatches++;
                
                // Add a delay between batches (optimized for mainnet/Alchemy free tier)
                console.log(`   ⏳ Waiting 30 seconds before next batch...`);
                await new Promise(resolve => setTimeout(resolve, 30000));
                
            } catch (error) {
                console.error(`   ❌ ERROR uploading batch:`, error.message);
                failedBatches++;
                
                // Add failed traits from this batch
                batch.forEach(trait => {
                    failedTraits.push({
                        name: trait.name,
                        reason: error.message
                    });
                });
                
                if (error.message.includes("WriteError")) {
                    console.log(`   💡 WriteError - batch size might still be too large`);
                }
                
                // If it's a gas error, we might need to wait longer
                if (error.message.includes("gas") || error.message.includes("nonce")) {
                    console.log("   ⛽ Gas/nonce error detected. Waiting 15 seconds...");
                    await new Promise(resolve => setTimeout(resolve, 15000));
                }
                
                // Continue with next batch
                console.log(`   ⏭️  Continuing with next batch...`);
            }
        }
        
        // Summary for this layer
        console.log(`\n   📊 ${layer.name} Layer Summary:`);
        console.log(`      ✅ Successful batches: ${successfulBatches}`);
        console.log(`      ❌ Failed batches: ${failedBatches}`);
        console.log(`      📋 Total batches: ${Math.ceil(allTraits.length/BATCH_SIZE)}`);
        console.log(`      ⏭️  Skipped traits (already uploaded): ${contractTraitCount}`);
        console.log(`      ⚠️  Skipped traits (too large): ${skippedTraits.length}`);
        console.log(`      📍 Contract trait index range: ${contractTraitCount} to ${contractTraitCount + allTraits.length - 1}`);
        
        if (failedTraits.length > 0) {
            console.log(`      ❌ Failed traits: ${failedTraits.length}`);
            console.log(`      📝 Failed trait details:`);
            failedTraits.forEach(trait => {
                console.log(`         - ${trait.name}: ${trait.reason}`);
            });
        }
        
        console.log(`   🎉 ${layer.name} layer completed!`);
        
        // Add delay between layers for mainnet (optimized for Alchemy free tier)
        if (layer.index < 2) { // Don't delay after the last layer
            console.log(`   ⏳ Waiting 30 seconds before next layer...`);
            await new Promise(resolve => setTimeout(resolve, 30000));
        }
    }
    
    console.log("\n🎉 All traits upload completed!");
}

// Main execution
async function main() {
    try {
        await uploadAllTraitsSmallBatches();
    } catch (error) {
        console.error("❌ Script failed:", error);
        process.exit(1);
    }
}

// Run the script
if (require.main === module) {
    main();
}

module.exports = { uploadAllTraitsSmallBatches }; 