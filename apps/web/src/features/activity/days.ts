import type { Contributions } from "@repo/contracts/activity";

const DAY = 86_400_000;

export interface Day {
  readonly date: Date;
  readonly count: number;
  /** How dark or bright to draw the day, from 0 for no contributions to 1 for the most. */
  readonly level: number;
}

/**
 * A few days are many times busier than the rest, so a level averages the day's size with its
 * rank. Either alone would leave most days looking the same.
 */
export function toDays(contributions: Contributions): readonly Day[] {
  const ranked = contributions.flatMap(({ count }) => (count > 0 ? [count] : []));
  ranked.sort((a, b) => a - b);
  const most = ranked.at(-1) ?? 0;
  return contributions.map(({ date, count }) => ({
    date: new Date(date),
    count,
    level:
      count > 0
        ? (Math.sqrt(count / most) + (ranked.lastIndexOf(count) + 1) / ranked.length) / 2
        : 0,
  }));
}

export const daysBetween = (from: Date, to: Date) =>
  Math.round((to.getTime() - from.getTime()) / DAY);

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY);

const month = new Intl.DateTimeFormat("en-AU", { month: "long", timeZone: "UTC" });

/** The month as three letters. The locale's own short form gives September four. */
export const shortMonth = (date: Date) => month.format(date).slice(0, 3);

const fullDate = new Intl.DateTimeFormat("en-AU", {
  weekday: "short",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const plural = (count: number) => (count === 1 ? "contribution" : "contributions");

export const describeDay = ({ date, count }: Day) =>
  `${fullDate.format(date)}: ${count === 0 ? "no" : count.toLocaleString("en-AU")} ${plural(count)}`;

export function describeYear(contributions: Contributions) {
  const total = contributions.reduce((sum, { count }) => sum + count, 0);
  return `${total.toLocaleString("en-AU")} ${plural(total)} in the last year`;
}
