const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function uploadOneOfOneTraits() {
    console.log("🚀 Starting 1/1 trait upload with corrected format...");
    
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
    
    // Read 1/1 trait JSON files
    const oneOfOneDir = path.join(__dirname, '..', '1of1');
    const jsonFiles = fs.readdirSync(oneOfOneDir).filter(f => f.endsWith('.json'));
    
    console.log(`📁 Found ${jsonFiles.length} 1/1 trait JSON files`);
    
    for (let i = 0; i < jsonFiles.length; i++) {
        const file = jsonFiles[i];
        console.log(`\n📄 Processing ${file} (${i + 1}/${jsonFiles.length})...`);
        
        const filePath = path.join(oneOfOneDir, file);
        const traitData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        
        console.log(`  📋 Trait name: ${traitData.name}`);
        console.log(`  📐 SVG length: ${traitData.image.length} characters`);
        
        // Validate SVG structure
        if (!traitData.image.includes('<svg')) {
            console.log(`  ❌ ERROR: Missing SVG opening tag`);
            continue;
        }
        if (!traitData.image.includes('</svg>')) {
            console.log(`  ❌ ERROR: Missing SVG closing tag`);
            continue;
        }
        if (traitData.image.includes('\n')) {
            console.log(`  ⚠️  WARNING: SVG contains newlines`);
        }
        
        try {
            // For 1/1 traits, we use chunked upload with SSTORE2
            // The SVG string is already properly formatted (no newlines)
            const svgString = traitData.image;
            
            // Split SVG into chunks (max 12288 bytes per chunk)
            const chunkSize = 12288; // 12KB
            const chunks = [];
            for (let j = 0; j < svgString.length; j += chunkSize) {
                chunks.push(svgString.slice(j, j + chunkSize));
            }
            console.log(`  📦 Split into ${chunks.length} chunks`);

            // Upload chunks and get pointers using storeChunk
            const chunkPointers = [];
            for (let j = 0; j < chunks.length; j++) {
                const chunk = chunks[j];
                console.log(`    📤 Uploading chunk ${j + 1}/${chunks.length} (${chunk.length} chars)...`);
                
                // Add delay between chunks to avoid rate limits
                if (j > 0) {
                    console.log(`    ⏳ Waiting 2 seconds between chunks...`);
                    await new Promise(resolve => setTimeout(resolve, 2000));
                }
                
                // Convert chunk to bytes
                const chunkBytes = ethers.toUtf8Bytes(chunk);
                // Call storeChunk and wait for transaction
                const tx = await contract.storeChunk(chunkBytes);
                const receipt = await tx.wait();
                
                // Get pointer from the ChunkStored event
                let pointer = null;
                if (receipt.logs) {
                    for (const log of receipt.logs) {
                        try {
                            const parsed = contract.interface.parseLog(log);
                            if (parsed && parsed.name === 'ChunkStored' && parsed.args && parsed.args.pointer) {
                                pointer = parsed.args.pointer;
                                break;
                            }
                        } catch (e) {
                            // Continue to next log
                        }
                    }
                }
                
                if (pointer) {
                    chunkPointers.push(pointer);
                    console.log(`    ✅ Chunk ${j + 1} stored at ${pointer}`);
                } else {
                    throw new Error(`No ChunkStored event found for chunk ${j + 1}. Receipt logs: ${receipt.logs ? receipt.logs.length : 0} logs`);
                }
            }

            // Add the 1/1 trait with chunk pointers
            console.log(`  🎨 Adding 1/1 trait "${traitData.name}" with ${chunkPointers.length} chunks...`);
            const addTx = await contract.addOneOfOneTraitSSTORE2(chunkPointers, traitData.name);
            const addReceipt = await addTx.wait();
            console.log(`  ✅ 1/1 trait "${traitData.name}" uploaded successfully!`);
            console.log(`    Gas used: ${addReceipt.gasUsed.toString()}`);
            
        } catch (error) {
            console.error(`  ❌ ERROR uploading ${traitData.name}:`, error.message);
            
            if (error.message.includes('SVG content too large')) {
                console.log(`  💡 Try reducing SVG size or using more chunks`);
            }
            
            // If it's a gas error, we might need to wait longer
            if (error.message.includes("gas") || error.message.includes("nonce")) {
                console.log("  ⛽ Gas/nonce error detected. Waiting 15 seconds...");
                await new Promise(resolve => setTimeout(resolve, 15000));
            }
            
            // Continue with next trait
            continue;
        }
        
        // Add delay between 1/1 traits to avoid overwhelming the network
        if (i < jsonFiles.length - 1) {
            console.log("⏳ Waiting 5 seconds before next 1/1 trait...");
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
    
    console.log("\n🎉 1/1 trait upload completed!");
}

// Main execution
async function main() {
    try {
        await uploadOneOfOneTraits();
    } catch (error) {
        console.error("❌ Script failed:", error);
        process.exit(1);
    }
}

// Run the script
if (require.main === module) {
    main();
}

module.exports = { uploadOneOfOneTraits }; 