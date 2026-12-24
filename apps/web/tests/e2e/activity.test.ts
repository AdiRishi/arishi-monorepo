import { exports } from "cloudflare:workers";
import { afterEach, expect, it } from "vitest";

import { setContributions } from "../support/activity-api.ts";

afterEach(() => setContributions(undefined));

const homePage = async () => {
  const response = await exports.default.fetch("https://web.test/");
  return { status: response.status, html: await response.text() };
};

it("renders the year's contributions on the server", async () => {
  setContributions([
    { date: "2026-12-23", count: 1200 },
    { date: "2026-12-24", count: 34 },
  ]);

  const { status, html } = await homePage();

  expect(status).toBe(200);
  expect(html).toContain("My year on GitHub");
  expect(html).toContain("1,234 contributions in the last year");
});

it("leaves the year out and still renders the page when the API has no contributions", async () => {
  const { status, html } = await homePage();

  expect(status).toBe(200);
  expect(html).toContain("Things I use myself");
  expect(html).not.toContain("My year on GitHub");
});
