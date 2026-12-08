import { expect, test } from "bun:test";
import { createIdlePerformance, mouthShape, poseSpring } from "./avatarBehavior";

test("vowel shapes support both scripts, closures and untimed audio", () => {
  for (const vowels of ["áíúéó", "あぎづべぽ", "ァィュェョ"]) {
    expect(Array.from(vowels, mouthShape)).toEqual(["aa", "ih", "ou", "ee", "oh"]);
  }
  for (const pause of ["", " ", "。", "っ", "ン", "m"]) expect(mouthShape(pause)).toBe("");
  expect(mouthShape(undefined)).toBe("aa");
});

test("interrupted strokes keep the current pose and settle at the latest target", () => {
  for (const rate of [8, 12, 13, 16]) {
    const stroke = poseSpring(rate);
    const rising = stroke(1, 0.1);
    expect(stroke(0, 0)).toBeCloseTo(rising);
    const settling = stroke(0, 0.04);
    expect(stroke(0.4, 0)).toBeCloseTo(settling);
    for (let i = 0; i < 90; i++) stroke(0.4, 1 / 30);
    expect(stroke(0.4, 0)).toBeCloseTo(0.4, 6);
  }
});

test("each companion starts with a different profile, blends in and avoids repeating the last activity", () => {
  const maria = createIdlePerformance("Maria", () => 0);
  const akira = createIdlePerformance("Akira", () => 0);
  expect(maria(1, true)).toBeUndefined();
  expect(maria(2, true)).toMatchObject({ name: "wave", weight: 0 });
  expect(maria(3, true)).toMatchObject({ name: "wave", weight: 1 });
  expect(akira(3, true)?.name).toBe("skyline");
  expect(maria(5, true)).toBeUndefined();
  expect(maria(10, true)?.name).toBe("sway");
});

test("interaction interrupts an activity and default mode resumes with a fresh rest period", () => {
  const idle = createIdlePerformance("Maria", () => 0);
  expect(idle(3, true)?.name).toBe("wave");
  expect(idle(3.4, false)).toBeUndefined();
  expect(idle(80, false)).toBeUndefined();
  expect(idle(81, true)).toBeUndefined();
  expect(idle(83, true)?.name).toBe("sway");
});
