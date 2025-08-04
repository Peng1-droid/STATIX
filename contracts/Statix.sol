// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "erc721a/contracts/ERC721A.sol";
import "./SSTORE2.sol";
import {Base64} from "solady/src/utils/Base64.sol";
import {LibString} from "solady/src/utils/LibString.sol";

// Trait storage structure
struct Trait {
    address image; // SSTORE2 pointer to PNG bytes
    string name;
}

// Payload for adding traits
struct Payload {
    string name;
    bytes image; // PNG bytes
}

// Ghost trait storage
struct GhostPayload {
    address image; // SSTORE2 pointer to PNG/GIF bytes (only for non-SVG)
    string name;
    string svgContent; // SVG content (only for SVG format)
    bool isSvg;   // Flag to indicate if the image is SVG format
}

// DNA structure for token traits
struct StatixDNA {
    uint16 background;    // 2 bytes - max 65,535 traits per layer
    uint16 torso;         // 2 bytes - max 65,535 traits per layer  
    uint16 head;          // 2 bytes - max 65,535 traits per layer
    uint8 oneOfOneIndex;  // 1 byte - max 255 1/1s (we only have 14)
    uint8 ghostOneOfOneIndex; // 1 byte - max 255 1/1s
    uint8 ghostTraitIndex; // 1 byte - max 255 ghost variants per 1/1
    bool isOneOfOne;      // 1 byte
    bool isGhost;         // 1 byte
    // Total: 11 bytes, leaving 21 bytes for future expansion
}

// Replace OneOfOnePayload with chunked SSTORE2 version
struct OneOfOnePayloadSSTORE2 {
    address[] chunkPointers; // SSTORE2 pointers for SVG chunks
    string name;
    bool isSvg;
}

contract Statix is ERC721A, Ownable, ReentrancyGuard, Pausable {
    uint256 private constant MAX_TRAIT_SIZE = 24576; // 24KB limit for SSTORE2
    uint256 private constant MAX_ONE_OF_ONE_SIZE = 65536; // 64KB limit for 1/1 traits
    uint8 private constant ONE_OF_ONE_COUNT = 14; // Total number of 1/1 traits

    constructor(string memory name, string memory symbol)
    ERC721A(name, symbol)
    Ownable()
    {}

    // Layer order: 0 = background, 1 = torso, 2 = head
    mapping(uint8 => uint256) private _traitCounts; // layer => count (uint8 for gas efficiency)
    mapping(uint8 => mapping(uint256 => Trait)) private _traits; // layer => index => Trait
    uint16[][3] private _traitRarities; // 3 layers, each with an array of rarities

    // 1/1 traits storage
    OneOfOnePayloadSSTORE2[] private _oneOfOneTraits;
    uint8 private _oneOfOneMinted = 0;

    // Ghost traits storage
    mapping(uint8 => GhostPayload[]) private _ghostTraits; // oneOfOneIndex => ghost traits
    uint8 private _ghostMintsRemaining = 0;
    uint8 private _currentGhostOneOfOneIndex = 0;

    // Fisher-Yates shuffle for 1/1 positioning using the inherited shuffler
    uint8 private _remainingOneOfOnes = 0; // Number of 1/1s left to mint
    bool private _oneOfOneShuffleInitialized = false;
    
    // Add deterministic 1/1 positioning array
    uint16[14] private _oneOfOnePositions; // Pre-calculated positions for 14 1/1s
    uint8 private _nextOneOfOneIndex = 0; // Index into the positions array

    event TraitAdded(uint8 indexed layer, uint256 indexed index, string name);
    event TraitAddFailed(uint8 indexed layer, uint256 indexed index, string name, string reason);
    event OneOfOneShuffleInitialized(uint256 totalPositions);
    event ChunkStored(address pointer);

    /**
     * @notice Remove suffix from trait name for metadata display
     * @param traitName The original trait name
     * @return Cleaned trait name without suffix
     */
    function _removeTraitSuffix(string memory traitName) internal pure returns (string memory) {
        bytes memory nameBytes = bytes(traitName);
        
        // Check for _#number suffix (e.g., _#1, _#2, _#3, etc.)
        for (uint256 i = nameBytes.length; i > 0; i--) {
            if (nameBytes[i - 1] == '#') {
                // Check if there's a _ before the #
                if (i > 1 && nameBytes[i - 2] == '_') {
                    // Check if there are digits after #
                    bool hasDigits = false;
                    for (uint256 j = i; j < nameBytes.length; j++) {
                        if (nameBytes[j] >= 0x30 && nameBytes[j] <= 0x39) { // ASCII digits 0-9
                            hasDigits = true;
                        } else {
                            break;
                        }
                    }
                    if (hasDigits) {
                        // Return substring before _#
                        bytes memory result = new bytes(i - 2);
                        for (uint256 k = 0; k < i - 2; k++) {
                            result[k] = nameBytes[k];
                        }
                        return string(result);
                    }
                }
                break;
            }
        }
        
        // Check for _ghost suffix
        bytes memory ghostSuffix = bytes("_ghost");
        if (nameBytes.length > ghostSuffix.length) {
            bool isGhostSuffix = true;
            for (uint256 i = 0; i < ghostSuffix.length; i++) {
                if (nameBytes[nameBytes.length - ghostSuffix.length + i] != ghostSuffix[i]) {
                    isGhostSuffix = false;
                    break;
                }
            }
            if (isGhostSuffix) {
                // Return substring before _ghost
                bytes memory result = new bytes(nameBytes.length - ghostSuffix.length);
                for (uint256 i = 0; i < nameBytes.length - ghostSuffix.length; i++) {
                    result[i] = nameBytes[i];
                }
                return string(result);
            }
        }
        
        // No suffix found, return original name
        return traitName;
    }

    function addTraits(
        uint8 layer,
        Payload[] calldata payload,
        uint16[] calldata traitRarities
    ) external onlyOwner {
        require(layer < 3, "Invalid layer");
        require(payload.length == traitRarities.length, "Mismatched input lengths");

        uint256 traitIndex = _traitCounts[layer];
        _traitCounts[layer] += payload.length;

        for (uint256 i = 0; i < payload.length; i++) {
            try this._addSingleTrait(layer, traitIndex + i, payload[i], traitRarities[i]) {
                emit TraitAdded(layer, traitIndex + i, payload[i].name);
            } catch Error(string memory reason) {
                emit TraitAddFailed(layer, traitIndex + i, payload[i].name, reason);
            }
        }
    }

    function _addSingleTrait(
        uint8 layer,
        uint256 index,
        Payload calldata payload,
        uint16 rarity
    ) external {
        require(msg.sender == address(this), "Only contract can call");
        require(payload.image.length <= MAX_TRAIT_SIZE, "Trait image too large");

        Trait storage trait = _traits[layer][index];
        trait.image = SSTORE2.write(payload.image);
        trait.name = payload.name;
        _traitRarities[layer].push(rarity);
    }

    mapping(uint256 => StatixDNA) private _dna; // tokenId => StatixDNA

    function addGhostTraitsWithBytes(uint8 oneOfOneIndex, string[] calldata names, bytes[] calldata imageBytes, bool[] calldata isSvg, string[] calldata svgContents) external onlyOwner {
        require(oneOfOneIndex < ONE_OF_ONE_COUNT, "Invalid 1/1 index");
        require(_oneOfOneTraits.length > 0, "1/1 traits not added yet");
        require(_ghostTraits[oneOfOneIndex].length == 0, "Ghost traits already added for this 1/1");
        require(names.length == imageBytes.length && names.length == isSvg.length && names.length == svgContents.length, "Array lengths mismatch");

        for (uint256 i = 0; i < names.length; i++) {
            if (isSvg[i]) {
                // For SVG format, store the SVG content directly
                require(bytes(svgContents[i]).length > 0, "Empty SVG content");
                require(bytes(svgContents[i]).length <= MAX_ONE_OF_ONE_SIZE, "SVG content too large");
                _ghostTraits[oneOfOneIndex].push(GhostPayload({
                    image: address(0), // Not used for SVG
                    name: names[i],
                    svgContent: svgContents[i],
                    isSvg: true
                }));
            } else {
                // For PNG/GIF format, store using SSTORE2
                require(imageBytes[i].length > 0, "Empty image data");
                require(imageBytes[i].length <= MAX_TRAIT_SIZE, "Ghost image too large");
                
                address imagePtr = SSTORE2.write(imageBytes[i]);
                
                _ghostTraits[oneOfOneIndex].push(GhostPayload({
                    image: imagePtr,
                    name: names[i],
                    svgContent: "", // Not used for PNG/GIF
                    isSvg: false
                }));
            }
        }
    }

    /**
     * @notice Initialize the 1/1 positioning system
     * @dev This must be called after all 1/1 traits are added and before any minting
     */
    function initializeOneOfOneShuffle() external onlyOwner {
        require(_oneOfOneTraits.length == ONE_OF_ONE_COUNT, "Must add all 1/1 traits first");
        require(!_oneOfOneShuffleInitialized, "Already initialized");
        require(totalSupply() == 0, "Cannot initialize after minting starts");

        _remainingOneOfOnes = ONE_OF_ONE_COUNT;
        _oneOfOneShuffleInitialized = true;
        
        // Pre-calculate deterministic random positions for all 14 1/1s
        // Use a seed based on contract address and block number for randomness
        uint256 seed = uint256(keccak256(abi.encodePacked(
            block.prevrandao,
            address(this),
            "STATIX_1OF1_POSITIONS"
        )));
        
        // Create array of all possible positions (0 to 1512)
        uint256[] memory allPositions = new uint256[](MAX_SUPPLY);
        for (uint256 i = 0; i < MAX_SUPPLY; i++) {
            allPositions[i] = i;
        }
        
        // Fisher-Yates shuffle to get random positions
        for (uint256 i = 0; i < ONE_OF_ONE_COUNT; i++) {
            // Generate random index from remaining positions
            seed = uint256(keccak256(abi.encodePacked(seed, i)));
            uint256 randomIndex = seed % (MAX_SUPPLY - i);
            
            // Swap and store the selected position
            _oneOfOnePositions[i] = uint16(allPositions[randomIndex]);
            allPositions[randomIndex] = allPositions[MAX_SUPPLY - 1 - i];
        }
        
        // Sort the positions for deterministic ordering
        for (uint256 i = 0; i < ONE_OF_ONE_COUNT - 1; i++) {
            for (uint256 j = 0; j < ONE_OF_ONE_COUNT - 1 - i; j++) {
                if (_oneOfOnePositions[j] > _oneOfOnePositions[j + 1]) {
                    uint16 temp = _oneOfOnePositions[j];
                    _oneOfOnePositions[j] = _oneOfOnePositions[j + 1];
                    _oneOfOnePositions[j + 1] = temp;
                }
            }
        }
        
        emit OneOfOneShuffleInitialized(ONE_OF_ONE_COUNT);
    }

    function _buildSVG(StatixDNA memory dna) internal view returns (string memory) {
        if (dna.isGhost) {
            OneOfOnePayloadSSTORE2 storage oneOfOneTrait = _oneOfOneTraits[dna.ghostOneOfOneIndex];
            GhostPayload storage ghostTrait = _ghostTraits[dna.ghostOneOfOneIndex][dna.ghostTraitIndex];
            
            if (ghostTrait.isSvg) {
                return _unescapeSvgQuotes(ghostTrait.svgContent);
            } else {
                // For PNG/GIF ghosts, we need to build a composite with the 1/1 SVG
                string memory oneOfOneSvg = _buildOneOfOneSVG(oneOfOneTrait);
                // For now, return the 1/1 SVG - ghost overlay logic can be added later
                return oneOfOneSvg;
            }
        }

        if (dna.isOneOfOne) {
            OneOfOnePayloadSSTORE2 storage oneOfOneTrait = _oneOfOneTraits[dna.oneOfOneIndex];
            return _buildOneOfOneSVG(oneOfOneTrait);
        }

        // Regular trait composition
        Trait storage backgroundTrait = _traits[0][uint256(dna.background)];
        Trait storage torsoTrait = _traits[1][uint256(dna.torso)];
        Trait storage headTrait = _traits[2][uint256(dna.head)];

        string memory backgroundImage = string(abi.encodePacked("data:image/png;base64,", Base64.encode(SSTORE2.read(backgroundTrait.image))));
        string memory torsoImage = string(abi.encodePacked("data:image/png;base64,", Base64.encode(SSTORE2.read(torsoTrait.image))));
        string memory headImage = string(abi.encodePacked("data:image/png;base64,", Base64.encode(SSTORE2.read(headTrait.image))));

        return string(
            abi.encodePacked(
                '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet">',
                '<defs><style>image { image-rendering: pixelated; }</style></defs>',
                '<image href="', backgroundImage, '" width="100%" height="100%"/>',
                '<image href="', torsoImage, '" width="100%" height="100%"/>',
                '<image href="', headImage, '" width="100%" height="100%"/>',
                '</svg>'
            )
        );
    }

    function _buildOneOfOneSVG(OneOfOnePayloadSSTORE2 storage oneOfOneTrait) internal view returns (string memory) {
        if (oneOfOneTrait.isSvg) {
            // Reassemble SVG from chunks
            bytes memory svgBytes;
            for (uint256 i = 0; i < oneOfOneTrait.chunkPointers.length; i++) {
                bytes memory chunk = SSTORE2.read(oneOfOneTrait.chunkPointers[i]);
                svgBytes = abi.encodePacked(svgBytes, chunk);
            }
            // Convert to string and unescape quotes
            string memory svgString = string(svgBytes);
            return _unescapeSvgQuotes(svgString);
        } else {
            // For non-SVG 1/1s, return a placeholder or error
            return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><text x="500" y="500" text-anchor="middle">1/1 Image</text></svg>';
        }
    }

    function _unescapeSvgQuotes(string memory svgString) internal pure returns (string memory) {
        // Replace escaped quotes with actual quotes
        bytes memory svgBytes = bytes(svgString);
        bytes memory result = new bytes(svgBytes.length);
        uint256 resultIndex = 0;
        
        for (uint256 i = 0; i < svgBytes.length; i++) {
            // Check for escaped quote pattern: \"
            if (i < svgBytes.length - 1 && svgBytes[i] == 0x5c && svgBytes[i + 1] == 0x22) {
                result[resultIndex] = 0x22; // Replace with actual quote
                resultIndex++;
                i++; // Skip the next character since we've handled it
            } else {
                result[resultIndex] = svgBytes[i];
                resultIndex++;
            }
        }
        
        // Return the unescaped string (trimmed to actual length)
        assembly {
            mstore(result, resultIndex)
        }
        return string(result);
    }

    function _buildAttributes(StatixDNA memory dna) internal view returns (string memory) {
        if (dna.isGhost) {
            OneOfOnePayloadSSTORE2 storage oneOfOneTrait = _oneOfOneTraits[dna.ghostOneOfOneIndex];
            GhostPayload storage ghostTrait = _ghostTraits[dna.ghostOneOfOneIndex][dna.ghostTraitIndex];
            
            // Remove _ghost suffix from ghost trait name
            string memory cleanGhostName = _removeTraitSuffix(ghostTrait.name);
            
            return string(
                abi.encodePacked(
                    '{"trait_type":"Rarity","value":"', oneOfOneTrait.name, ' Ghost"},',
                    '{"trait_type":"Ghost Variant","value":"', cleanGhostName, '"},',
                    '{"trait_type":"Special","value":"Ghost"}'
                )
            );
        }

        if (dna.isOneOfOne) {
            OneOfOnePayloadSSTORE2 storage oneOfOneTrait = _oneOfOneTraits[dna.oneOfOneIndex];
            return string(
                abi.encodePacked(
                    '{"trait_type":"Rarity","value":"', oneOfOneTrait.name, '"},',
                    '{"trait_type":"Special","value":"1/1"}'
                )
            );
        }

        // Cache trait storage reads for regular traits
        Trait storage backgroundTrait = _traits[0][uint256(dna.background)];
        Trait storage torsoTrait = _traits[1][uint256(dna.torso)];
        Trait storage headTrait = _traits[2][uint256(dna.head)];

        // Remove _#number suffixes from regular trait names
        string memory cleanBackgroundName = _removeTraitSuffix(backgroundTrait.name);
        string memory cleanTorsoName = _removeTraitSuffix(torsoTrait.name);
        string memory cleanHeadName = _removeTraitSuffix(headTrait.name);

        return string(
            abi.encodePacked(
                '{"trait_type":"Background","value":"', cleanBackgroundName, '"},',
                '{"trait_type":"Torso","value":"', cleanTorsoName, '"},',
                '{"trait_type":"Head","value":"', cleanHeadName, '"}'
            )
        );
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_exists(tokenId), "Nonexistent token");
        StatixDNA memory dna = _dna[tokenId];
        string memory svg = _buildSVG(dna);
        string memory image = string(abi.encodePacked("data:image/svg+xml;base64,", Base64.encode(bytes(svg))));
        string memory attributes = _buildAttributes(dna);

        bytes memory json = abi.encodePacked(
            '{"name":"Statix #', LibString.toString(tokenId),
            '","description":"Statix is a fully onchain generative art project by Peng1.",',
            '"image":"', image, '",',
            '"attributes":[', attributes, ']}'
        );
        return string(abi.encodePacked("data:application/json;base64,", Base64.encode(json)));
    }

    uint256 public constant MAX_SUPPLY = 1513; 
    uint8 public constant MAX_PER_WALLET = 20;
    mapping(address => uint256) public minted;

    /**
     * @notice Mints new Statix NFTs
     * @param amount Number of NFTs to mint (max 20 per transaction)
     * @dev This function handles both direct minting and dApp minting
     * @dev Includes checks for:
     *      - Mint status
     *      - Amount limits
     *      - Supply limits
     *      - Wallet limits
     *      - Payment amount
     * @dev Automatically handles 1/1 and ghost minting
     * @dev Refunds excess ETH if sent
     */
    function mint(uint8 amount) external payable nonReentrant whenNotPaused {
        require(publicMintOpen, "Public mint not open");
        require(amount > 0, "Must mint at least 1");
        require(amount <= MAX_PER_WALLET, "Amount exceeds max per transaction");
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max supply");
        require(minted[msg.sender] + amount <= MAX_PER_WALLET, "Exceeds max per wallet");
        require(msg.value >= publicMintPrice * amount, "Insufficient ETH sent");
        require(msg.value <= publicMintPrice * amount + 0.1 ether, "Too much ETH sent"); 

        minted[msg.sender] += amount;
        uint256 startTokenId = _nextTokenId();
        _safeMint(msg.sender, amount);

        for (uint8 i = 0; i < amount; i++) {
            uint256 tokenId = startTokenId + i;
            StatixDNA memory dna = _assignTraitsWithShuffle(tokenId);
            if (dna.isOneOfOne) {
                _oneOfOneMinted++;
                _remainingOneOfOnes--;
                _nextOneOfOneIndex++; // Move to next 1/1 position
                uint256 seed = uint256(keccak256(abi.encodePacked(block.prevrandao, tokenId, address(this))));
                _ghostMintsRemaining = 2 + uint8(seed % 2); 
                _currentGhostOneOfOneIndex = dna.oneOfOneIndex;
                emit OneOfOneMinted(msg.sender, tokenId, dna.oneOfOneIndex);
            } else if (dna.isGhost) {
                _ghostMintsRemaining--;
                emit GhostMinted(msg.sender, tokenId, _currentGhostOneOfOneIndex);
            } else {
                emit TokenMinted(msg.sender, tokenId);
            }
            _dna[tokenId] = dna;
        }

        if (msg.value > publicMintPrice * amount) {
            (bool success, ) = payable(msg.sender).call{value: msg.value - (publicMintPrice * amount)}("");
            require(success, "Refund failed");
        }
    }

    function _assignTraitsWithShuffle(uint256 tokenId) internal returns (StatixDNA memory dna) {
        require(_oneOfOneShuffleInitialized, "1/1 shuffle not initialized");
        
        // Check if this should be a ghost mint
        if (_ghostMintsRemaining > 0) {
            dna.isGhost = true;
            dna.ghostOneOfOneIndex = uint8(_currentGhostOneOfOneIndex);
            
            // Randomly select a ghost trait from the available variants for this 1/1
            uint256 ghostSeed = uint256(keccak256(abi.encodePacked(block.prevrandao, tokenId, address(this))));
            uint256 ghostTraitCount = _ghostTraits[_currentGhostOneOfOneIndex].length;
            dna.ghostTraitIndex = uint8(ghostSeed % ghostTraitCount);
            
            return dna;
        }

        // Check if this should be a 1/1 using pre-calculated positions
        if (_remainingOneOfOnes > 0 && _nextOneOfOneIndex < ONE_OF_ONE_COUNT) {
            // Check if current tokenId matches the next pre-calculated 1/1 position
            if (tokenId == _oneOfOnePositions[_nextOneOfOneIndex]) {
                dna.isOneOfOne = true;
                dna.oneOfOneIndex = uint8(_nextOneOfOneIndex);
                return dna;
            }
        }

        // Regular trait assignment
        uint256 regularSeed = uint256(keccak256(abi.encodePacked(block.prevrandao, tokenId, address(this))));
        dna.isOneOfOne = false;
        dna.isGhost = false;
        dna.background = uint16(_getRandomTraitIndex(_traitRarities[0], regularSeed));
        dna.torso = uint16(_getRandomTraitIndex(_traitRarities[1], regularSeed >> 16));
        dna.head = uint16(_getRandomTraitIndex(_traitRarities[2], regularSeed >> 32));
    }

    function _getRandomTraitIndex(uint16[] storage rarities, uint256 seed) internal view returns (uint256) {
        if (rarities.length == 0) return 0;
        
        uint256 totalRarity = 0;
        for (uint256 i = 0; i < rarities.length; i++) {
            totalRarity += rarities[i];
        }
        
        if (totalRarity == 0) return seed % rarities.length;
        
        uint256 randomValue = seed % totalRarity;
        uint256 cumulativeRarity = 0;
        
        for (uint256 i = 0; i < rarities.length; i++) {
            cumulativeRarity += rarities[i];
            if (randomValue < cumulativeRarity) {
                return i;
            }
        }
        
        // Fallback to last trait if something goes wrong
        return rarities.length - 1;
    }

    function withdraw() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds to withdraw");
        
        address payable recipient = payable(owner());
        require(recipient != address(0), "Invalid recipient");
        
        (bool success, ) = recipient.call{value: balance}("");
        require(success, "Withdrawal failed");
        
        emit WithdrawalSuccessful(balance);
    }

    event TraitsAdded(uint8 indexed layer, uint256 count);
    event TokenMinted(address indexed to, uint256 indexed tokenId);
    event OneOfOneMinted(address indexed to, uint256 indexed tokenId, uint256 indexed oneOfOneIndex);
    event GhostMinted(address indexed to, uint256 indexed tokenId, uint256 indexed oneOfOneIndex);
    event WithdrawalSuccessful(uint256 amount);

    // Add new function to add a 1/1 trait using SSTORE2 chunk pointers
    function addOneOfOneTraitSSTORE2(address[] calldata chunkPointers, string calldata name) external onlyOwner {
        require(_oneOfOneTraits.length < ONE_OF_ONE_COUNT, "Max 1/1s reached");
        require(chunkPointers.length > 0, "No chunks provided");
        require(bytes(name).length > 0, "Empty name");
        
        // Check for duplicate names (minimal gas cost)
        for (uint256 i = 0; i < _oneOfOneTraits.length; i++) {
            require(keccak256(bytes(_oneOfOneTraits[i].name)) != keccak256(bytes(name)), "Name already exists");
        }
        
        _oneOfOneTraits.push(OneOfOnePayloadSSTORE2({
            chunkPointers: chunkPointers,
            name: name,
            isSvg: true
        }));
    }

    // Store a chunk of bytes using SSTORE2 and return the pointer address
    function storeChunk(bytes calldata data) external onlyOwner returns (address pointer) {
        require(data.length <= 24576, "Chunk too large");
        pointer = SSTORE2.write(data);
        emit ChunkStored(pointer);
    }

    // Public getter for number of 1/1s uploaded
    function getOneOfOneCount() external view returns (uint256) {
        return _oneOfOneTraits.length;
    }

    // Emergency pause/unpause functions
    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    // Owner mint function for testing distribution and functionality
    function ownerMint(uint8 amount, address to) external onlyOwner {
        require(amount > 0 && amount <= 50 && totalSupply() + amount <= MAX_SUPPLY && to != address(0), "Invalid params");
        
        uint256 startTokenId = _nextTokenId();
        _safeMint(to, amount);

        for (uint8 i = 0; i < amount; i++) {
            uint256 tokenId = startTokenId + i;
            StatixDNA memory dna = _assignTraitsWithShuffle(tokenId);
            if (dna.isOneOfOne) {
                _oneOfOneMinted++;
                _remainingOneOfOnes--;
                _nextOneOfOneIndex++;
                uint256 seed = uint256(keccak256(abi.encodePacked(block.prevrandao, tokenId, address(this))));
                _ghostMintsRemaining = 2 + uint8(seed % 2);
                _currentGhostOneOfOneIndex = dna.oneOfOneIndex;
            } else if (dna.isGhost) {
                _ghostMintsRemaining--;
            }
            _dna[tokenId] = dna;
        }
    }

    // Allowlist functionality
    bytes32 public allowlistMerkleRoot;
    bool public allowlistMintOpen = false;
    bool public publicMintOpen = false;
    uint256 public allowlistMintPrice = 0.01 ether; // Lower price for allowlist
    uint256 public publicMintPrice = 0.015 ether; // Higher price for public
    uint8 public constant MAX_ALLOWLIST_MINTS = 2; // Max mints per allowlist address
    mapping(address => uint256) public allowlistMinted; // Track allowlist mints per address

    // Allowlist management functions
    function setAllowlistMerkleRoot(bytes32 _merkleRoot) external onlyOwner {
        allowlistMerkleRoot = _merkleRoot;
        emit AllowlistMerkleRootSet(_merkleRoot);
    }

    function setMintPhases(bool _allowlistOpen, bool _publicOpen) external onlyOwner {
        allowlistMintOpen = _allowlistOpen;
        publicMintOpen = _publicOpen;
        emit MintPhasesUpdated(_allowlistOpen, _publicOpen);
    }

    function setMintPrices(uint256 _allowlistPrice, uint256 _publicPrice) external onlyOwner {
        allowlistMintPrice = _allowlistPrice;
        publicMintPrice = _publicPrice;
        emit MintPricesUpdated(_allowlistPrice, _publicPrice);
    }

    function allowlistMint(uint8 amount, bytes32[] calldata merkleProof) external payable nonReentrant whenNotPaused {
        require(allowlistMintOpen, "Allowlist mint not open");
        require(amount > 0, "Must mint at least 1");
        require(amount <= MAX_ALLOWLIST_MINTS, "Amount exceeds max per allowlist");
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max supply");
        require(allowlistMinted[msg.sender] + amount <= MAX_ALLOWLIST_MINTS, "Exceeds max per allowlist wallet");
        require(msg.value >= allowlistMintPrice * amount, "Insufficient ETH sent");
        require(msg.value <= allowlistMintPrice * amount + 0.1 ether, "Too much ETH sent");

        // Verify merkle proof
        bytes32 leaf = keccak256(abi.encodePacked(msg.sender));
        require(MerkleProof.verify(merkleProof, allowlistMerkleRoot, leaf), "Invalid merkle proof");

        allowlistMinted[msg.sender] += amount;
        uint256 startTokenId = _nextTokenId();
        _safeMint(msg.sender, amount);

        for (uint8 i = 0; i < amount; i++) {
            uint256 tokenId = startTokenId + i;
            StatixDNA memory dna = _assignTraitsWithShuffle(tokenId);
            if (dna.isOneOfOne) {
                _oneOfOneMinted++;
                _remainingOneOfOnes--;
                _nextOneOfOneIndex++;
                uint256 seed = uint256(keccak256(abi.encodePacked(block.prevrandao, tokenId, address(this))));
                _ghostMintsRemaining = 2 + uint8(seed % 2);
                _currentGhostOneOfOneIndex = dna.oneOfOneIndex;
                emit OneOfOneMinted(msg.sender, tokenId, dna.oneOfOneIndex);
            } else if (dna.isGhost) {
                _ghostMintsRemaining--;
                emit GhostMinted(msg.sender, tokenId, _currentGhostOneOfOneIndex);
            } else {
                emit TokenMinted(msg.sender, tokenId);
            }
            _dna[tokenId] = dna;
        }

        if (msg.value > allowlistMintPrice * amount) {
            (bool success, ) = payable(msg.sender).call{value: msg.value - (allowlistMintPrice * amount)}("");
            require(success, "Refund failed");
        }
    }

    event AllowlistMerkleRootSet(bytes32 merkleRoot);
    event MintPhasesUpdated(bool allowlistOpen, bool publicOpen);
    event MintPricesUpdated(uint256 allowlistPrice, uint256 publicPrice);
} 