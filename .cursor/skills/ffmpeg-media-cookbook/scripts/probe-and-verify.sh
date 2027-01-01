#!/usr/bin/env bash
# Compact ffprobe summary for pre-flight inspection and post-encode verification.
# Usage: bash probe-and-verify.sh <media-file>
set -euo pipefail
FILE="${1:?Usage: bash probe-and-verify.sh <media-file>}"
if [[ ! -f "$FILE" ]]; then
  echo "Error: file not found: $FILE" >&2
  exit 1
fi
echo "=== FILE: $FILE ($(du -h "$FILE" | cut -f1)) ==="
ffprobe -v error -show_entries format=format_name,duration,size,bit_rate   -show_entries stream=index,codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate,channels   -of default=noprint_wrappers=1 "$FILE"
