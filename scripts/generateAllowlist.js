const { ethers, solidityPackedKeccak256 } = require('ethers');
const fs = require('fs');
const path = require('path');

// Read and clean allowlist
const allowlistPath = path.join(__dirname, 'allowlist.txt');
if (!fs.existsSync(allowlistPath)) {
    console.error('❌ allowlist.txt not found!');
    process.exit(1);
}
let addresses = fs.readFileSync(allowlistPath, 'utf8')
    .split('\n')
    .map(line => line.trim().toLowerCase())
    .filter(line => line && line.startsWith('0x') && line.length === 42);
addresses = [...new Set(addresses)];
console.log(`Loaded ${addresses.length} unique addresses from allowlist.txt`);

// Merkle tree logic
function hashLeaf(addr) {
    return solidityPackedKeccak256(['address'], [addr]);
}
function hashPair(a, b) {
    return solidityPackedKeccak256(['bytes32', 'bytes32'], [a, b]);
}
function buildTree(leaves) {
    let layers = [leaves];
    while (layers[layers.length - 1].length > 1) {
        const prev = layers[layers.length - 1];
        const next = [];
        for (let i = 0; i < prev.length; i += 2) {
            if (i + 1 < prev.length) {
                next.push(hashPair(prev[i], prev[i + 1]));
            } else {
                next.push(prev[i]);
            }
        }
        layers.push(next);
    }
    return layers;
}
function getProof(layers, idx) {
    let proof = [];
    for (let i = 0; i < layers.length - 1; i++) {
        const layer = layers[i];
        const isRight = idx % 2;
        const pairIdx = isRight ? idx - 1 : idx + 1;
        if (pairIdx < layer.length) {
            proof.push(layer[pairIdx]);
        }
        idx = Math.floor(idx / 2);
    }
    return proof;
}
function verifyProof(leaf, proof, root) {
    let hash = leaf;
    for (const p of proof) {
        hash = hashPair(hash, p);
    }
    return hash === root;
}

// Build Merkle tree
const leaves = addresses.map(hashLeaf);
const tree = buildTree(leaves);
const root = tree[tree.length - 1][0];
console.log('Merkle root:', root);

// Generate proofs
const proofs = {};
for (let i = 0; i < addresses.length; i++) {
    proofs[addresses[i]] = getProof(tree, i);
}

// Write allowlist.json
const allowlistData = {
    merkleRoot: root,
    addresses,
    proofs,
    generatedAt: new Date().toISOString()
};
fs.writeFileSync(path.join(__dirname, '..', 'output', 'allowlist.json'), JSON.stringify(allowlistData, null, 2));

// Write allowlistProofs.json (address: proof[])
fs.writeFileSync(
    path.join(__dirname, '..', 'output', 'allowlistProofs.json'),
    JSON.stringify(proofs, null, 2)
);

// Verify all proofs
let validCount = 0;
for (let i = 0; i < addresses.length; i++) {
    const addr = addresses[i];
    const leaf = hashLeaf(addr);
    const proof = proofs[addr];
    const ok = verifyProof(leaf, proof, root);
    if (!ok) {
        console.error(`❌ Invalid proof for ${addr}`);
    } else {
        validCount++;
    }
}
console.log(`\nVerification: ${validCount}/${addresses.length} addresses have valid proofs.`);
console.log('Done.'); 