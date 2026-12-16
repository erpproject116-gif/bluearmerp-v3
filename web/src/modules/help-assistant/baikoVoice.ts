/** Shared MediaRecorder → server ASR helper for Baiko composers. */

import { createSignal, onCleanup } from "solid-js";
import { transcribeVoiceClip } from "./helpApi";

export function createBaikoVoice(opts: {
  busy: () => boolean;
  onTranscript: (text: string) => void;
}) {
  const [recording, setRecording] = createSignal(false);
  const [voiceBusy, setVoiceBusy] = createSignal(false);
  const [voiceError, setVoiceError] = createSignal("");

  let mediaRecorder: MediaRecorder | undefined;
  let mediaStream: MediaStream | undefined;
  let recordedChunks: BlobPart[] = [];
  let recordMaxTimer: number | undefined;
  let recordStartedAt = 0;

  const stopMediaTracks = () => {
    mediaStream?.getTracks().forEach((t) => t.stop());
    mediaStream = undefined;
  };

  const clearRecordTimers = () => {
    if (recordMaxTimer) window.clearTimeout(recordMaxTimer);
    recordMaxTimer = undefined;
  };

  const finishRecording = async () => {
    clearRecordTimers();
    const rec = mediaRecorder;
    mediaRecorder = undefined;
    setRecording(false);
    if (!rec) {
      stopMediaTracks();
      return;
    }
    const blob = await new Promise<Blob | null>((resolve) => {
      rec.onstop = () => {
        const type = rec.mimeType || "audio/webm";
        resolve(recordedChunks.length ? new Blob(recordedChunks, { type }) : null);
        recordedChunks = [];
      };
      try {
        if (rec.state !== "inactive") rec.stop();
        else resolve(null);
      } catch {
        resolve(null);
      }
    });
    stopMediaTracks();
    if (!blob || blob.size < 256) {
      setVoiceError("No speech heard. Try again.");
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
        return;
      }
      opts.onTranscript(result.text);
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : "Could not turn that recording into text.");
    } finally {
      setVoiceBusy(false);
    }
  };

  const startRecording = async () => {
    if (recording() || voiceBusy() || opts.busy()) return;
    setVoiceError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceError("This device cannot record audio. Type your question instead.");
      return;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";
      mediaRecorder = mime ? new MediaRecorder(mediaStream, { mimeType: mime }) : new MediaRecorder(mediaStream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
      };
      mediaRecorder.start(250);
      recordStartedAt = Date.now();
      setRecording(true);
      recordMaxTimer = window.setTimeout(() => void finishRecording(), 30_000);
    } catch {
      stopMediaTracks();
      setVoiceError("Microphone permission is needed for voice messages.");
    }
  };

  const toggleRecording = () => {
    if (recording()) void finishRecording();
    else void startRecording();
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

  return { recording, voiceBusy, voiceError, setVoiceError, toggleRecording };
}
