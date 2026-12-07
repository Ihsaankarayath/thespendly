import { test } from "node:test";
import assert from "node:assert/strict";
import { createVoiceSilenceDetector } from "./voice-silence";

test("calibrates background for 400ms and requires speech louder than twice the baseline", () => {
  const detect = createVoiceSilenceDetector(2000);
  assert.equal(detect(0, 0.02), "continue");
  assert.equal(detect(399, 0.02), "continue");
  detect(400, 0.039);
  assert.equal(detect(6000, 0.02), "no-speech");
});
test("uses a minimum volume threshold even with a silent baseline", () => {
  const detect = createVoiceSilenceDetector(2000);
  detect(0, 0);
  detect(400, 0.009);
  assert.equal(detect(6000, 0), "no-speech");
});
test("does not time silence until speech, then stops after 2000 uninterrupted milliseconds", () => {
  const detect = createVoiceSilenceDetector(2000);
  detect(0, 0.002);
  assert.equal(detect(3000, 0), "continue");
  detect(3100, 0.1);
  detect(3200, 0);
  assert.equal(detect(5199, 0), "continue");
  assert.equal(detect(5200, 0), "silence");
});
test("new speech resets the silence timer", () => {
  const detect = createVoiceSilenceDetector(2000);
  detect(0, 0);
  detect(400, 0.1);
  detect(500, 0);
  detect(2400, 0.1);
  detect(2500, 0);
  assert.equal(detect(4499, 0), "continue");
  assert.equal(detect(4500, 0), "silence");
});
test("no speech stops at 6000ms, not earlier", () => {
  const detect = createVoiceSilenceDetector(2000);
  detect(0, 0.002);
  assert.equal(detect(5999, 0.002), "continue");
  assert.equal(detect(6000, 0.002), "no-speech");
});
test("automatic recording never stops before one second", () => {
  const detect = createVoiceSilenceDetector(0);
  detect(0, 0);
  detect(400, 0.1);
  assert.equal(detect(999, 0), "continue");
  assert.equal(detect(1000, 0), "silence");
});
test("continuous speech reaches the twelve-second safety limit", () => {
  const detect = createVoiceSilenceDetector(2000);
  detect(0, 0);
  assert.equal(detect(11999, 0.1), "continue");
  assert.equal(detect(12000, 0.1), "maximum");
});
test("silence duration can be adjusted to 2500 or 3000 milliseconds", () => {
  for (const silenceMs of [2500, 3000]) {
    const detect = createVoiceSilenceDetector(silenceMs);
    detect(0, 0);
    detect(400, 0.1);
    detect(500, 0);
    assert.equal(detect(500 + silenceMs - 1, 0), "continue");
    assert.equal(detect(500 + silenceMs, 0), "silence");
  }
});