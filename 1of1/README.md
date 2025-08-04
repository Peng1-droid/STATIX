# 1/1 Traits Folder

This folder contains the 1/1 (one-of-one) traits for your NFT collection. These are unique, non-generative pieces.

## Folder Structure

```
1of1/
├── example_1of1_1.json  # Example metadata file
├── example_1of1_1.png   # Example image file
├── example_1of1_2.json  # Example metadata file
├── example_1of1_2.png   # Example image file
└── README.md            # This file
```

## How to Add Your 1/1 Artwork

### 1. Replace Example Files
- Delete the example files: `example_1of1_1.json`, `example_1of1_1.png`, etc.
- Add your own artwork files

### 2. File Naming Convention
Use the format: `artist_name.json` and `artist_name.png`
- `artist_name`: The artist's name or identifier
- Example: `famous_artist.json`, `famous_artist.png`

### 3. JSON Metadata Structure
Each 1/1 trait needs a corresponding JSON file with metadata:

```json
{
  "name": "Artist Name - Piece Title",
  "description": "Description of the 1/1 artwork",
  "image": "artist_name.png",
  "attributes": [
    {
      "trait_type": "Rarity",
      "value": "1/1"
    },
    {
      "trait_type": "Artist",
      "value": "Artist Name"
    },
    {
      "trait_type": "Medium",
      "value": "Digital Art"
    }
  ]
}
```

### 4. Image Requirements
- **Format**: PNG, SVG, or GIF
- **Size**: Recommended 1000x1000px or larger
- **Quality**: High resolution for best display
- **Background**: Can be transparent or have a background

### 5. Supported File Types
- **PNG**: Standard image format
- **SVG**: Vector graphics (scalable)
- **GIF**: Animated images

## Tips
- Each 1/1 trait should be unique and special
- Include detailed metadata for better discoverability
- Consider the artist's branding and style
- Test your files before uploading to ensure they display correctly
- Keep file sizes reasonable for faster loading 