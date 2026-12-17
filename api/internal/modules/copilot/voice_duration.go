package copilot

import (
	"encoding/binary"
	"errors"
	"math"
)

var (
	errVoiceDurationUnreadable = errors.New("unreadable audio duration")
	errVoiceTooLong            = errors.New("recording longer than 30 seconds")
	errVoiceSilent             = errors.New("silent recording")
)

const voiceDurationToleranceSec = 1.0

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
	case "mp4":
		dur, err = mp4DurationSeconds(raw)
		if err != nil {
			return 0, errVoiceDurationUnreadable
		}
	default:
		// webm and unknown — WebM/EBML Duration or cluster timecodes + SimpleBlock.
		dur, err = webmDurationSeconds(raw)
		if err != nil {
			return 0, errVoiceDurationUnreadable
		}
	}
	if dur <= 0 {
		return 0, errVoiceDurationUnreadable
	}
	if dur > float64(maxVoiceSecondsHard)+voiceDurationToleranceSec {
		return 0, errVoiceTooLong
	}
	sec := int(math.Ceil(dur))
	if sec < 1 {
		return 0, errVoiceDurationUnreadable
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

// Segment-level element IDs (Matroska). An unknown-size Cluster ends when the
// next one of these appears at the same nesting level.
func isWebMSegmentLevelID(id uint32) bool {
	switch id {
	case 0x114D9B74, // SeekHead
		0x1549A966, // Info
		0x1654AE6B, // Tracks
		0x1F43B675, // Cluster
		0x1C53BB6B, // Cues
		0x1941A469, // Attachments
		0x1254C367, // Tags
		0x1043A770: // Chapters
		return true
	default:
		return false
	}
}

func webmDurationSeconds(raw []byte) (float64, error) {
	if len(raw) < 4 {
		return 0, errVoiceDurationUnreadable
	}
	scale := 1_000_000.0
	var durationNs float64
	foundDur := false
	var maxEndNs float64

	var walk func(b []byte)
	walk = func(b []byte) {
		off := 0
		for off < len(b) {
			id, idLen := readVintID(b[off:])
			if idLen == 0 {
				off++
				continue
			}
			sizeOff := off + idLen
			size, sizeLen, unknown := readVintSize(b[sizeOff:])
			if sizeLen == 0 {
				break
			}
			payloadOff := sizeOff + sizeLen
			var val []byte
			var nextOff int
			if unknown {
				end := findUnknownWebMEnd(b, payloadOff, id)
				val = b[payloadOff:end]
				nextOff = end
			} else {
				if payloadOff+size > len(b) {
					break
				}
				val = b[payloadOff : payloadOff+size]
				nextOff = payloadOff + size
			}
			switch id {
			case 0x2AD7B1: // TimecodeScale
				if v, ok := ebmlUint(val); ok && v > 0 {
					scale = float64(v)
				}
			case 0x4489: // Duration
				if f, ok := ebmlFloat(val); ok && f > 0 {
					durationNs = f * scale
					foundDur = true
				}
			case 0x1F43B675: // Cluster
				walkClusterChildren(val, scale, 0, &maxEndNs)
			}
			// Recurse into Segment / Info / Tracks / Cues masters.
			if id == 0x18538067 || id == 0x1549A966 || id == 0x1C53BB6B {
				walk(val)
			}
			off = nextOff
		}
	}
	walk(raw)

	if foundDur {
		return durationNs / 1e9, nil
	}
	if maxEndNs > 0 {
		return maxEndNs / 1e9, nil
	}
	return 0, errVoiceDurationUnreadable
}

// findUnknownWebMEnd returns the offset where an unknown-size element ends.
// Segment → EOF. Cluster → next Segment-level sibling.
func findUnknownWebMEnd(b []byte, start int, parentID uint32) int {
	if parentID == 0x18538067 { // Segment
		return len(b)
	}
	off := start
	for off < len(b) {
		id, idLen := readVintID(b[off:])
		if idLen == 0 {
			off++
			continue
		}
		if parentID == 0x1F43B675 && isWebMSegmentLevelID(id) {
			return off
		}
		sizeOff := off + idLen
		size, sizeLen, unknown := readVintSize(b[sizeOff:])
		if sizeLen == 0 {
			return len(b)
		}
		payloadOff := sizeOff + sizeLen
		if unknown {
			end := findUnknownWebMEnd(b, payloadOff, id)
			off = end
			continue
		}
		if payloadOff+size > len(b) {
			return len(b)
		}
		off = payloadOff + size
	}
	return len(b)
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func walkClusterChildren(cluster []byte, scale float64, clusterTC uint64, maxEndNs *float64) {
	off := 0
	tc := clusterTC
	for off < len(cluster) {
		id, idLen := readVintID(cluster[off:])
		if idLen == 0 {
			off++
			continue
		}
		sizeOff := off + idLen
		size, sizeLen, unknown := readVintSize(cluster[sizeOff:])
		if sizeLen == 0 {
			break
		}
		payloadOff := sizeOff + sizeLen
		var val []byte
		var nextOff int
		if unknown {
			// Inside a sized cluster buffer, unknown child runs to end of buffer.
			val = cluster[payloadOff:]
			nextOff = len(cluster)
		} else {
			if payloadOff+size > len(cluster) {
				break
			}
			val = cluster[payloadOff : payloadOff+size]
			nextOff = payloadOff + size
		}
		switch id {
		case 0xE7: // Cluster Timecode
			if v, ok := ebmlUint(val); ok {
				tc = v
			}
		case 0xA3: // SimpleBlock
			noteBlockEnd(val, tc, scale, maxEndNs)
		case 0xA0: // BlockGroup
			walkBlockGroup(val, tc, scale, maxEndNs)
		}
		off = nextOff
	}
}

func walkBlockGroup(group []byte, clusterTC uint64, scale float64, maxEndNs *float64) {
	off := 0
	for off < len(group) {
		id, idLen := readVintID(group[off:])
		if idLen == 0 {
			off++
			continue
		}
		off += idLen
		size, sizeLen, unknown := readVintSize(group[off:])
		if sizeLen == 0 {
			break
		}
		off += sizeLen
		if unknown {
			break
		}
		if off+size > len(group) {
			break
		}
		val := group[off : off+size]
		if id == 0xA1 { // Block
			noteBlockEnd(val, clusterTC, scale, maxEndNs)
		}
		off += size
	}
}

func noteBlockEnd(block []byte, clusterTC uint64, scale float64, maxEndNs *float64) {
	if rel, ok := simpleBlockRelTC(block); ok {
		end := float64(clusterTC+rel) * scale
		if end > *maxEndNs {
			*maxEndNs = end
		}
	}
}

// simpleBlockRelTC reads the signed 16-bit timecode relative to the Cluster timecode (Matroska big-endian).
func simpleBlockRelTC(block []byte) (uint64, bool) {
	if len(block) < 3 {
		return 0, false
	}
	trackLen := 1
	if block[0]&0x80 == 0 {
		if l := vintWidth(block[0]); l > 0 {
			trackLen = l
		}
	}
	if len(block) < trackLen+2 {
		return 0, false
	}
	rel := int16(binary.BigEndian.Uint16(block[trackLen : trackLen+2]))
	if rel < 0 {
		return 0, false
	}
	return uint64(rel), true
}

func vintWidth(first byte) int {
	mask := byte(0x80)
	for n := 1; n <= 8; n++ {
		if first&mask != 0 {
			return n
		}
		mask >>= 1
	}
	return 0
}

func mp4DurationSeconds(raw []byte) (float64, error) {
	dur, scale, ok := mp4MovieHeaderDuration(raw)
	if ok && scale > 0 && dur > 0 {
		return float64(dur) / float64(scale), nil
	}
	if mehdDur, ok := mp4MehdDuration(raw); ok && scale > 0 && mehdDur > 0 {
		return float64(mehdDur) / float64(scale), nil
	}
	if sec, ok := mp4FragmentedDurationSeconds(raw); ok && sec > 0 {
		return sec, nil
	}
	return 0, errVoiceDurationUnreadable
}

func mp4MovieHeaderDuration(raw []byte) (duration, timescale uint64, ok bool) {
	var find func(b []byte, inMoov bool) bool
	find = func(b []byte, inMoov bool) bool {
		off := 0
		for off+8 <= len(b) {
			sz, hdr, body, typ, okBox := nextMP4Box(b, off)
			if !okBox {
				break
			}
			switch {
			case typ == "moov":
				if find(body, true) {
					return true
				}
			case typ == "mvhd" && inMoov:
				d, t, parsed := parseMVHD(body)
				if parsed {
					duration, timescale, ok = d, t, true
					return true
				}
			default:
				if find(body, inMoov) {
					return true
				}
			}
			off += sz
			_ = hdr
		}
		return false
	}
	find(raw, false)
	return duration, timescale, ok
}

func nextMP4Box(b []byte, off int) (size, hdr int, body []byte, typ string, ok bool) {
	if off+8 > len(b) {
		return 0, 0, nil, "", false
	}
	sz32 := binary.BigEndian.Uint32(b[off : off+4])
	typ = string(b[off+4 : off+8])
	hdr = 8
	size = int(sz32)
	if sz32 == 1 {
		if off+16 > len(b) {
			return 0, 0, nil, "", false
		}
		size = int(binary.BigEndian.Uint64(b[off+8 : off+16]))
		hdr = 16
	}
	if size < hdr || off+size > len(b) {
		return 0, 0, nil, "", false
	}
	return size, hdr, b[off+hdr : off+size], typ, true
}

func mp4MehdDuration(raw []byte) (duration uint64, ok bool) {
	var walk func(b []byte, inMvex bool) bool
	walk = func(b []byte, inMvex bool) bool {
		off := 0
		for off+8 <= len(b) {
			sz, _, body, typ, okBox := nextMP4Box(b, off)
			if !okBox {
				break
			}
			switch {
			case typ == "moov" || typ == "mvex":
				if walk(body, typ == "mvex" || inMvex) {
					return true
				}
			case typ == "mehd" && inMvex:
				if len(body) < 8 {
					return false
				}
				ver := body[0]
				if ver == 0 {
					duration = uint64(binary.BigEndian.Uint32(body[4:8]))
				} else if len(body) >= 12 {
					duration = binary.BigEndian.Uint64(body[4:12])
				}
				ok = duration > 0
				return ok
			default:
				if walk(body, inMvex) {
					return true
				}
			}
			off += sz
		}
		return false
	}
	walk(raw, false)
	return duration, ok
}

// mp4FragmentedDurationSeconds sums trun sample durations / audio mdhd timescale.
func mp4FragmentedDurationSeconds(raw []byte) (float64, bool) {
	timescale := mp4AudioTimescale(raw)
	if timescale == 0 {
		timescale = 48000
	}
	defaults := mp4TrexDefaultSampleDuration(raw)
	var total uint64
	var walk func(b []byte)
	walk = func(b []byte) {
		off := 0
		for off+8 <= len(b) {
			sz, _, body, typ, okBox := nextMP4Box(b, off)
			if !okBox {
				break
			}
			switch typ {
			case "moov", "moof", "traf", "trak", "mdia", "minf", "stbl", "mvex":
				walk(body)
			case "trun":
				total += sumTRUNSampleDuration(body, defaults)
			}
			off += sz
		}
	}
	walk(raw)
	if total == 0 {
		return 0, false
	}
	return float64(total) / float64(timescale), true
}

func mp4AudioTimescale(raw []byte) uint32 {
	var scale uint32
	var walk func(b []byte, inMdia bool)
	walk = func(b []byte, inMdia bool) {
		off := 0
		for off+8 <= len(b) {
			sz, _, body, typ, okBox := nextMP4Box(b, off)
			if !okBox {
				break
			}
			switch {
			case typ == "moov" || typ == "trak" || typ == "mdia":
				walk(body, typ == "mdia" || inMdia)
			case typ == "mdhd" && inMdia:
				_, t, ok := parseMVHD(body) // same layout as mdhd for ver 0/1 timescale
				if ok && t > 0 && scale == 0 {
					scale = uint32(t)
				}
			default:
				walk(body, inMdia)
			}
			off += sz
		}
	}
	walk(raw, false)
	return scale
}

func mp4TrexDefaultSampleDuration(raw []byte) uint32 {
	var def uint32
	var walk func(b []byte)
	walk = func(b []byte) {
		off := 0
		for off+8 <= len(b) {
			sz, _, body, typ, okBox := nextMP4Box(b, off)
			if !okBox {
				break
			}
			if typ == "trex" && len(body) >= 20 {
				// ver/flags(4) + track_ID(4) + default_sample_description_index(4) + default_sample_duration(4)
				def = binary.BigEndian.Uint32(body[12:16])
			} else if typ == "moov" || typ == "mvex" {
				walk(body)
			}
			off += sz
		}
	}
	walk(raw)
	return def
}

func sumTRUNSampleDuration(body []byte, defaultDur uint32) uint64 {
	if len(body) < 8 {
		return 0
	}
	flags := binary.BigEndian.Uint32(body[0:4]) & 0xffffff
	sampleCount := binary.BigEndian.Uint32(body[4:8])
	p := 8
	if flags&0x1 != 0 { // data-offset-present
		if p+4 > len(body) {
			return 0
		}
		p += 4
	}
	if flags&0x4 != 0 { // first-sample-flags-present
		if p+4 > len(body) {
			return 0
		}
		p += 4
	}
	var sum uint64
	for i := uint32(0); i < sampleCount; i++ {
		var dur uint32
		if flags&0x100 != 0 { // sample-duration-present
			if p+4 > len(body) {
				break
			}
			dur = binary.BigEndian.Uint32(body[p : p+4])
			p += 4
		} else {
			dur = defaultDur
		}
		if flags&0x200 != 0 { // sample-size-present
			p += 4
		}
		if flags&0x400 != 0 { // sample-flags-present
			p += 4
		}
		if flags&0x800 != 0 { // sample-composition-time-offsets-present
			p += 4
		}
		sum += uint64(dur)
	}
	return sum
}

func parseMVHD(b []byte) (duration, timescale uint64, ok bool) {
	if len(b) < 20 {
		return 0, 0, false
	}
	ver := b[0]
	switch ver {
	case 0:
		if len(b) < 20 {
			return 0, 0, false
		}
		timescale = uint64(binary.BigEndian.Uint32(b[12:16]))
		duration = uint64(binary.BigEndian.Uint32(b[16:20]))
	case 1:
		if len(b) < 32 {
			return 0, 0, false
		}
		timescale = uint64(binary.BigEndian.Uint32(b[20:24]))
		duration = binary.BigEndian.Uint64(b[24:32])
	default:
		return 0, 0, false
	}
	if timescale == 0 {
		return 0, 0, false
	}
	return duration, timescale, true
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
