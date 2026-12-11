import test from "node:test";
import assert from "node:assert/strict";
import { dueNight } from "./reminders.js";

test("weekly reminder window crosses midnight and handles clock changes", () => {
  const due = (time: string, now: string) =>
    dueNight(
      { nightZone: "America/New_York", nightDay: 0, nightTime: time },
      new Date(now),
    );
  assert.equal(
    due("00:15", "2026-01-04T04:45Z"),
    "2026-01-04T00:15@America/New_York",
  );
  assert.equal(due("00:15", "2026-01-04T04:51Z"), null);
  assert.equal(due("02:15", "2026-03-08T06:45Z"), null);
  assert.equal(
    due("03:15", "2026-03-08T06:45Z"),
    "2026-03-08T03:15@America/New_York",
  );
  for (const hour of ["05", "06"])
    assert.equal(
      due("01:30", "2026-11-01T" + hour + ":00Z"),
      "2026-11-01T01:30@America/New_York",
    );
});
