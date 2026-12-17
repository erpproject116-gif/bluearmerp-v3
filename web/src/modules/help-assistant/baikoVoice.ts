/** Shared MediaRecorder → server ASR helper for Baiko composers. */

import { createSignal, onCleanup } from "solid-js";
import { transcribeVoiceClip } from "./helpApi";

const SILENCE_MS = 3000;
const MAX_MS = 30_000;
const SILENCE_RMS = 0.01;

/** Target bitrate keeps ~30s clips under the 512 KiB upload cap. */
export const BAIKO_VOICE_BITRATE = 32_000;

/** Prefer webm/ogg on Chromium; Safari/iOS need mp4. */
export function pickBaikoVoiceMime(
  isTypeSupported: (mime: string) => boolean = (m) =>
    typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m),
  ua: string = typeof navigator !== "undefined" ? navigator.userAgent : "",
): string {
  const safariOrIOS = /iPad|iPhone|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|CriOS|Edg|Chromium|Android/.test(ua));
  const candidates = safariOrIOS
    ? ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"]
    : ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/aac"];
  for (const c of candidates) {
    if (isTypeSupported(c)) return c;
  }
  return "";
}

export function createBaikoVoice(opts: {
  busy: () => boolean;
  onTranscript: (text: string) => void;
}) {
  const [recording, setRecording] = createSignal(false);
  const [voiceBusy, setVoiceBusy] = createSignal(false);
  const [voiceError, setVoiceError] = createSignal("");
  const [secondsLeft, setSecondsLeft] = createSignal(30);
  const [statusLine, setStatusLine] = createSignal("");

  let mediaRecorder: MediaRecorder | undefined;
  let mediaStream: MediaStream | undefined;
  let recordedChunks: BlobPart[] = [];
  let recordMaxTimer: number | undefined;
  let countdownTimer: number | undefined;
  let silenceTimer: number | undefined;
  let recordStartedAt = 0;
  let audioCtx: AudioContext | undefined;
  let analyser: AnalyserNode | undefined;
  let silenceRaf = 0;

  const stopMediaTracks = () => {
    if (silenceRaf) cancelAnimationFrame(silenceRaf);
    silenceRaf = 0;
    try {
      audioCtx?.close();
    } catch {
      /* ignore */
    }
    audioCtx = undefined;
    analyser = undefined;
    mediaStream?.getTracks().forEach((t) => t.stop());
    mediaStream = undefined;
  };

  const clearRecordTimers = () => {
    if (recordMaxTimer) window.clearTimeout(recordMaxTimer);
    if (countdownTimer) window.clearInterval(countdownTimer);
    if (silenceTimer) window.clearTimeout(silenceTimer);
    recordMaxTimer = undefined;
    countdownTimer = undefined;
    silenceTimer = undefined;
  };

  const finishRecording = async () => {
    clearRecordTimers();
    const rec = mediaRecorder;
    mediaRecorder = undefined;
    setRecording(false);
    setSecondsLeft(30);
    if (!rec) {
      stopMediaTracks();
      setStatusLine("");
      return;
    }
    setStatusLine("Turning voice into text…");
    const blob = await new Promise<Blob | null>((resolve) => {
      rec.onstop = () => {
        const type = rec.mimeType || (recordedChunks[0] instanceof Blob ? recordedChunks[0].type : "") || "audio/webm";
        resolve(recordedChunks.length ? new Blob(recordedChunks, { type }) : null);
        recordedChunks = [];
      };
      try {
        if (rec.state !== "inactive") {
          // Safari often needs a final data flush before stop.
          try {
            rec.requestData();
          } catch {
            /* ignore */
          }
          rec.stop();
        } else resolve(null);
      } catch {
        resolve(null);
      }
    });
    stopMediaTracks();
    if (!blob || blob.size < 256) {
      setVoiceError("No speech heard. Try again.");
      setStatusLine("");
      return;
    }
    setVoiceBusy(true);
    setVoiceError("");
    const durationMs = recordStartedAt > 0 ? Date.now() - recordStartedAt : undefined;
    recordStartedAt = 0;
    try {
      const result = await transcribeVoiceClip(blob, durationMs);
      if (!result?.text) {
        setVoiceError("Could not turn that recording into text.");
        setStatusLine("");
        return;
      }
      opts.onTranscript(result.text);
      setStatusLine("");
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : "Could not turn that recording into text.");
      setStatusLine("");
    } finally {
      setVoiceBusy(false);
    }
  };

  const watchSilence = () => {
    if (!analyser) return;
    const data = new Uint8Array(analyser.fftSize);
    const tick = () => {
      if (!analyser || !recording()) return;
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i]! - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      if (rms < SILENCE_RMS) {
        if (!silenceTimer) {
          silenceTimer = window.setTimeout(() => void finishRecording(), SILENCE_MS);
        }
      } else if (silenceTimer) {
        window.clearTimeout(silenceTimer);
        silenceTimer = undefined;
      }
      silenceRaf = requestAnimationFrame(tick);
    };
    silenceRaf = requestAnimationFrame(tick);
  };

  const startRecording = async () => {
    if (recording() || voiceBusy() || opts.busy()) return;
    setVoiceError("");
    setStatusLine("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceError("This device cannot record audio. Type your question instead.");
      return;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
        },
      });
      recordedChunks = [];
      const mime = pickBaikoVoiceMime();
      mediaRecorder = mime
        ? new MediaRecorder(mediaStream, { mimeType: mime, audioBitsPerSecond: BAIKO_VOICE_BITRATE })
        : new MediaRecorder(mediaStream, { audioBitsPerSecond: BAIKO_VOICE_BITRATE });
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
      };
      try {
        audioCtx = new AudioContext();
        if (audioCtx.state === "suspended") {
          void audioCtx.resume();
        }
        const src = audioCtx.createMediaStreamSource(mediaStream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        src.connect(analyser);
      } catch {
        analyser = undefined;
      }
      mediaRecorder.start(250);
      recordStartedAt = Date.now();
      setRecording(true);
      setSecondsLeft(30);
      setStatusLine("Listening…");
      countdownTimer = window.setInterval(() => {
        const left = Math.max(0, 30 - Math.floor((Date.now() - recordStartedAt) / 1000));
        setSecondsLeft(left);
        setStatusLine(`Listening… ${left}s left`);
      }, 250);
      recordMaxTimer = window.setTimeout(() => void finishRecording(), MAX_MS);
      watchSilence();
    } catch {
      stopMediaTracks();
      setVoiceError("Microphone permission is needed for voice messages.");
      setStatusLine("");
    }
  };

  const toggleRecording = () => {
    if (recording()) void finishRecording();
    else void startRecording();
  };

  const cancelRecording = () => {
    clearRecordTimers();
    try {
      if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    } catch {
      /* ignore */
    }
    mediaRecorder = undefined;
    recordedChunks = [];
    recordStartedAt = 0;
    setRecording(false);
    setSecondsLeft(30);
    setStatusLine("");
    stopMediaTracks();
  };

  onCleanup(() => {
    clearRecordTimers();
    try {
      if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    } catch {
      /* ignore */
    }
    stopMediaTracks();
  });

  return {
    recording,
    voiceBusy,
    voiceError,
    setVoiceError,
    toggleRecording,
    startRecording,
    stopRecording: () => void finishRecording(),
    cancelRecording,
    secondsLeft,
    statusLine,
  };
}
