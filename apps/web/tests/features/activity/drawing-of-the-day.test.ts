import { expect, it } from "vitest";

import { drawingOfTheDay } from "@/features/activity/drawing-of-the-day";

const noonInSydney = (day: number) => new Date(Date.UTC(2026, 11, 24 + day, 1));

it("shows one drawing from midnight to midnight in Sydney", () => {
  for (let day = 0; day < 60; day++) {
    // Sydney is 11 hours ahead of UTC in January and February.
    const midnight = Date.UTC(2027, 0, 1 + day, -11);
    const first = drawingOfTheDay(new Date(midnight));
    const last = drawingOfTheDay(new Date(midnight + 24 * 3_600_000 - 1));
    expect(last).toBe(first);
  }
});

it("gives each drawing about half of the days without simply taking turns", () => {
  const days = Array.from({ length: 1000 }, (_, day) => drawingOfTheDay(noonInSydney(day)));

  const rubbings = days.filter((drawing) => drawing === "rubbing").length;
  const repeats = days.filter((drawing, day) => drawing === days[day - 1]).length;
  expect(rubbings).toBeGreaterThan(450);
  expect(rubbings).toBeLessThan(550);
  expect(repeats).toBeGreaterThan(450);
  expect(repeats).toBeLessThan(550);
});
