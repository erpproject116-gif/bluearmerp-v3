package copilot

import (
	"encoding/binary"
	"testing"
)

func makeSilentWAV(seconds float64, sampleRate int) []byte {
	nSamples := int(seconds * float64(sampleRate))
	dataSize := nSamples * 2
	buf := make([]byte, 44+dataSize)
	copy(buf[0:4], "RIFF")
	binary.LittleEndian.PutUint32(buf[4:8], uint32(36+dataSize))
	copy(buf[8:12], "WAVE")
	copy(buf[12:16], "fmt ")
	binary.LittleEndian.PutUint32(buf[16:20], 16)
	binary.LittleEndian.PutUint16(buf[20:22], 1) // PCM
	binary.LittleEndian.PutUint16(buf[22:24], 1) // mono
	binary.LittleEndian.PutUint32(buf[24:28], uint32(sampleRate))
	binary.LittleEndian.PutUint32(buf[28:32], uint32(sampleRate*2))
	binary.LittleEndian.PutUint16(buf[32:34], 2)
	binary.LittleEndian.PutUint16(buf[34:36], 16)
	copy(buf[36:40], "data")
	binary.LittleEndian.PutUint32(buf[40:44], uint32(dataSize))
	// silence already zero
	return buf
}

func makeToneWAV(seconds float64, sampleRate int, amp int16) []byte {
	buf := makeSilentWAV(seconds, sampleRate)
	data := buf[44:]
	for i := 0; i+1 < len(data); i += 2 {
		binary.LittleEndian.PutUint16(data[i:i+2], uint16(amp))
		if amp > 0 {
			amp = -amp
		} else {
			amp = -amp
		}
	}
	return buf
}

func TestMeasureVoiceClip_WAV10s(t *testing.T) {
	raw := makeToneWAV(10, 8000, 1000)
	sec, err := measureVoiceClip(raw, "audio/wav", "x.wav")
	if err != nil {
		t.Fatal(err)
	}
	if sec < 9 || sec > 11 {
		t.Fatalf("seconds=%d", sec)
	}
}

func TestMeasureVoiceClip_WAV31sRejected(t *testing.T) {
	raw := makeToneWAV(31, 8000, 1000)
	_, err := measureVoiceClip(raw, "audio/wav", "x.wav")
	if err != errVoiceTooLong {
		t.Fatalf("got %v want too long", err)
	}
}

func TestMeasureVoiceClip_SilentWAV(t *testing.T) {
	raw := makeSilentWAV(2, 8000)
	_, err := measureVoiceClip(raw, "audio/wav", "x.wav")
	if err != errVoiceSilent {
		t.Fatalf("got %v want silent", err)
	}
}

func TestMeasureVoiceClip_Unreadable(t *testing.T) {
	_, err := measureVoiceClip([]byte("not-audio"), "audio/webm", "x.webm")
	if err != errVoiceDurationUnreadable {
		t.Fatalf("got %v want unreadable", err)
	}
}
