export type RecordingDecision = "continue" | "silence" | "no-speech" | "maximum";

// Each detector belongs to one recording; volume is normalized RMS (0 to 1).
export function createVoiceSilenceDetector(silenceMs: number) {
  let baselineTotal = 0;
  let baselineCount = 0;
  let speechDetected = false;
  let silenceStarted: number | null = null;

  return (elapsedMs: number, volume: number): RecordingDecision => {
    if (elapsedMs >= 12_000) return "maximum";
    if (elapsedMs < 400) {
      baselineTotal += volume;
      baselineCount += 1;
      return "continue";
    }
    const baseline = baselineCount ? baselineTotal / baselineCount : 0;
    const threshold = Math.max(0.01, baseline * 2);
    if (volume > threshold) {
      speechDetected = true;
      silenceStarted = null;
    } else if (speechDetected && silenceStarted === null) {
      silenceStarted = elapsedMs;
    }
    if (!speechDetected && elapsedMs >= 6_000) return "no-speech";
    if (elapsedMs >= 1_000 && silenceStarted !== null && elapsedMs - silenceStarted >= silenceMs) {
      return "silence";
    }
    return "continue";
  };
}