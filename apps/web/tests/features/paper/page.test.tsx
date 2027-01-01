import { Contributions } from "@repo/contracts/activity";
import { createAgent } from "@ui-sdk/react/agent";
import { toast } from "@ui-sdk/react/toast";
import { Schema } from "effect";
import { afterEach, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";

import { Toasts } from "@/components/toasts";
import type { Activity } from "@/features/activity/year";
import { PaperPage } from "@/features/paper/page";

import { fakeClipboard } from "../../support/clipboard";

const agent = createAgent();

/** 53 weeks from Sunday 21 December 2025. Every day has 2 contributions, except 30 on the first. */
const contributions = Schema.decodeSync(Contributions)(
  Array.from({ length: 53 * 7 }, (_, index) => ({
    date: new Date(Date.UTC(2025, 11, 21 + index)).toISOString().slice(0, 10),
    count: index === 0 ? 30 : 2,
  })),
);

function renderPage(activity: Activity | null = null) {
  return render(
    <>
      <PaperPage activity={activity} />
      <Toasts />
    </>,
  );
}

afterEach(() => {
  toast.dismiss();
  vi.restoreAllMocks();
});

it("lets an agent read the page and copy the email address", async () => {
  const clipboard = fakeClipboard();
  await renderPage();

  const onPage = agent.snapshot().filter((entry) => !entry.offPage);
  expect(onPage.map((entry) => entry.label)).toEqual([
    "About",
    "Sections",
    "Work",
    "Projects",
    "Contact",
    "P.S.",
    "Employers",
    "Copy email address",
  ]);
  expect(onPage.find((entry) => entry.label === "Employers")?.text).toContain("Freelancer.com");

  const result = await agent.act({ steps: [{ ref: "Copy email address", action: "press" }] });

  expect(result.error).toBeUndefined();
  expect(result.appeared.map((entry) => entry.label)).toEqual(["Email address copied"]);
  expect(clipboard.text).toBe("adishwar.rishi@gmail.com");
  await expect
    .element(page.getByRole("region", { name: "Notifications" }))
    .toHaveTextContent("Email address copiedadishwar.rishi@gmail.com");
});

it("takes an agent to the section it names", async () => {
  const nav = await renderTallPage();

  const result = await agent.act({ steps: [{ ref: "Work", action: "press" }] });

  expect(result.error).toBeUndefined();
  expect(location.hash).toBe("#work");
  await expect
    .element(nav.getByRole("link", { name: "Work" }))
    .toHaveAttribute("aria-current", "page");
});

it("tells the reader where to write when the browser refuses the clipboard", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
    new DOMException("Write permission denied.", "NotAllowedError"),
  );
  await renderPage();

  await userEvent.click(page.getByRole("button", { name: "Copy email address" }));

  await expect
    .element(page.getByRole("region", { name: "Notifications" }))
    .toHaveTextContent("Couldn’t copy the addressWrite to adishwar.rishi@gmail.com.");
});

it("names each employer and describes it by its dates and story", async () => {
  await renderPage();

  const employer = page
    .getByRole("list", { name: "Employers" })
    .getByRole("listitem", { name: "Airwallex" });

  await expect.element(employer).toHaveAccessibleDescription(/^2024 to now I work on Yield,/u);
});

it("reaches every control with Tab, each named, with the work history as one stop", async () => {
  await renderPage();

  const stops: HTMLElement[] = [];
  for (let presses = 0; presses < 100; presses++) {
    await userEvent.tab();
    const focused = document.activeElement;
    if (!(focused instanceof HTMLElement) || focused === document.body || stops.includes(focused))
      break;
    stops.push(focused);
  }

  for (const stop of stops) await expect.element(stop).toHaveAccessibleName();
  expect(stops.filter((stop) => stop.getAttribute("role") === "listitem")).toHaveLength(1);
  expect(stops).toContain(page.getByRole("button", { name: "Copy email address" }).element());
  expect(stops).toContain(page.getByRole("link", { name: "Contact" }).element());
});

it("marks the section the reader has scrolled to in the navigation", async () => {
  await renderPage();

  document.getElementById("projects")?.scrollIntoView();

  const nav = page.getByRole("navigation", { name: "Sections" });
  await expect
    .element(nav.getByRole("link", { name: "Projects" }))
    .toHaveAttribute("aria-current", "page");
  await expect.element(nav.getByRole("link", { name: "Work" })).not.toHaveAttribute("aria-current");
});

it("keeps a section marked after the reader dips into the next one and scrolls back", async () => {
  await renderPage();
  const nav = page.getByRole("navigation", { name: "Sections" });
  const work = nav.getByRole("link", { name: "Work" });
  const projectsTop = document.getElementById("projects")?.offsetTop ?? 0;

  scrollTo(0, projectsTop - innerHeight * 0.405);
  await expect
    .element(nav.getByRole("link", { name: "Projects" }))
    .toHaveAttribute("aria-current", "page");
  scrollTo(0, projectsTop - innerHeight * 0.45);

  await expect.element(work).toHaveAttribute("aria-current", "page");
});

it("marks the last section once the page can scroll no further", async () => {
  await renderPage();

  scrollTo(0, document.documentElement.scrollHeight);

  await expect
    .element(page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "P.S." }))
    .toHaveAttribute("aria-current", "page");
});

async function renderTallPage() {
  const { innerWidth, innerHeight } = window;
  const { href } = location;
  onTestFinished(async () => {
    history.replaceState(null, "", href);
    await page.viewport(innerWidth, innerHeight);
  });
  await page.viewport(1024, 1600);
  await renderPage();
  return page.getByRole("navigation", { name: "Sections" });
}

it("marks P.S. at the bottom after the reader interrupts a jump to Contact", async () => {
  const nav = await renderTallPage();
  const jumping = new Promise((resolve) => addEventListener("hashchange", resolve, { once: true }));
  location.hash = "contact";
  await jumping;
  document.getElementById("work")?.scrollIntoView({ behavior: "instant" });
  await expect
    .element(nav.getByRole("link", { name: "Work" }))
    .toHaveAttribute("aria-current", "page");

  scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  await expect
    .element(nav.getByRole("link", { name: "P.S." }))
    .toHaveAttribute("aria-current", "page");
});

it("tracks links on a tall screen until the reader scrolls away", async () => {
  const nav = await renderTallPage();
  const contact = nav.getByRole("link", { name: "Contact" });
  const ps = nav.getByRole("link", { name: "P.S." });
  scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  await expect.element(ps).toHaveAttribute("aria-current", "page");

  location.hash = "contact";
  await expect.element(contact).toHaveAttribute("aria-current", "page");
  document.getElementById("projects")?.scrollIntoView({ behavior: "instant" });
  await expect
    .element(nav.getByRole("link", { name: "Projects" }))
    .toHaveAttribute("aria-current", "page");
  scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  await expect.element(ps).toHaveAttribute("aria-current", "page");

  await userEvent.click(contact);
  await expect.element(contact).toHaveAttribute("aria-current", "page");
  location.hash = "ps";
  await expect.element(ps).toHaveAttribute("aria-current", "page");

  location.hash = "about";
  document.getElementById("about")?.scrollIntoView({ behavior: "instant" });
  await expect
    .element(nav.getByRole("link", { name: "About" }))
    .toHaveAttribute("aria-current", "page");

  document.getElementById("work")?.scrollIntoView({ behavior: "instant" });
  await expect
    .element(nav.getByRole("link", { name: "Work" }))
    .toHaveAttribute("aria-current", "page");
});

it.each([
  ["rubbing", "Shade it again"],
  ["lights", "Turn the lights off"],
] as const)("offers the %s to an agent by its button", async (drawing, label) => {
  await renderPage({ contributions, drawing });

  const onPage = agent.snapshot().filter((entry) => !entry.offPage);
  expect(onPage.map((entry) => entry.label)).toContain(label);
  await expect.element(page.getByText("770 contributions in the last year")).toBeVisible();
});

/** Renders the rubbing already finished, as it is for a reader who prefers reduced motion. */
async function renderFinishedRubbing() {
  const matchMedia = window.matchMedia.bind(window);
  vi.spyOn(window, "matchMedia").mockImplementation((query) =>
    matchMedia(query === "(prefers-reduced-motion: reduce)" ? "all" : query),
  );
  await renderPage({ contributions, drawing: "rubbing" });
  const canvas = document.querySelector("#projects canvas");
  if (!canvas) throw new Error("The projects section has no drawing");
  canvas.scrollIntoView({ block: "center", behavior: "instant" });
  return canvas;
}

/** The first day's square, at the top left under the month names. */
const firstDay = { x: 8, y: 28 };

it("tells the reader about the day they point at once the year is drawn", async () => {
  const canvas = await renderFinishedRubbing();
  const button = page.getByRole("button", { name: "Shade it again" });

  await vi.waitFor(async () => {
    await userEvent.hover(button);
    await userEvent.hover(canvas, { position: firstDay });
    await expect
      .element(page.getByText("Sun 21 December: 30 contributions"), { timeout: 100 })
      .toBeVisible();
  }, 10_000);

  await userEvent.hover(button);
  await expect.element(page.getByText("770 contributions in the last year")).toBeVisible();
});

it("shows the day a finger taps, but not one it scrolls from", async () => {
  const canvas = await renderFinishedRubbing();
  // The mouse stays where the last test left it, which may be over the drawing.
  await userEvent.hover(page.getByRole("link", { name: "About" }));
  const finger = (at: { x: number; y: number }, ...types: string[]) => {
    const box = canvas.getBoundingClientRect();
    const position = { clientX: box.left + at.x, clientY: box.top + at.y };
    for (const type of types)
      canvas.dispatchEvent(new PointerEvent(type, { pointerType: "touch", ...position }));
  };
  const secondDay = { x: firstDay.x, y: firstDay.y + 25 };
  const second = page.getByText("Mon 22 December: 2 contributions");

  await vi.waitFor(async () => {
    finger(secondDay, "pointerdown", "pointerup", "pointerleave", "click");
    await expect.element(second, { timeout: 100 }).toBeVisible();
  }, 10_000);
  finger(firstDay, "pointerdown", "pointermove", "pointercancel", "pointerleave");

  // Two frames, so a change of day would have reached the page.
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await expect.element(second).toBeVisible();
});
