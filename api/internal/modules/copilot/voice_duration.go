package copilot

import (
	"encoding/binary"
	"errors"
	"math"
	"strings"
)

var (
	errVoiceDurationUnreadable = errors.New("unreadable audio duration")
	errVoiceTooLong            = errors.New("recording longer than 30 seconds")
	errVoiceSilent             = errors.New("silent recording")
)

const voiceDurationToleranceSec = 0.5

// measureVoiceClip returns duration in whole seconds (ceil) from container headers.
// Rejects unreadable, over-limit, and (when PCM-decodable) silent clips.
func measureVoiceClip(raw []byte, contentType, filename string) (seconds int, err error) {
	kind := audioFormat(contentType, filename)
	var dur float64
	switch kind {
	case "wav":
		dur, err = wavDurationSeconds(raw)
		if err != nil {
			return 0, errVoiceDurationUnreadable
		}
		if wavLooksSilent(raw) {
			return 0, errVoiceSilent
		}
	case "ogg":
		dur, err = oggOpusDurationSeconds(raw)
		if err != nil {
			return 0, errVoiceDurationUnreadable
		}
	default:
		// webm / opus / mp4 / unknown — try WebM/EBML Duration or last Timecode.
		dur, err = webmDurationSeconds(raw)
		if err != nil {
			return 0, errVoiceDurationUnreadable
		}
	}
	if dur > float64(maxVoiceSecondsHard)+voiceDurationToleranceSec {
		return 0, errVoiceTooLong
	}
	sec := int(math.Ceil(dur))
	if sec < 1 {
		sec = 1
	}
	if sec > maxVoiceSecondsHard {
		return 0, errVoiceTooLong
	}
	return sec, nil
}

func wavDurationSeconds(raw []byte) (float64, error) {
	if len(raw) < 44 || string(raw[0:4]) != "RIFF" || string(raw[8:12]) != "WAVE" {
		return 0, errVoiceDurationUnreadable
	}
	// Scan chunks for fmt and data.
	off := 12
	var byteRate uint32
	var dataSize uint32
	var bitsPerSample uint16
	var numChannels uint16
	var sampleRate uint32
	for off+8 <= len(raw) {
		id := string(raw[off : off+4])
		sz := binary.LittleEndian.Uint32(raw[off+4 : off+8])
		off += 8
		if off+int(sz) > len(raw) {
			break
		}
		chunk := raw[off : off+int(sz)]
		switch id {
		case "fmt ":
			if len(chunk) >= 16 {
				numChannels = binary.LittleEndian.Uint16(chunk[2:4])
				sampleRate = binary.LittleEndian.Uint32(chunk[4:8])
				byteRate = binary.LittleEndian.Uint32(chunk[8:12])
				bitsPerSample = binary.LittleEndian.Uint16(chunk[14:16])
			}
		case "data":
			dataSize = sz
		}
		off += int(sz)
		if sz%2 == 1 {
			off++
		}
	}
	if byteRate == 0 && sampleRate > 0 && numChannels > 0 && bitsPerSample > 0 {
		byteRate = sampleRate * uint32(numChannels) * uint32(bitsPerSample/8)
	}
	if byteRate == 0 || dataSize == 0 {
		return 0, errVoiceDurationUnreadable
	}
	return float64(dataSize) / float64(byteRate), nil
}

func wavLooksSilent(raw []byte) bool {
	// Find data chunk and check PCM16 RMS.
	off := 12
	for off+8 <= len(raw) {
		id := string(raw[off : off+4])
		sz := binary.LittleEndian.Uint32(raw[off+4 : off+8])
		off += 8
		if off+int(sz) > len(raw) {
			return false
		}
		if id == "data" {
			data := raw[off : off+int(sz)]
			if len(data) < 4 {
				return true
			}
			var sum float64
			n := 0
			for i := 0; i+1 < len(data); i += 2 {
				v := int16(binary.LittleEndian.Uint16(data[i : i+2]))
				sum += float64(v) * float64(v)
				n++
				if n > 48000 { // ~1s @ 48k mono
					break
				}
			}
			if n == 0 {
				return true
			}
			rms := math.Sqrt(sum / float64(n))
			return rms < 30 // near-silence for 16-bit PCM
		}
		off += int(sz)
		if sz%2 == 1 {
			off++
		}
	}
	return false
}

func oggOpusDurationSeconds(raw []byte) (float64, error) {
	if len(raw) < 27 || string(raw[0:4]) != "OggS" {
		return 0, errVoiceDurationUnreadable
	}
	// Last Ogg page granule position (bytes 6-13 LE) / 48000 for Opus.
	var lastGranule uint64
	off := 0
	for off+27 <= len(raw) {
		if string(raw[off:off+4]) != "OggS" {
			off++
			continue
		}
		granule := binary.LittleEndian.Uint64(raw[off+6 : off+14])
		nseg := int(raw[off+26])
		if off+27+nseg > len(raw) {
			break
		}
		segSize := 0
		for i := 0; i < nseg; i++ {
			segSize += int(raw[off+27+i])
		}
		if granule > lastGranule {
			lastGranule = granule
		}
		off += 27 + nseg + segSize
	}
	if lastGranule == 0 {
		return 0, errVoiceDurationUnreadable
	}
	return float64(lastGranule) / 48000.0, nil
}

func webmDurationSeconds(raw []byte) (float64, error) {
	if len(raw) < 4 {
		return 0, errVoiceDurationUnreadable
	}
	// EBML Duration (ID 0x4489) is a float in Info; also track max Timecode (ID 0xE7) + TimecodeScale.
	scale := 1_000_000.0 // default ns
	var durationNs float64
	var maxTC uint64
	foundDur := false

	scanEBML(raw, func(id uint32, val []byte) {
		switch id {
		case 0x2AD7B1: // TimecodeScale (uint)
			if v, ok := ebmlUint(val); ok && v > 0 {
				scale = float64(v)
			}
		case 0x4489: // Duration (float)
			if f, ok := ebmlFloat(val); ok && f > 0 {
				durationNs = f * scale
				foundDur = true
			}
		case 0xE7: // Timecode (uint) inside Cluster
			if v, ok := ebmlUint(val); ok && v > maxTC {
				maxTC = v
			}
		}
	})
	if foundDur {
		return durationNs / 1e9, nil
	}
	if maxTC > 0 {
		return float64(maxTC) * scale / 1e9, nil
	}
	// Fallback: reject unreadable rather than guessing from bytes.
	_ = strings.TrimSpace
	return 0, errVoiceDurationUnreadable
}

func scanEBML(raw []byte, visit func(id uint32, val []byte)) {
	off := 0
	for off < len(raw) {
		id, idLen := readVintID(raw[off:])
		if idLen == 0 {
			off++
			continue
		}
		off += idLen
		size, sizeLen, unknown := readVintSize(raw[off:])
		if sizeLen == 0 {
			break
		}
		off += sizeLen
		if unknown {
			continue
		}
		if off+size > len(raw) {
			break
		}
		val := raw[off : off+size]
		visit(id, val)
		// Recurse into master elements that commonly nest Duration/Timecode.
		if id == 0x18538067 || id == 0x1549A966 || id == 0x1F43B675 || id == 0x1C53BB6B {
			scanEBML(val, visit)
		}
		off += size
	}
}

func readVintID(b []byte) (uint32, int) {
	if len(b) == 0 {
		return 0, 0
	}
	mask := byte(0x80)
	n := 1
	for n <= 4 && n <= len(b) {
		if b[0]&mask != 0 {
			var id uint32
			for i := 0; i < n; i++ {
				id = (id << 8) | uint32(b[i])
			}
			return id, n
		}
		mask >>= 1
		n++
	}
	return 0, 0
}

func readVintSize(b []byte) (size int, n int, unknown bool) {
	if len(b) == 0 {
		return 0, 0, false
	}
	mask := byte(0x80)
	width := 1
	for width <= 8 && width <= len(b) {
		if b[0]&mask != 0 {
			if b[0] == mask && allFF(b[1:width]) {
				return 0, width, true
			}
			var v uint64
			first := b[0] & (mask - 1)
			v = uint64(first)
			for i := 1; i < width; i++ {
				v = (v << 8) | uint64(b[i])
			}
			return int(v), width, false
		}
		mask >>= 1
		width++
	}
	return 0, 0, false
}

func allFF(b []byte) bool {
	for _, x := range b {
		if x != 0xFF {
			return false
		}
	}
	return len(b) > 0
}

func ebmlUint(val []byte) (uint64, bool) {
	if len(val) == 0 || len(val) > 8 {
		return 0, false
	}
	var v uint64
	for _, b := range val {
		v = (v << 8) | uint64(b)
	}
	return v, true
}

func ebmlFloat(val []byte) (float64, bool) {
	switch len(val) {
	case 4:
		bits := binary.BigEndian.Uint32(val)
		return float64(math.Float32frombits(bits)), true
	case 8:
		bits := binary.BigEndian.Uint64(val)
		return math.Float64frombits(bits), true
	default:
		return 0, false
	}
}
