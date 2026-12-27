#!/bin/sh
# Bakes public/sky/summer.jpg (minutes on 4 cores). Needs gcc and ImageMagick. Arguments: width, height.
set -e
cd "$(dirname "$0")/.."; tmp=$(mktemp -d); mkdir -p public/sky
gcc -O3 -march=native -ffast-math -fopenmp -o "$tmp/bake" tools/sky_bake.c -lm
"$tmp/bake" "${1:-8192}" "${2:-2140}" 14 33 > "$tmp/sky.rgb"
convert -size "${1:-8192}x${2:-2140}" -depth 8 "rgb:$tmp/sky.rgb" -sampling-factor 4:4:4 -quality 93 public/sky/summer.jpg
rm -r "$tmp"
