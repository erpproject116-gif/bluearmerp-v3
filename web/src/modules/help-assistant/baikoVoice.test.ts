import { describe, expect, it } from "vitest";
import { BAIKO_VOICE_BITRATE, pickBaikoVoiceMime } from "./baikoVoice";

describe("pickBaikoVoiceMime", () => {
  it("prefers webm opus on Chromium", () => {
    const mime = pickBaikoVoiceMime(
      (m) => m === "audio/webm;codecs=opus" || m === "audio/mp4",
      "Mozilla/5.0 Chrome/120.0.0.0",
    );
    expect(mime).toBe("audio/webm;codecs=opus");
  });

  it("prefers mp4 on Safari", () => {
    const mime = pickBaikoVoiceMime(
      (m) => m === "audio/mp4" || m === "audio/webm;codecs=opus",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15",
    );
    expect(mime).toBe("audio/mp4");
  });

  it("exports 32 kbps bitrate", () => {
    expect(BAIKO_VOICE_BITRATE).toBe(32_000);
  });
});
