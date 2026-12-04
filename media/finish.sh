#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=.private/film
poster="$out/snapshots/frame-00-at-4s.png"
ffmpeg -hide_banner -loglevel error -y -i "$poster" -vf 'scale=1500:-2,pad=1500:1000:(ow-iw)/2:(oh-ih)/2:color=0x101713' -frames:v 1 -q:v 2 media/gallery/thumbnail.jpg
ffmpeg -hide_banner -loglevel error -y -i "$out/picture.mp4" -i "$out/narration.wav" -i media/captions.srt -i "$poster" -filter_complex "[0:v][3:v]overlay=enable='eq(n,0)'[picture]" -map '[picture]' -map 1:a:0 -map 2:s:0 -c:v libx264 -preset veryfast -crf 16 -pix_fmt yuv420p -af loudnorm=I=-16:TP=-1.5:LRA=8 -c:a aac -ar 48000 -b:a 160k -c:s mov_text -metadata:s:s:0 language=eng -disposition:s:0 default -movflags +faststart "$out/AFTERSHIFT.mp4"
ffprobe -v error -show_entries 'stream=codec_type,codec_name,width,height,r_frame_rate:format=duration,size' -of json "$out/AFTERSHIFT.mp4" > "$out/probe.json"
ffmpeg -hide_banner -loglevel error -i "$out/AFTERSHIFT.mp4" -map 0:v -map 0:a -f null -
ffmpeg -hide_banner -nostats -i "$out/AFTERSHIFT.mp4" -vn -af ebur128=peak=true -f null - 2> "$out/loudness.log"
python3 media/verify.py
