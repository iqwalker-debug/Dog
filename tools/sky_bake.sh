#!/bin/sh
# Bakes public/sky/summer.jpg (5 minutes on 4 cores). Needs gcc and ImageMagick.
# Arguments: width, height, then to preview one window: output file, azimuth0 azimuth1 elevationTop elevationBottom.
set -e
cd "$(dirname "$0")/.."; tmp=$(mktemp -d); W=${1:-4096}; H=${2:-2048}; out=${3:-public/sky/summer.jpg}; [ $# -gt 3 ] && shift 3 || set --
gcc -O3 -march=native -ffast-math -fopenmp -o "$tmp/bake" tools/sky_bake.c -lm
"$tmp/bake" "$W" "$H" "$@" > "$tmp/sky.rgb"
convert -size "${W}x$H" -depth 8 "rgb:$tmp/sky.rgb" -sampling-factor 4:4:4 -quality 94 "$out"
rm -r "$tmp"
