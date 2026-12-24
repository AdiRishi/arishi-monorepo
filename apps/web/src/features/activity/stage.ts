import type { Day } from "./days";
import { clamp } from "./noise";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A drawing laid out for one box size. Its coordinates are CSS pixels from the box's top left. */
export interface Drawing {
  /** How long the drawing takes to make. */
  readonly seconds: number;
  /** Whether something in the finished drawing keeps moving. */
  readonly moves: boolean;
  /**
   * Paints the drawing on a clear canvas. `progress` runs from 0 to 1 and never goes back,
   * except to 0 to start again. Returns where the pencil is, if one is at work.
   */
  paint(ctx: CanvasRenderingContext2D, progress: number, marked: Day | undefined): Point | null;
  dayAt(point: Point): Day | undefined;
}

/** Lays a drawing out. It may take several frames, and stops early once `signal` aborts. */
export type Layout = (
  days: readonly Day[],
  size: { readonly width: number; readonly height: number },
  signal: AbortSignal,
) => Promise<Drawing>;

/** How much of the drawing must be on screen for it to begin. */
const ARRIVED = 0.3;

/** Canvas pixels per CSS pixel, capped where more adds nothing. */
const pixelRatio = () => clamp(devicePixelRatio, 1, 2);

export function createLayer(width: number, height: number) {
  const canvas = document.createElement("canvas");
  const scale = pixelRatio();
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("A 2D canvas context is unavailable");
  ctx.scale(scale, scale);
  return { canvas, ctx, scale };
}

export const monoFont = (weight: number, size: number) =>
  `${weight} ${size}px "Geist Mono", ui-monospace, Menlo, monospace`;

/**
 * Draws the year in `canvas` when the reader reaches it, and again at each new width. Returns
 * how to start over and how to stop.
 */
export function startStage({
  canvas,
  pencil,
  days,
  layout,
  onPoint,
}: {
  canvas: HTMLCanvasElement;
  pencil: SVGSVGElement | null;
  days: readonly Day[];
  layout: Layout;
  /** Called with the day under the pointer once the drawing is finished. */
  onPoint: (day: Day | undefined) => void;
}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("A 2D canvas context is unavailable");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stopped = new AbortController();

  let relaid = new AbortController();
  let width = 0;
  let scale = 1;
  let drawing: Drawing | undefined;
  let startedAt: number | undefined;
  let finished = false;
  let near = false;
  let visible = false;
  let marked: Day | undefined;
  let raf = 0;

  const paint = (progress: number) => {
    if (!drawing) return;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const tip = drawing.paint(ctx, progress, marked);
    if (!pencil) return;
    pencil.style.opacity = tip ? "1" : "0";
    if (tip)
      pencil.style.transform = `translate(${tip.x}px, ${tip.y - pencil.getBoundingClientRect().height}px)`;
  };

  const frame = (now: number) => {
    if (!drawing) return;
    if (!finished) {
      startedAt ??= now;
      const progress = reduce ? 1 : clamp((now - startedAt) / 1000 / drawing.seconds);
      finished = progress === 1;
      paint(progress);
    } else paint(1);
    if (!finished || (visible && drawing.moves && !reduce)) raf = requestAnimationFrame(frame);
  };

  const run = () => {
    cancelAnimationFrame(raf);
    // The drawing waits for the reader. Once it has begun, it runs to the end.
    if (drawing && (visible || startedAt !== undefined)) raf = requestAnimationFrame(frame);
  };

  const point = (day: Day | undefined) => {
    if (day === marked) return;
    marked = day;
    onPoint(day);
    if (finished) run();
  };

  const replay = () => {
    startedAt = undefined;
    finished = false;
    point(undefined);
    run();
  };

  const lay = async () => {
    const box = canvas.getBoundingClientRect();
    if (!near || box.width === 0 || box.width === width) return;
    width = box.width;
    relaid.abort();
    relaid = new AbortController();
    const signal = AbortSignal.any([relaid.signal, stopped.signal]);
    await Promise.allSettled([400, 500].map((weight) => document.fonts.load(monoFont(weight, 12))));
    if (signal.aborted) return;
    const next = await layout(days, box, signal);
    if (signal.aborted) return;
    scale = pixelRatio();
    canvas.width = Math.ceil(box.width * scale);
    canvas.height = Math.ceil(box.height * scale);
    drawing = next;
    // A finished drawing stays finished when only its size changes.
    if (finished) paint(1);
    run();
  };
  const relay = () => {
    lay().catch(reportError);
  };

  // Laying out takes long enough to notice, so it starts a screen before the reader arrives.
  const approach = new IntersectionObserver(
    (entries) => {
      // A jump down the page can report the drawing out of reach and near in one batch.
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near = true;
      approach.disconnect();
      relay();
    },
    { rootMargin: "100% 0px" },
  );
  approach.observe(canvas);
  const arrival = new IntersectionObserver(
    (entries) => {
      // The standard lets a browser report the first sliver too, below the threshold.
      visible = (entries.at(-1)?.intersectionRatio ?? 0) >= ARRIVED;
      run();
    },
    { threshold: ARRIVED },
  );
  arrival.observe(canvas);
  const resize = new ResizeObserver(relay);
  resize.observe(canvas);

  const { signal } = stopped;
  const pointAt = ({ clientX, clientY }: MouseEvent) => {
    if (!finished || !drawing) return;
    const box = canvas.getBoundingClientRect();
    point(drawing.dayAt({ x: clientX - box.left, y: clientY - box.top }));
  };
  // A mouse points by hovering. A finger points by tapping, because it also moves to scroll.
  const hovering =
    (act: (event: PointerEvent) => void) =>
    (event: PointerEvent): void => {
      if (event.pointerType !== "touch") act(event);
    };
  canvas.addEventListener("pointermove", hovering(pointAt), { signal });
  canvas.addEventListener(
    "pointerleave",
    hovering(() => point(undefined)),
    { signal },
  );
  canvas.addEventListener("click", pointAt, { signal });

  return {
    replay,
    stop: () => {
      stopped.abort();
      cancelAnimationFrame(raf);
      approach.disconnect();
      arrival.disconnect();
      resize.disconnect();
    },
  };
}
