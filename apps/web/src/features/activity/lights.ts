import { type Day, addDays, daysBetween, shortMonth } from "./days";
import { mix, noise, randomFrom, scatter, smoothstep } from "./noise";
import { createLayer, monoFont, type Layout, type Point } from "./stage";

type Context = CanvasRenderingContext2D;

/** Windows across each building, for the back street and then the front one. */
const STREETS = [
  [5, 4, 6, 5, 4, 5],
  [4, 6, 5, 4, 6, 5],
] as const;

const PAPER = "#f1e9da";
const STEEL = "rgb(20, 26, 48)";
const UNLIT = "rgba(150, 160, 195, 0.4)";

interface Window {
  readonly day: Day;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** The progress at which its light comes on. */
  readonly at: number;
}

interface Sign {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly at: number;
}

/** Everything the scene is measured in. `unit` is one window and its share of wall. */
function measure(width: number, height: number) {
  const unit = width / 39.4;
  const floor = unit * 1.22;
  const sky = width * 0.25;
  const front = 8 * floor + unit * 4.1;
  return {
    width,
    height,
    unit,
    floor,
    sky,
    front,
    shore: sky + front + 8 * floor + unit * 2.2,
    signSize: Math.max(10.5, unit * 1.3),
  };
}

type Scene = ReturnType<typeof measure>;

/** Outlines the painting: straight sides that wander a little, as paint does against tape. */
function tapedEdge(ctx: Context, { width, height }: Scene, coat: number, inset: number) {
  const wander = (step: number, side: number) => {
    const at = step * 0.35 + coat * 7;
    const row = side * 13 + coat;
    return inset + 11 * (0.65 * noise(at, row) + 0.35 * noise(at * 2 + 9, row * 2 + 3));
  };
  const corner = inset + 4.4;
  const steps = 60;
  const across = (step: number) => mix(corner, width - corner, step / steps);
  const down = (step: number) => mix(corner, height - corner, step / steps);
  ctx.beginPath();
  for (let step = 0; step <= steps; step++) ctx.lineTo(across(step), wander(step, 1));
  for (let step = 0; step <= steps; step++) ctx.lineTo(width - wander(step, 2), down(step));
  for (let step = steps; step >= 0; step--) ctx.lineTo(across(step), height - wander(step, 3));
  for (let step = steps; step >= 0; step--) ctx.lineTo(wander(step, 4), down(step));
  ctx.closePath();
}

function glow(ctx: Context, at: Point, inner: number, outer: number, from: string, to: string) {
  const light = ctx.createRadialGradient(at.x, at.y, inner, at.x, at.y, outer);
  light.addColorStop(0, from);
  light.addColorStop(1, to);
  ctx.fillStyle = light;
  ctx.fillRect(at.x - outer, at.y - outer, outer * 2, outer * 2);
}

function paintSky(ctx: Context, scene: Scene, random: () => number) {
  const { width, height, sky, shore } = scene;
  for (let coat = 0; coat < 9; coat++) {
    const wash = ctx.createLinearGradient(0, 0, 0, height);
    wash.addColorStop(0, "rgba(28, 38, 66, 0.36)");
    wash.addColorStop(0.5, "rgba(52, 66, 102, 0.27)");
    wash.addColorStop(0.8, "rgba(112, 92, 104, 0.2)");
    wash.addColorStop(1, "rgba(24, 30, 52, 0.36)");
    ctx.fillStyle = wash;
    tapedEdge(ctx, scene, coat, coat * 0.9);
    ctx.fill();
  }
  tapedEdge(ctx, scene, 4, 3);
  ctx.clip();
  for (let pool = 0; pool < 26; pool++) {
    const at = { x: random() * width, y: random() * shore * 0.7 };
    const reach = 30 + random() * 90;
    const tint = random() < 0.5 ? "rgba(16, 22, 44, 0.2)" : "rgba(150, 160, 190, 0.1)";
    glow(ctx, at, 0, reach, tint, "rgba(0, 0, 0, 0)");
  }
  ctx.lineWidth = 0.7;
  for (let mark = 0; mark < width * 1.5; mark++) {
    const x = random() * width * 1.1;
    const y = random() ** 1.5 * shore * 0.66;
    const reach = (8 + random() * 18) * 0.7;
    ctx.strokeStyle = `rgba(12, 15, 32, ${0.12 + random() * 0.2})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - reach, y + reach);
    ctx.stroke();
  }
  for (let star = 0; star < 46; star++) {
    ctx.fillStyle = `rgba(241, 233, 218, ${0.3 + random() * 0.55})`;
    ctx.beginPath();
    ctx.arc(random() * width, 12 + random() * sky * 1.05, 0.5 + random() * 0.8, 0, 7);
    ctx.fill();
  }
  const moon = { x: width * 0.86, y: sky * 0.38 };
  const radius = width * 0.03;
  const halo = "rgba(241, 233, 218, 0.3)";
  glow(ctx, moon, radius * 0.8, radius * 4, halo, "rgba(241, 233, 218, 0)");
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, radius, 0, 7);
  ctx.fill();
}

function paintHarbourBridge(ctx: Context, { width, unit, sky, shore }: Scene) {
  const left = width * 0.1;
  const right = width * 0.76;
  const deck = sky + unit * 3.4;
  const arch = (crown: number, foot: number) => (x: number) =>
    mix(crown, foot, (((x - left) / (right - left)) * 2 - 1) ** 2);
  const upper = arch(sky * 0.36, sky + unit * 0.6);
  const lower = arch(sky * 0.5, sky + unit * 3.6);
  ctx.strokeStyle = STEEL;
  ctx.fillStyle = STEEL;
  for (const [chord, weight] of [
    [upper, 2.6],
    [lower, 2.2],
  ] as const) {
    ctx.lineWidth = weight;
    ctx.beginPath();
    for (let x = left; x <= right; x += 3) ctx.lineTo(x, chord(x));
    ctx.stroke();
  }
  ctx.lineWidth = 0.9;
  const panels = 26;
  const panel = (right - left) / panels;
  ctx.beginPath();
  for (let index = 0; index <= panels; index++) {
    const x = left + index * panel;
    ctx.moveTo(x, upper(x));
    ctx.lineTo(x, Math.max(lower(x), deck));
    if (index === panels) break;
    const rising = index < panels / 2;
    ctx.moveTo(x, rising ? lower(x) : upper(x));
    ctx.lineTo(x + panel, rising ? upper(x + panel) : lower(x + panel));
  }
  ctx.stroke();
  ctx.fillRect(0, deck - 1, width, 4);
  for (const foot of [left, right])
    for (const offset of [-0.95, 0.2])
      ctx.fillRect(foot + offset * unit, sky - unit * 0.2, unit * 0.75, shore - sky);
}

/** The month's name on posts, dark. Its light is painted over it when the month begins. */
function paintSign(ctx: Context, text: string, x: number, roof: number, scene: Scene) {
  const { unit, signSize } = scene;
  const rail = roof - unit * 0.34;
  const half = signSize * 1.025;
  ctx.strokeStyle = "rgba(150, 160, 195, 0.6)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x - half, rail);
  ctx.lineTo(x + half, rail);
  for (const post of [-0.76, 0, 0.76]) {
    ctx.moveTo(x + post * half, rail);
    ctx.lineTo(x + post * half, roof);
  }
  ctx.stroke();
  const y = rail - signSize * 0.14;
  ctx.font = monoFont(500, signSize);
  ctx.textAlign = "center";
  ctx.fillStyle = UNLIT;
  ctx.fillText(text, x, y);
  return { text, x, y };
}

function paintWall(
  ctx: Context,
  { shore }: Scene,
  box: { readonly x: number; readonly y: number; readonly width: number },
  front: boolean,
  random: () => number,
) {
  const { x, y, width } = box;
  const [red, green, blue] = (front ? [17, 18, 27] : [34, 40, 62]).map((tone) =>
    Math.round(tone + random() * 7),
  );
  ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
  ctx.fillRect(x, y, width, shore - y);
  ctx.strokeStyle = `rgba(241, 233, 218, ${front ? 0.28 : 0.18})`;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x + 0.5, shore);
  ctx.lineTo(x + random(), y);
  ctx.lineTo(x + width, y + random() - 0.5);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, shore - y);
  ctx.clip();
  ctx.strokeStyle = "rgba(5, 6, 14, 0.4)";
  ctx.beginPath();
  for (let line = 0; line < shore - y + width; line += 3.2) {
    ctx.moveTo(x + width, y + line - width * 0.5);
    ctx.lineTo(x + width * 0.45, y + line + width * 0.2);
  }
  ctx.stroke();
  ctx.restore();
}

/** Paints a building for each of the last twelve months and returns what can be lit on it. */
function paintBuildings(ctx: Context, scene: Scene, days: readonly Day[], random: () => number) {
  const { unit, floor, front, shore } = scene;
  const last = days.at(-1)?.date ?? new Date(0);
  const first = new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() - 11, 1));
  const lightsOn = (date: Date) => 0.1 + (0.8 * daysBetween(first, date)) / 366;
  const byDate = new Map(days.map((day) => [day.date.getTime(), day]));
  const windows: Window[] = [];
  const signs: Sign[] = [];
  STREETS.forEach((street, row) => {
    const inFront = row === 1;
    const ground = inFront ? shore : shore - front + unit * 0.3;
    let x = unit * (inFront ? 1.1 : 2.2);
    street.forEach((columns, index) => {
      const month = new Date(
        Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + row * street.length + index, 1),
      );
      const width = (columns + 0.9) * unit;
      const roof = ground - Math.ceil(31 / columns) * floor - unit * (1.1 + random() * 1.1);
      paintWall(ctx, scene, { x, y: roof, width }, inFront, random);
      const text = shortMonth(month).toUpperCase();
      signs.push({ ...paintSign(ctx, text, x + width / 2, roof, scene), at: lightsOn(month) });
      for (
        let offset = 0, date = month;
        date.getUTCMonth() === month.getUTCMonth();
        offset++, date = addDays(month, offset)
      ) {
        const box = {
          x: x + unit * 0.62 + (offset % columns) * unit,
          y: roof + unit * 0.6 + Math.floor(offset / columns) * floor,
          width: unit * 0.66,
          height: floor * 0.64,
        };
        ctx.fillStyle = "rgba(120, 135, 175, 0.13)";
        ctx.fillRect(box.x, box.y, box.width, box.height);
        ctx.strokeStyle = "rgba(5, 6, 14, 0.5)";
        ctx.lineWidth = 0.6;
        ctx.strokeRect(box.x, box.y, box.width, box.height);
        const day = byDate.get(date.getTime());
        if (day) windows.push({ ...box, day, at: lightsOn(date) });
      }
      x += width + unit * (inFront ? 0.35 : 0.12);
    });
  });
  return { windows, signs };
}

function paintHarbour(ctx: Context, { width, height, shore }: Scene) {
  const water = ctx.createLinearGradient(0, shore, 0, height);
  water.addColorStop(0, "rgba(14, 17, 32, 0.85)");
  water.addColorStop(1, "rgba(24, 30, 52, 0.25)");
  ctx.fillStyle = water;
  ctx.fillRect(0, shore, width, height - shore);
}

const DIM = [168, 112, 62] as const;
const WARM = [244, 178, 84] as const;
const BRIGHT = [255, 232, 170] as const;

function lampColour(level: number) {
  const [from, to, amount] =
    level < 0.6 ? [DIM, WARM, level / 0.6] : [WARM, BRIGHT, (level - 0.6) / 0.4];
  return [0, 1, 2].map((channel) => Math.round(mix(from[channel] ?? 0, to[channel] ?? 0, amount)));
}

/** A shadow's blur is in canvas pixels, whatever the context's scale. */
function lightWindow(ctx: Context, { day, x, y, width, height }: Window, scale: number) {
  const { level } = day;
  if (level === 0) return;
  ctx.save();
  ctx.shadowColor = `rgba(255, 176, 70, ${0.25 + 0.7 * level})`;
  ctx.shadowBlur = (mix(3, 22, level) * scale) / 2;
  ctx.fillStyle = `rgba(${lampColour(level).join(", ")}, ${mix(0.5, 1, Math.sqrt(level))})`;
  ctx.fillRect(x, y, width, height);
  if (level > 0.6) ctx.fillRect(x, y, width, height);
  ctx.restore();

  const seed = daysBetween(new Date(0), day.date);
  if (scatter(seed, 3) > 0.45) return;
  ctx.fillStyle = "rgba(40, 26, 20, 0.55)";
  if (scatter(seed, 5) < 0.5) {
    ctx.fillRect(x, y, width, height * 0.3);
    return;
  }
  ctx.beginPath();
  ctx.arc(x + width * 0.55, y + height * 0.62, width * 0.16, 0, 7);
  ctx.fill();
  ctx.fillRect(x + width * 0.32, y + height * 0.76, width * 0.46, height * 0.24);
}

function lightSign(ctx: Context, { text, x, y }: Sign, size: number, scale: number) {
  ctx.save();
  ctx.font = monoFont(500, size);
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(255, 96, 64, 0.95)";
  for (const [blur, colour] of [
    [7, "#ff9a78"],
    [2.5, "#ffd9c6"],
  ] as const) {
    ctx.shadowBlur = blur * scale;
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

/**
 * Sydney at night. Each building is a month, each window a day, and a window is lit if Adi was
 * working. The lights come on in the order the year did.
 */
export const layLights: Layout = (days, { width, height }) => {
  const scene = measure(width, height);
  const { shore, unit, floor, signSize } = scene;
  const random = randomFrom(8);
  const city = createLayer(width, height);
  paintSky(city.ctx, scene, random);
  paintHarbourBridge(city.ctx, scene);
  const { windows, signs } = paintBuildings(city.ctx, scene, days, random);
  paintHarbour(city.ctx, scene);

  const lights = createLayer(width, height);
  const { scale } = lights;
  let lit = 0;

  const paintReflections = (ctx: Context) => {
    const time = performance.now();
    const depth = height - shore - 10;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let y = 0; y < depth; y += 2) {
      const source = Math.max(0, shore - unit * 0.4 - y * 3.4 - 6);
      const sway =
        Math.sin(y * 0.55 + time * 0.0016) * (1 + y * 0.05) +
        Math.sin(y * 0.21 - time * 0.001) * 1.5;
      ctx.globalAlpha = 0.55 * (1 - y / depth);
      ctx.drawImage(
        lights.canvas,
        0,
        source * scale,
        lights.canvas.width,
        6 * scale,
        sway,
        shore + 3 + y,
        width,
        1.5,
      );
    }
    ctx.restore();
  };

  return Promise.resolve({
    seconds: 7,
    moves: true,
    paint(ctx, progress, marked) {
      if (progress < lit) {
        lights.ctx.clearRect(0, 0, width, height);
        lit = 0;
      }
      const switched = ({ at }: { readonly at: number }) => at > lit && at <= progress;
      for (const sign of signs.filter(switched)) lightSign(lights.ctx, sign, signSize, scale);
      for (const window of windows.filter(switched)) lightWindow(lights.ctx, window, scale);
      lit = progress;

      ctx.globalAlpha = smoothstep(0, 0.1, progress);
      ctx.drawImage(city.canvas, 0, 0, width, height);
      ctx.globalAlpha = 1;
      ctx.drawImage(lights.canvas, 0, 0, width, height);
      paintReflections(ctx);
      const window = marked && windows.find(({ day }) => day === marked);
      if (window) {
        ctx.strokeStyle = PAPER;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(window.x - 2, window.y - 2, window.width + 4, window.height + 4);
      }
      return null;
    },
    dayAt: ({ x, y }) =>
      windows.find(
        (window) =>
          x >= window.x - unit * 0.17 &&
          x <= window.x + window.width + unit * 0.17 &&
          y >= window.y - floor * 0.18 &&
          y <= window.y + window.height + floor * 0.18,
      )?.day,
  });
};
