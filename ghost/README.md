# Ghost Traits Folder

This folder contains the ghost variants of your 1/1 traits. These are special versions with a ghost/ethereal effect.

## Folder Structure

```
ghost/
├── example_ghost_1.json  # Example metadata file
├── example_ghost_1.png   # Example image file
├── example_ghost_2.json  # Example metadata file
├── example_ghost_2.png   # Example image file
└── README.md             # This file
```

## How to Add Your Ghost Artwork

### 1. Replace Example Files
- Delete the example files: `example_ghost_1.json`, `example_ghost_1.png`, etc.
- Add your own ghost artwork files

### 2. File Naming Convention
Use the format: `artist_name_ghost.json` and `artist_name_ghost.png`
- `artist_name`: The artist's name or identifier (same as 1/1 version)
- `_ghost`: Suffix to indicate ghost variant
- Example: `famous_artist_ghost.json`, `famous_artist_ghost.png`

### 3. JSON Metadata Structure
Each ghost trait needs a corresponding JSON file with metadata:

```json
{
  "name": "Artist Name - Piece Title (Ghost)",
  "description": "Ghost variant of the 1/1 artwork",
  "image": "artist_name_ghost.png",
  "attributes": [
    {
      "trait_type": "Rarity",
      "value": "Ghost"
    },
    {
      "trait_type": "Artist",
      "value": "Artist Name"
    },
    {
      "trait_type": "Variant",
      "value": "Ghost"
    }
  ]
}
```

### 4. Image Requirements
- **Format**: PNG (recommended for ghost effects)
- **Size**: Same dimensions as the original 1/1 artwork
- **Quality**: High resolution for best display
- **Effect**: Should have a ghost/ethereal appearance

### 5. Ghost Effect Guidelines
- **Transparency**: Use transparency to create ghostly appearance
- **Color**: Typically lighter, more ethereal colors
- **Style**: Should be recognizable as the original but with ghost effect
- **Consistency**: Maintain the same composition as the original

## Relationship to 1/1 Traits
- Each ghost trait corresponds to a 1/1 trait
- The ghost version should be a variant of the original artwork
- Use the same artist name in the filename for easy matching

## Tips
- Create ghost effects that enhance the original artwork
- Maintain the artistic integrity of the original piece
- Test the ghost effect on different backgrounds
- Ensure the ghost version is still recognizable as the original
- Consider the rarity and special nature of ghost variants 