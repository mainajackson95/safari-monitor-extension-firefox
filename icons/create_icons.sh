#!/bin/bash
# Script to create extension icons using ImageMagick

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "ImageMagick not installed. Installing..."
    sudo apt-get update && sudo apt-get install -y imagemagick
fi

# Create 128x128 base icon
convert -size 128x128 \
    -define gradient:angle=135 \
    gradient:'#667eea'-'#764ba2' \
    -gravity center \
    \( -pointsize 80 -font "DejaVu-Sans-Bold" -fill white label:"🔔" \) \
    -composite \
    icon128.png

echo "Created icon128.png"

# Resize for other sizes
convert icon128.png -resize 48x48 icon48.png
echo "Created icon48.png"

convert icon128.png -resize 16x16 icon16.png
echo "Created icon16.png"

echo "All icons created successfully!"
ls -lh *.png
