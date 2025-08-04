const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function uploadRegularTraits() {
    console.log("🎨 Starting regular trait upload...");
    
    // Get the deployed contract
    const Statix = await ethers.getContractFactory("Statix");
    const contract = await Statix.attach(process.env.CONTRACT_ADDRESS);
    console.log(`📋 Contract address: ${process.env.CONTRACT_ADDRESS}`);
    
    // Define layers (0 = background, 1 = torso, 2 = head)
    const layers = [
        { name: 'background', index: 0, file: 'layers/background.json' },
        { name: 'torso', index: 1, file: 'layers/torso.json' },
        { name: 'head', index: 2, file: 'layers/head.json' }
    ];
    
    const MAX_TRAIT_SIZE = 24575; // SSTORE2 limit (24,575 bytes, not 24,576)
    const BATCH_SIZE = 5; // Reduced batch size to avoid gas limits
    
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
        
        // Prepare all traits first
        const allTraits = [];
        for (let i = 0; i < jsonData.length; i++) {
            const trait = jsonData[i];
            
            try {
                // Decode base64 PNG to bytes
                const base64Data = trait.image;
                const pngBytes = Buffer.from(base64Data, 'base64');
                
                // Check size limit
                if (pngBytes.length > MAX_TRAIT_SIZE) {
                    console.log(`   ⚠️  Skipping ${trait.name}: ${pngBytes.length} bytes > ${MAX_TRAIT_SIZE}`);
                    continue;
                }
                
                allTraits.push({
                    name: trait.name,
                    image: pngBytes,
                    rarity: trait.rarity || 1
                });
                
                console.log(`   📄 Prepared: ${trait.name} (${pngBytes.length} bytes, rarity: ${trait.rarity || 1})`);
                
            } catch (error) {
                console.error(`   ❌ ERROR processing ${trait.name}:`, error.message);
            }
        }
        
        if (allTraits.length === 0) {
            console.log(`   ⚠️  No valid traits found for ${layer.name}`);
            continue;
        }
        
        // Upload in batches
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
                
                // Check for failed traits in events
                const failedTraits = receipt.logs
                    .filter(log => {
                        try {
                            const parsed = contract.interface.parseLog(log);
                            return parsed && parsed.name === 'TraitAddFailed';
                        } catch {
                            return false;
                        }
                    })
                    .map(log => {
                        const parsed = contract.interface.parseLog(log);
                        return parsed.args.name;
                    });
                
                if (failedTraits.length > 0) {
                    console.log(`   ⚠️  Failed traits: ${failedTraits.join(', ')}`);
                }
                
                // Add a small delay between batches to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 1000));
                
            } catch (error) {
                console.error(`   ❌ ERROR uploading batch:`, error.message);
                
                if (error.message.includes("WriteError")) {
                    console.log(`   💡 WriteError detected. This might be due to SSTORE2 limits or gas issues.`);
                    console.log(`   💡 Try uploading individual traits or reducing batch size further.`);
                }
                
                if (error.message.includes("Trait image too large")) {
                    console.log(`   💡 Some traits may be too large. Check individual trait sizes.`);
                }
                
                // Continue with next batch instead of stopping
                console.log(`   ⏭️  Continuing with next batch...`);
            }
        }
        
        console.log(`   🎉 ${layer.name} layer completed!`);
    }
    
    console.log("\n🎉 Regular trait upload completed!");
}

// Main execution
async function main() {
    if (!process.env.CONTRACT_ADDRESS) {
        console.error("❌ CONTRACT_ADDRESS environment variable not set");
        console.log("💡 Set it with: export CONTRACT_ADDRESS=0x...");
        process.exit(1);
    }
    
    try {
        await uploadRegularTraits();
    } catch (error) {
        console.error("❌ Script failed:", error);
        process.exit(1);
    }
}

// Run the script
if (require.main === module) {
    main();
}

module.exports = { uploadRegularTraits }; 