import { sections } from "./content";
import { drawings, type SketchName } from "./drawings";

export const wrap = "mx-auto max-w-[1240px] pr-6 pl-9 md:px-[clamp(40px,6vw,80px)]";
export const columns = "grid grid-cols-1 lg:grid-cols-[120px_minmax(0,1fr)] lg:gap-x-12";
export const label = "font-mono text-label text-mute";
export const meta = "font-mono text-meta text-mute tabular-nums";
export const prose = "space-y-[0.85em] text-pretty";
export const entry = "border-t border-line py-6";
export const inlineLink =
  "underline decoration-accent/55 decoration-1 underline-offset-[0.2em] transition-colors hover:text-accent hover:decoration-accent";

export function Hindi({ className, children }: { className: string; children: string }) {
  return (
    <span lang="hi" className={`font-dev ${className}`}>
      {children}
    </span>
  );
}

/** A mark that tells sighted readers where a link goes. Its link's text already says so. */
export function Arrow({ glyph }: { glyph: "↗" | "↑" }) {
  return <span aria-hidden="true"> {glyph}</span>;
}

export function Sketch({ name, className }: { name: keyof typeof drawings; className: string }) {
  const sketch = drawings[name];
  return (
    <span className={`draw penned block ${className}`} data-sketch={name} aria-hidden="true">
      <svg viewBox={`0 0 ${sketch.box.join(" ")}`} fill="none" className="w-full">
        {sketch.washes.map(({ d, color }) => (
          <path key={d} d={d} fill={color} />
        ))}
        <g
          stroke="currentColor"
          strokeWidth={sketch.line}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {sketch.paths.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
    </span>
  );
}

export function Section({
  id,
  heading,
  sketch,
  children,
  below,
}: {
  id: keyof typeof sections;
  heading: React.ReactNode;
  sketch: SketchName;
  children: React.ReactNode;
  /** Content that runs under the sketch, across the full width beside the section's name. */
  below?: React.ReactNode;
}) {
  const { name, hindi } = sections[id];
  const shortHeading = id === "about" || id === "contact" || id === "ps";
  return (
    <section
      id={id}
      className={`relative scroll-mt-[calc(3rem+env(safe-area-inset-top,0px))] py-8 md:py-12 ${wrap}`}
    >
      <div className="grid grid-cols-[1fr_auto] items-start gap-x-3 md:grid-cols-[minmax(0,1fr)_22vw] md:gap-x-8 lg:grid-cols-[120px_minmax(0,1fr)_min(21vw,276px)] lg:gap-x-12">
        <p className="flex items-baseline gap-3 lg:block lg:pt-1.5 lg:text-right">
          <Hindi className="block text-[1.375rem] leading-[1.2] text-accent">{hindi}</Hindi>
          {id !== "ps" && <span className={`${label} lg:mt-1 lg:block`}>{name}</span>}
        </p>
        <Sketch
          name={sketch}
          className={`col-start-2 row-start-1 md:row-end-4 md:my-5 md:w-full lg:col-start-3 lg:row-end-3 ${shortHeading ? "row-end-3 -mt-2 w-[min(31vw,140px)]" : "-my-4 w-20"}`}
        />
        <h2
          className={`mt-3 text-heading font-light text-balance md:col-span-1 lg:mt-0 ${shortHeading ? "" : "col-span-2"}`}
        >
          {heading}
        </h2>
        <div className="col-span-2 mt-6 min-w-0 md:col-span-1 lg:col-start-2">{children}</div>
      </div>
      {below}
    </section>
  );
}
