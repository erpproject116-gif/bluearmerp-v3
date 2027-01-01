---
name: ffmpeg-media-cookbook
description: Use when writing FFmpeg commands or processing, compressing, trimming, concatenating, normalizing audio, or verifying video/audio files locally.
---

# FFmpeg Media Cookbook (Probe → Run → Verify)

Inspired by: `n0an/ffmpeg-skill` (MIT) and `donghaozhang/ffmpeg-claude-skill`.

Handle both **command-text requests** (copy-paste one-liners, CI scripts, flag explanations) and **actual local media processing** safely, deterministically, and with mobile/web playback compatibility built in.

## 1. Mandatory Probe → Run → Verify Loop
When processing an actual media file on disk, never run blind FFmpeg commands:
1. **Probe first:** Run `ffprobe` (or `scripts/probe-and-verify.sh <input>`) to inspect codec, pixel format, resolution, FPS, duration, rotation metadata, and audio sample rate/channels.
2. **Never overwrite the source:** Write to a new output path (e.g., `clip_1080p.mp4`) so the original file is always preserved.
3. **Verify after encoding:** Re-run `ffprobe` on the output to confirm non-zero size, valid duration, expected codec/pixel format, and audio/video sync.

## 2. Universal Compatibility Defaults (Prevent Broken Playback)
Whenever targeting web browsers, Android, iOS, WhatsApp, or Discord with H.264 MP4, ALWAYS include:
- `-c:v libx264 -pix_fmt yuv420p` (10-bit or `yuv444p` breaks hardware decoders on phones and Safari).
- `-movflags +faststart` (moves the `moov` atom to the front for instant web streaming).
- Even dimensions: `-vf "scale=trunc(iw/2)*2:trunc(ih/2)*2"` (or `scale=-2:1080` — `libx264` fails on odd pixel widths/heights).
- Audio: `-c:a aac -b:a 128k -ar 48000 -ac 2`.

## 3. Battle-Tested Recipes

### A. Size-Optimized 1080p Compression (Retain High Quality)
```bash
ffmpeg -y -i input.mp4 \
  -vf "scale='min(1920,iw)':'-2'" \
  -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p \
  -c:a aac -b:a 128k -movflags +faststart output_1080p.mp4
```
*(CRF guide: `18` visually lossless, `20–22` high quality / great size, `24–26` aggressive web/chat compression.)*

### B. Fast Lossless Trim vs Frame-Accurate Trim
```bash
# Lossless (instant, cuts on nearest keyframe)
ffmpeg -y -ss 00:00:12 -to 00:00:45 -i input.mp4 -c copy trim_fast.mp4

# Frame-accurate (re-encodes cleanly with exact start/end)
ffmpeg -y -ss 00:00:12.500 -to 00:00:45.200 -i input.mp4 \
  -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart trim_exact.mp4
```

### C. Concatenate Multiple Clips (Same Codec/Params)
```bash
# Create list.txt with lines: file 'clip1.mp4'
ffmpeg -y -f concat -safe 0 -i list.txt -c copy joined.mp4
```
*(If clips differ in resolution/FPS, normalize them first or use `concat=n=2:v=1:a=1` filtergraph.)*

### D. Audio Loudness Normalization (Podcast / Social Standard -16 LUFS)
```bash
ffmpeg -y -i input.mp4 -c:v copy -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:a aac -b:a 160k normalized.mp4
```

### E. Mix Background Music Under Narration (With Auto-Fade)
```bash
ffmpeg -y -i voice.mp4 -stream_loop -1 -i music.mp3 \
  -filter_complex "[1:a]volume=0.14,afade=t=in:d=1.5[bg];[0:a][bg]amix=inputs=2:duration=first:dropout_transition=2[aout]" \
  -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 160k -shortest mixed.mp4
```

### F. Burn-In Subtitles (SRT/ASS)
```bash
ffmpeg -y -i input.mp4 -vf "subtitles=captions.srt:force_style='Fontsize=20,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2'" \
  -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a copy -movflags +faststart subtitled.mp4
```

### G. Image Sequence → MP4 & 3×3 Visual QA Contact Sheet
```bash
# PNG sequence to 30fps MP4
ffmpeg -y -framerate 30 -i frame_%05d.png -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart out.mp4

# 3x3 contact sheet for fast visual QA (9 frames evenly spaced)
ffmpeg -y -i out.mp4 -vf "fps=9/$(ffprobe -v error -show_entries format=duration -of csv=p=0 out.mp4),scale=480:-1,tile=3x3" -frames:v 1 contact_sheet.png
```

### H. Crisp High-Quality GIF (Two-Pass Palette)
```bash
ffmpeg -y -i input.mp4 -vf "fps=15,scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse=dither=bayer" out.gif
```

## 4. Common Pitfalls & Fixes
- **Odd dimension error (`height not divisible by 2`):** Always use `-2` instead of `-1` in `scale=1920:-2`.
- **Black screen in QuickTime / WhatsApp:** Missing `-pix_fmt yuv420p`.
- **Slow seek before input:** Put `-ss` *before* `-i` for fast input seeking; put `-ss` *after* `-i` only when troubleshooting broken timestamps.
- **Wrong aspect ratio after phone video edit:** Modern FFmpeg auto-rotates, so avoid double-rotating unless `-noautorotate` is explicitly passed.

## 5. Done Definition
- [ ] Input probed with `ffprobe` before encoding (when running locally).
- [ ] Output written to a non-destructive path with `yuv420p` + `+faststart` for H.264 MP4 deliverables.
- [ ] Output verified with `ffprobe` (duration, resolution, codecs, file size) and, for visual edits, spot-checked with a frame or contact sheet.
