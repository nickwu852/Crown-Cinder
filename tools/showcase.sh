#!/usr/bin/env bash
# 18 seconds per realm. Align the animation phases when a new layer dissolves in.
set -euo pipefail
cd "$(dirname "$0")"/..
mkdir -p work/reel work/cache
XDG_CACHE_HOME="$PWD/work/cache" node tools/cards.cjs
names=(01-Whispering-Wood 02-Highspire-Citadel 03-Celestial-Observatory)
for i in 0 1 2;do
  if [[ $# -gt 0 && "$1" != "$i" ]];then continue;fi
  root="work/loops/${names[i]}"
  echo "Assembling ${names[i]}"
  ffmpeg -loglevel warning -y -nostdin -filter_complex_threads 3 \
    -threads 1 -i "$root-Landscape.mp4" -threads 1 -i "$root-Encounter.mp4" \
    -threads 1 -i "$root-Match.mp4" -framerate 30 -loop 1 -i "work/titles/$i.png" \
    -filter_complex "
      [0:v]trim=end_frame=132,setpts=PTS-STARTPTS,fps=30,format=yuv444p[open];
      [1:v]trim=start_frame=102:end_frame=378,setpts=PTS-STARTPTS,fps=30,format=yuv444p[pair];
      [2:v]trim=start_frame=348:end_frame=540,setpts=PTS-STARTPTS,fps=30,format=yuv444p[match];
      [3:v]trim=end_frame=132,setpts=PTS-STARTPTS,format=yuva444p,fade=t=in:st=0.15:d=0.55:alpha=1,fade=t=out:st=2.9:d=0.73:alpha=1[card];
      [open][card]overlay=format=yuv444:shortest=1,fps=30[title];
      [title][pair]xfade=transition=fade:offset=3.4:duration=1.0,fps=30[intro];
      [intro][match]xfade=transition=fade:offset=11.6:duration=1.0,fps=30,
       fade=t=in:st=0:d=0.36,fade=t=out:st=17.55:d=0.45,format=yuv420p[film]" \
    -map "[film]" -an -c:v libx264 -preset fast -tune animation -threads 3 -crf 14 \
    -level 4.1 -profile:v high -x264-params 'keyint=180:ref=4:aq-mode=3:aq-strength=0.84:force-cfr=1' \
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 -frames:v 540 "work/reel/$i.mp4"
done
if [[ $# -gt 0 && "$1" != join ]];then exit 0;fi
printf "file '0.mp4'\nfile '1.mp4'\nfile '2.mp4'\n" >work/reel/sequence.txt
ffmpeg -loglevel warning -y -f concat -safe 0 -i work/reel/sequence.txt -an -c:v copy -movflags +faststart \
  -metadata title="Crown & Cinder · Three Realms" -metadata comment="Whispering Wood, Highspire Citadel and the Celestial Observatory" \
  work/Crown-and-Cinder-Three-Realms.mp4
