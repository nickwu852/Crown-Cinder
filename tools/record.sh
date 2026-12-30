#!/usr/bin/env bash
# Record the very same layers and geometry drawn by the offline WebGL viewer.
# Optional arguments select individual realm/view pairs, e.g. 01 11 21.
set -euo pipefail
cd "$(dirname "$0")"/..
mkdir -p work/loops work/stills
export MESA_SHADER_CACHE_DIR="$PWD/work" LP_NUM_THREADS=3
g++ -std=c++17 -O3 -Wall tools/offline.cpp -o work/offline -l:libEGL.so.1 -l:libGL.so.1
names=(01-Whispering-Wood 02-Highspire-Citadel 03-Celestial-Observatory)
views=(Landscape Encounter Match)
if [[ $# == 0 ]];then set -- 01 11 21 02 12 22 00 10 20;fi
# A long reference interval preserves the quiet detail on the boards. Increase
# precision gently around the seam so the film can loop back into its first frame.
q='keyint=750:min-keyint=750:scenecut=0:ref=3:aq-mode=3:aq-strength=0.80:ipratio=1.58:force-cfr=1:zones=0,0,q=3/1,6,q=6/7,11,q=8/12,17,q=10/18,22,q=12/698,703,q=12/704,709,q=10/710,714,q=8/715,717,q=6/718,719,q=3'
for code in "$@"; do
  [[ "$code" =~ ^[012][012]$ ]] || exit 2
  scene="${code:0:1}"
  view="${code:1:1}"
  slug="${names[scene]}-${views[view]}"
  echo "Recording $slug"
  node tools/render.cjs "$scene" "$view" 0 720 30 | work/offline |
    ffmpeg -nostdin -y -loglevel warning -filter_threads 2 \
      -f rawvideo -pix_fmt rgba -s 1672x941 -r 30 -i - \
      -vf 'crop=1672:940:0:0,scale=out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p' \
      -c:v libx264 -threads 3 -preset fast -crf 13 -tune animation -profile:v high -level 4.1 -x264-params "$q" \
      -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -an \
      -metadata title="Crown & Cinder · $slug" "work/loops/$slug.mp4"
done
