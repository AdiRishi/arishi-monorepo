import { type Day, addDays, daysBetween, shortMonth } from "./days";
import { clamp, mix, noise, randomFrom, smoothstep } from "./noise";
import { createLayer, monoFont, type Layout, type Point } from "./stage";

/** The most calendar weeks a year of days can touch. */
const WEEKS = 54;
const HEAD = 20;
const GAP = 16;
/** Radius of the side of the lead. */
const LEAD = 17;
const GRAPHITE = [38, 37, 46] as const;

/** Weeks in columns, folded into bands so that a day stays big enough to shade. */
function calendar(days: readonly Day[], width: number) {
  const columns = width < 480 ? 14 : 27;
  const cell = width / columns;
  const band = HEAD + 7 * cell + GAP;
  const first = days[0]?.date ?? new Date(0);
  const sunday = addDays(first, -first.getUTCDay());
  const cells = new Map(days.map((day) => [daysBetween(sunday, day.date), day]));
  return {
    cell,
    band,
    bands: Math.ceil(WEEKS / columns),
    cells,
    position: (index: number): Point => {
      const week = Math.floor(index / 7);
      return {
        x: (week % columns) * cell,
        y: Math.floor(week / columns) * band + HEAD + (index % 7) * cell,
      };
    },
    indexAt: ({ x, y }: Point) => {
      const row = Math.floor(y / band);
      const weekday = Math.floor((y - row * band - HEAD) / cell);
      const column = Math.floor(x / cell);
      if (weekday < 0 || weekday > 6 || column < 0 || column >= columns) return -1;
      return (row * columns + column) * 7 + weekday;
    },
  };
}

type Calendar = ReturnType<typeof calendar>;

/** The untouched sheet: the edges each day pressed into the paper, and the months. */
function pressedSheet({ cells, cell, band, position }: Calendar, width: number, height: number) {
  const layer = createLayer(width, height);
  const { ctx } = layer;
  const inset = cell * 0.08;
  const side = cell - 2 * inset;
  ctx.lineWidth = 1;
  for (const [index, day] of cells) {
    if (day.level === 0) continue;
    const { x, y } = position(index);
    ctx.strokeStyle = `rgba(80, 60, 40, ${0.1 + 0.2 * day.level})`;
    ctx.strokeRect(x + inset, y + inset, side, side);
    ctx.strokeStyle = `rgba(255, 252, 244, ${0.5 + 0.4 * day.level})`;
    ctx.strokeRect(x + inset + 1, y + inset + 1, side, side);
  }
  ctx.font = monoFont(400, 11);
  ctx.fillStyle = "rgba(23, 22, 28, 0.72)";
  let previous = { x: -Infinity, row: -1 };
  for (const [index, day] of cells) {
    if (day.date.getUTCDate() !== 1) continue;
    const { x, y } = position(index - (index % 7));
    const row = Math.floor(y / band);
    if (row === previous.row && x - previous.x < 28) continue;
    ctx.fillText(shortMonth(day.date), x + 2, y - 7);
    previous = { x, row };
  }
  return layer;
}

/**
 * The sheet as it looks once rubbed all over. Graphite catches on the paper's grain, and more of
 * it where a day stands proud. Yields between slices so the page keeps scrolling.
 */
async function rubbedSheet(
  { cells, cell, indexAt, position }: Calendar,
  width: number,
  height: number,
  signal: AbortSignal,
) {
  const layer = createLayer(width, height);
  const { canvas, ctx, scale } = layer;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const half = cell * 0.42;
  const corner = cell * 0.1;
  let sliceStart = performance.now();
  for (let row = 0; row < canvas.height; row++) {
    if (performance.now() - sliceStart > 8) {
      await new Promise(requestAnimationFrame);
      if (signal.aborted) return layer;
      sliceStart = performance.now();
    }
    for (let column = 0; column < canvas.width; column++) {
      const x = column / scale;
      const y = row / scale;
      const index = indexAt({ x, y });
      const level = cells.get(index)?.level ?? 0;
      let inside = 0;
      let rim = 0;
      if (level > 0) {
        const at = position(index);
        const dx = Math.abs(x - at.x - cell / 2) - half + corner;
        const dy = Math.abs(y - at.y - cell / 2) - half + corner;
        const edge =
          Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) +
          Math.min(Math.max(dx, dy), 0) -
          corner +
          noise(x * 0.24, y * 0.24) -
          0.5;
        inside = smoothstep(0.6, -0.6, edge);
        rim = Math.exp((-edge * edge) / 1.5) / 2;
      }
      const along = x + y * 1.732;
      const across = x * 1.732 - y;
      const grain =
        0.5 * noise(x * 1.24, y * 1.24) +
        0.2 * noise(x * 0.42 + 40, y * 0.42) +
        0.3 * noise(across * 0.34, along * 0.022);
      const pressure =
        0.27 +
        0.07 * noise(x * 0.02, y * 0.02) +
        inside * (0.06 + 0.62 * level) +
        rim * (0.3 + 0.5 * level);
      const graphite =
        smoothstep(grain - 0.1, grain + 0.26, pressure) * (0.62 + 0.34 * inside * level);
      image.data.set([...GRAPHITE, graphite * 255], (row * canvas.width + column) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return layer;
}

/** One dab of the lead, worn unevenly at its edge. */
function leadMark() {
  const { canvas, ctx, scale } = createLayer(LEAD * 2, LEAD * 2);
  const image = ctx.createImageData(canvas.width, canvas.height);
  for (let row = 0; row < canvas.height; row++) {
    for (let column = 0; column < canvas.width; column++) {
      const x = column / scale;
      const y = row / scale;
      const reach = Math.hypot(x - LEAD, y - LEAD) / LEAD + (noise(x * 0.6, y * 0.6) - 0.5) / 2;
      image.data[(row * canvas.width + column) * 4 + 3] = 87 * smoothstep(1, 0.55, reach);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** The path of the hand: slanted strokes down and up each band, then on to the next one. */
function strokes({ bands, band, cell }: Calendar, width: number) {
  const random = randomFrom(5);
  const path: {
    readonly from: Point;
    readonly to: Point;
    readonly at: number;
    readonly end: number;
  }[] = [];
  let length = 0;
  for (let row = 0; row < bands; row++) {
    const top = row * band + HEAD - 8;
    const bottom = row * band + HEAD + 7 * cell + 8;
    let from: Point | undefined;
    let up = false;
    for (let x = -26; x < width + 24; x += 11) {
      const wander = Math.sin(x * 0.045 + row) * 9;
      const reach = random() * 16 - 8;
      const to = up
        ? { x: x - 26, y: bottom + reach + wander }
        : { x: x + 26, y: top + reach + wander * 0.6 };
      if (from) {
        const end = length + Math.hypot(to.x - from.x, to.y - from.y);
        path.push({ from, to, at: length, end });
        length = end;
      }
      from = to;
      up = !up;
    }
  }
  return { path, length };
}

/**
 * Each day is pressed into the paper, deeper on a busy day, and a pencil rubbed over the sheet
 * brings the year out.
 */
export const layRubbing: Layout = async (days, { width, height }, signal) => {
  const grid = calendar(days, width);
  const sheet = pressedSheet(grid, width, height);
  const rubbed = await rubbedSheet(grid, width, height, signal);
  const covered = createLayer(width, height);
  const graphite = createLayer(width, height);
  const lead = leadMark();
  const { path, length } = strokes(grid, width);
  let random = randomFrom(7);
  let stroke = 0;
  const start = path[0]?.from ?? { x: 0, y: 0 };
  let tip = start;

  const rubTo = (to: Point) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - tip.x, to.y - tip.y) / 4));
    for (let step = 1; step <= steps; step++) {
      covered.ctx.drawImage(
        lead,
        mix(tip.x, to.x, step / steps) - LEAD + random() * 2 - 1,
        mix(tip.y, to.y, step / steps) - LEAD + random() * 2 - 1,
        LEAD * 2,
        LEAD * 2,
      );
    }
    tip = to;
  };

  return {
    seconds: 8,
    moves: false,
    paint(ctx, progress) {
      if (progress === 0) {
        covered.ctx.clearRect(0, 0, width, height);
        random = randomFrom(7);
        stroke = 0;
        tip = start;
      }
      const reached = progress * length;
      for (let current = path[stroke]; current; current = path[stroke]) {
        const { from, to, at } = current;
        const along = clamp((reached - at) / (current.end - at));
        rubTo({ x: mix(from.x, to.x, along), y: mix(from.y, to.y, along) });
        if (along < 1) break;
        stroke++;
        // The hand lifts between bands instead of rubbing its way to the next one.
        tip = path[stroke]?.from ?? tip;
      }
      graphite.ctx.globalCompositeOperation = "copy";
      graphite.ctx.drawImage(covered.canvas, 0, 0, width, height);
      graphite.ctx.globalCompositeOperation = "source-in";
      graphite.ctx.drawImage(rubbed.canvas, 0, 0, width, height);
      ctx.drawImage(sheet.canvas, 0, 0, width, height);
      ctx.drawImage(graphite.canvas, 0, 0, width, height);
      return progress < 1 ? { x: clamp(tip.x, 0, width), y: tip.y } : null;
    },
    dayAt: (point) => grid.cells.get(grid.indexAt(point)),
  };
};
