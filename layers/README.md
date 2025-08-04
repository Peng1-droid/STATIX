# Layers Folder

This folder contains the generative layers for your NFT collection. Each subfolder represents a different layer type.

## Folder Structure

```
layers/
├── background/     # Background layer images
├── head/          # Head/face layer images  
├── torso/         # Torso/body layer images
├── background.json # Background layer metadata
├── head.json      # Head layer metadata
├── torso.json     # Torso layer metadata
└── README.md      # This file
```

## How to Add Your Artwork

### 1. Replace Example Files
- Delete the example files: `example_background_1.png`, `example_background_2.png`, etc.
- Add your own PNG images to each subfolder

### 2. File Naming Convention
Use the format: `name_#rarity.png`
- `name`: Descriptive name for the trait
- `#rarity`: Rarity weight (higher number = more common)
- Example: `Blue_#1.png`, `Red_#5.png`, `Gold_#10.png`

### 3. Update JSON Files
Edit the corresponding `.json` files to match your images:

```json
[
  {
    "name": "Blue",
    "rarity": 1,
    "file": "Blue_#1.png"
  },
  {
    "name": "Red", 
    "rarity": 5,
    "file": "Red_#5.png"
  }
]
```

### 4. Image Requirements
- **Format**: PNG with transparency
- **Size**: All images should be the same dimensions (e.g., 1000x1000px)
- **Background**: Transparent background for proper layering
- **Quality**: High resolution for best results

### 5. Layer Order
The layers are combined in this order (bottom to top):
1. Background
2. Torso  
3. Head

## Tips
- Test your layers by generating a few sample images before uploading
- Keep file sizes reasonable for faster processing
- Use consistent naming conventions across all layers
- Document any special requirements or notes about your artwork 