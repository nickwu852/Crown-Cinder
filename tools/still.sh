#!/usr/bin/env bash
# Run from a checkout with work/offline compiled.
set -euo pipefail
cd "$(dirname "$0")"/..
mkdir -p work/stills
export MESA_SHADER_CACHE_DIR="$PWD/work" LP_NUM_THREADS=3
node tools/render.cjs "$1" "$2" "${3:-1.8}" 1 30 ${4:+"$4"} | work/offline |
  ffmpeg -nostdin -loglevel error -y -f rawvideo -pixel_format rgba -video_size 1672x941 -i - \
  -pix_fmt rgb24 -frames:v 1 "work/stills/$1-$2${4:+-$4}.png"
