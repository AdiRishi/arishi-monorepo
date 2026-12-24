import { randomFrom } from "./noise";

export type DrawingName = "rubbing" | "lights";

const sydneyDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" });

/** Tosses a coin for each day in Sydney. Everyone who visits that day gets the same side. */
export function drawingOfTheDay(now: Date): DrawingName {
  const day = Date.parse(sydneyDate.format(now)) / 86_400_000;
  return randomFrom(day)() < 0.5 ? "rubbing" : "lights";
}
