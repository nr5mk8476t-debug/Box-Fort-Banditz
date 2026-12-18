// RB8: the day and night clock (Blake: 3 minutes of day, 1 minute 30 of night).
import { test } from "node:test";
import assert from "node:assert/strict";
import { timeOfDay, clockText, CLOCK } from "../src/sim/clock.ts";

test("three minutes of day, then a minute and a half of night, over and over; nearly eight days in a 35 minute match", () => {
  assert.deepEqual([CLOCK.day, CLOCK.night], [180, 90]);
  assert.deepEqual(timeOfDay(0), { day: 1, night: false, into: 0, left: 180, phase: "day" });
  assert.equal(timeOfDay(179 * 60).night, false);
  assert.deepEqual(timeOfDay(180 * 60), { day: 1, night: true, into: 0, left: 90, phase: "night" });
  assert.equal(timeOfDay(269 * 60).night, true);
  assert.deepEqual(timeOfDay(270 * 60), { day: 2, night: false, into: 0, left: 180, phase: "day" });
  assert.equal(timeOfDay(35 * 60 * 60 - 1).day, 8);
  // the same tick gives the same time for everyone, and the time never runs backwards within a day or a night
  for (let t = 1; t < 600 * 60; t += 7) { const a = timeOfDay(t - 1), b = timeOfDay(t); if (a.night === b.night && a.day === b.day) assert.ok(b.left < a.left); }
});
test("the clock reads like a clock", () => {
  assert.equal(clockText(timeOfDay(0)), "DAY 1 · 3:00");
  assert.equal(clockText(timeOfDay(113 * 60)), "DAY 1 · 1:07");
  assert.equal(clockText(timeOfDay((180 + 45) * 60)), "NIGHT 1 · 0:45");
  assert.equal(clockText(timeOfDay(270 * 60 + 30)), "DAY 2 · 3:00");
});
