import { expect, it } from "vitest";

import { describeDay, toDays } from "@/features/activity/days";

it("leaves empty days blank, gives the busiest day full strength, and orders the rest by size", () => {
  const [none, few, more, most] = toDays([
    { date: "2026-12-21", count: 0 },
    { date: "2026-12-22", count: 3 },
    { date: "2026-12-23", count: 40 },
    { date: "2026-12-24", count: 141 },
  ]).map(({ level }) => level);

  expect(none).toBe(0);
  expect(most).toBe(1);
  expect(few).toBeGreaterThan(0);
  expect(more).toBeGreaterThan(few ?? 1);
  expect(more).toBeLessThan(1);
});

it("draws a year without contributions as blank days", () => {
  expect(toDays([{ date: "2026-12-24", count: 0 }]).map(({ level }) => level)).toEqual([0]);
});

it.each([
  [0, "Thu 24 December: no contributions"],
  [1, "Thu 24 December: 1 contribution"],
  [1200, "Thu 24 December: 1,200 contributions"],
])("describes a day with %i contributions", (count, description) => {
  const [day] = toDays([{ date: "2026-12-24", count }]);

  expect(day && describeDay(day)).toBe(description);
});
