// The posting plan's rules (days are local dates). Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { byDay, dayDate, dayKey, dayLabel, isLate, monthWeeks, nextUp, unplanned } from "../web/src/features/plan/model.ts";
import { joinWhen, splitWhen } from "../web/src/features/editor/model.ts";

const p = (over) => ({ publishAt: null, postedAt: null, status: "draft", updated: 1, ...over });

test("plan: a month is whole weeks that cover all of it, whichever day weeks start on", () => {
  for (let y = 2024; y < 2029; y++)
    for (let m = 1; m <= 12; m++)
      for (const first of [0, 1, 6]) {
        const month = `${y}-${String(m).padStart(2, "0")}`;
        const weeks = monthWeeks(month, first);
        const days = weeks.flat();
        assert.ok(weeks.every((w) => w.length === 7 && w.some((d) => d.startsWith(month))), month);
        assert.equal(dayDate(days[0]).getDay(), first);
        assert.equal(days.filter((d) => d.startsWith(month)).length, new Date(y, m, 0).getDate());
        assert.equal(new Set(days).size, days.length); // no day repeats when the clocks change
      }
});
test("plan: projects sit on their day in time order; posted ones without a date on the day they went out", () => {
  const list = [p({ id: "late", publishAt: "2026-12-28T18:00" }), p({ id: "early", publishAt: "2026-12-28T09:00" }), p({ id: "any", publishAt: "2026-12-28" }), p({ id: "out", status: "posted", postedAt: "2026-12-20" }), p({ id: "old", status: "archived", publishAt: "2026-12-28" }), p({ id: "idea" })];
  const days = byDay(list);
  assert.deepEqual(days.get("2026-12-28").map((x) => x.id), ["any", "early", "late"]);
  assert.deepEqual([...days.keys()].sort(), ["2026-12-20", "2026-12-28"]);
  assert.deepEqual(unplanned(list).map((x) => x.id), ["idea"]);
});
test("plan: late means the time has passed and it isn't posted", () => {
  const now = new Date(2026, 11, 28, 12, 0);
  assert.equal(isLate(p({ publishAt: "2026-12-28T11:59" }), now), true);
  assert.equal(isLate(p({ publishAt: "2026-12-28T12:30" }), now), false);
  assert.equal(isLate(p({ publishAt: "2026-12-28" }), now), false);
  assert.equal(isLate(p({ publishAt: "2026-12-27" }), now), true);
  assert.equal(isLate(p({ publishAt: "2026-12-27", status: "posted" }), now), false);
  assert.equal(dayLabel("2026-12-28", now), "Today");
  assert.equal(dayLabel("2026-12-29", now), "Tomorrow");
  assert.equal(dayLabel("2027-01-01", new Date(2026, 11, 31)), "Tomorrow");
  assert.equal(dayKey(dayDate("2026-03-01")), "2026-03-01");
});
test("plan: next up is what's planned and not out yet, soonest first", () => {
  const list = [p({ id: 1, publishAt: "2026-12-30" }), p({ id: 2, publishAt: "2026-12-28T18:00" }), p({ id: 3 }), p({ id: 4, publishAt: "2026-12-01", status: "posted" })];
  assert.deepEqual(nextUp(list).map((x) => x.id), [2, 1]);
});
test("plan: a date with or without a time", () => {
  assert.deepEqual(splitWhen("2026-12-28T18:00"), { date: "2026-12-28", time: "18:00" });
  assert.deepEqual(splitWhen(null), { date: "", time: "" });
  assert.equal(joinWhen("2026-12-28", ""), "2026-12-28");
  assert.equal(joinWhen("", "18:00"), "");
});
