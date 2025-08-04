import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { ethers } from "ethers";

dotenv.config();

// Get contract address from deployment info
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const deploymentInfoPath = path.join(__dirname, '../output/deploymentInfo.json');
let CONTRACT_ADDRESS;

if (fs.existsSync(deploymentInfoPath)) {
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentInfoPath, 'utf8'));
  CONTRACT_ADDRESS = deploymentInfo.contract;
  console.log("📋 Using contract address from deployment info:", CONTRACT_ADDRESS);
} else {
  console.error("❌ Deployment info not found. Please run deploy.js first.");
  process.exit(1);
}

const ABI = [
  "function addGhostTraitsWithBytes(uint8 oneOfOneIndex, string[] calldata names, bytes[] calldata imageBytes, bool[] calldata isSvg, string[] calldata svgContents)"
];

const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, wallet);

async function uploadAllGhostTraits() {
    console.log("👻 Starting Ghost traits upload to Statix Contract");
    console.log("==================================================");
    
    console.log(`👤 Using account: ${wallet.address}`);
    console.log(`📋 Contract address: ${CONTRACT_ADDRESS}\n`);

    const oneOfOneDir = "./1of1";
    const ghostDir = "./ghost";

    // Find all the 1/1 trait JSON files to determine the indices
    const oneOfOneJsonFiles = fs.readdirSync(oneOfOneDir).filter(file => file.match(/^trait\d+\.json$/));
    // Find all the ghost trait JSON files
    const ghostJsonFiles = fs.readdirSync(ghostDir).filter(file => file.match(/^ghost\d+\.json$/));

    if (oneOfOneJsonFiles.length === 0) {
        console.log("❌ No 1/1 'traitX.json' files found. Cannot determine ghost indices. Please upload 1/1s first.");
        return;
    }
    
    if (ghostJsonFiles.length !== oneOfOneJsonFiles.length) {
        console.error(`❌ Mismatch between 1/1 traits (${oneOfOneJsonFiles.length}) and ghost traits (${ghostJsonFiles.length}).`);
        console.error("   Please ensure there is one ghost image for every 1/1 image.");
        return;
    }

    console.log(`📁 Found ${ghostJsonFiles.length} ghost traits to upload, matching ${oneOfOneJsonFiles.length} 1/1 traits.`);
    console.log("\n🔄 Uploading all ghost traits...\n");
    
    // Sort ghost files numerically to ensure upload order matches 1/1 indices
    ghostJsonFiles.sort((a, b) => {
        const numA = parseInt(a.match(/(\d+)/)[0], 10);
        const numB = parseInt(b.match(/(\d+)/)[0], 10);
        return numA - numB;
    });

    for (let i = 0; i < ghostJsonFiles.length; i++) {
        const oneOfOneIndex = i; // The index for the contract (0, 1, 2, ...)
        const jsonFile = ghostJsonFiles[i];
        const filePath = path.join(ghostDir, jsonFile);
        const ghostData = JSON.parse(fs.readFileSync(filePath, 'utf8'));

        console.log(`📤 Uploading ${jsonFile} for 1/1 index ${oneOfOneIndex} - Trait: "${ghostData.name}"`);

        try {
            let imageBytes;
            let isSvg = false;
            let svgContent = "";
            
            if (ghostData.image.startsWith('data:image/svg+xml;base64,')) {
                // SVG data URI - extract the SVG string
                const svgBase64 = ghostData.image.replace('data:image/svg+xml;base64,', '');
                svgContent = Buffer.from(svgBase64, 'base64').toString('utf8');
                isSvg = true;
                
                console.log(`  📐 Processing SVG ghost trait (${svgContent.length} chars)...`);
                
            } else if (ghostData.image.startsWith('data:image/')) {
                // PNG/GIF data URI - extract raw bytes for SSTORE2
                const base64Data = ghostData.image.split(',')[1];
                imageBytes = Buffer.from(base64Data, 'base64');
                isSvg = false;
                
                console.log(`  🖼️  Processing PNG/GIF ghost trait (${imageBytes.length} bytes)...`);
                
            } else if (ghostData.image.startsWith('<svg')) {
                // Plain SVG string - check if it contains embedded image data
                const svgString = ghostData.image;
                
                // Check if SVG contains embedded PNG/GIF data
                const dataUriMatch = svgString.match(/data:image\/(png|gif);base64,([^"']+)/);
                if (dataUriMatch) {
                    // Extract the embedded image data and store via SSTORE2
                    const base64Data = dataUriMatch[2];
                    imageBytes = Buffer.from(base64Data, 'base64');
                    isSvg = false;
                    
                    console.log(`  🖼️  Processing SVG with embedded ${dataUriMatch[1].toUpperCase()} data (${imageBytes.length} bytes)...`);
                } else {
                    // Pure SVG content - store directly
                    svgContent = svgString;
                    isSvg = true;
                    
                    console.log(`  📐 Processing pure SVG ghost trait (${svgContent.length} chars)...`);
                }
                
            } else {
                throw new Error("Unsupported image format");
            }
            
            // Check file size limits
            if (isSvg && svgContent.length > 65536) {
                console.log(`  ⚠️  WARNING: SVG content too large (${svgContent.length} > 65536 chars). This will cause a revert.`);
                console.log(`  🔄 Skipping this ghost trait...`);
                continue;
            }
            
            if (!isSvg && imageBytes.length > 24576) {
                console.log(`  ⚠️  WARNING: Image data too large (${imageBytes.length} > 24576 bytes). This will cause a revert.`);
                console.log(`  🔄 Skipping this ghost trait...`);
                continue;
            }
            
            // Prepare arrays for batch upload
            const names = [ghostData.name];
            const imageBytesArray = isSvg ? [Buffer.alloc(0)] : [imageBytes];
            const isSvgArray = [isSvg];
            const svgContentsArray = [svgContent];
            
            // Add the ghost trait to the contract
            const gasLimit = isSvg ? 3000000 : Math.max(5000000, imageBytes.length * 20 + 300000);
            console.log(`  ⛽ Using gas limit: ${gasLimit.toLocaleString()}`);
            
            const tx = await contract.addGhostTraitsWithBytes(oneOfOneIndex, names, imageBytesArray, isSvgArray, svgContentsArray, {
                gasLimit: gasLimit
            });
            
            console.log(`  🔄 Transaction sent: ${tx.hash}`);
            const receipt = await tx.wait();
            console.log(`  ✅ Successfully uploaded ghost for 1/1 index ${oneOfOneIndex} (Gas: ${receipt.gasUsed.toLocaleString()})!\n`);

        } catch (error) {
            console.error(`  ❌ Failed to upload ghost for 1/1 index ${oneOfOneIndex}:`, error.message);
            
            // If it's a gas error, we might need to wait longer
            if (error.message.includes("gas") || error.message.includes("nonce")) {
                console.log("  ⛽ Gas/nonce error detected. Waiting 15 seconds...");
                await new Promise(resolve => setTimeout(resolve, 15000));
            }
            
            console.error("  Stopping script due to error.");
            break;
        }
        
        // Optimized delay between uploads to avoid overwhelming the network
        if (i < ghostJsonFiles.length - 1) {
            console.log("⏳ Waiting 4 seconds before next ghost upload...");
            await new Promise(resolve => setTimeout(resolve, 4000));
        }
    }

    console.log("🎉 Ghost traits upload process completed!");
}

uploadAllGhostTraits(); 