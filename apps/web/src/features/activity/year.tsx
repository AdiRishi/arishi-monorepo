import type { Contributions } from "@repo/contracts/activity";
import { Button } from "@ui-sdk/react/button";
import { useEffect, useMemo, useRef, useState } from "react";

import { columns, inlineLink, label } from "@/features/paper/section";

import { type Day, describeDay, describeYear, toDays } from "./days";
import type { DrawingName } from "./drawing-of-the-day";
import { layLights } from "./lights";
import { layRubbing } from "./rubbing";
import { startStage } from "./stage";

export interface Activity {
  readonly contributions: Contributions;
  readonly drawing: DrawingName;
}

/** Each drawing with the box it is composed for, so the page holds its place until it is laid out. */
const drawings = {
  rubbing: {
    layout: layRubbing,
    again: "Shade it again",
    box: "h-[calc(132px+200cqw)] @min-[480px]:h-[calc(60px+51.86cqw)]",
  },
  lights: { layout: layLights, again: "Turn the lights off", box: "aspect-[1/1.035]" },
} as const;

function Pencil({ ref }: { ref: React.Ref<SVGSVGElement> }) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 size-22 opacity-0 transition-opacity duration-200"
    >
      <path d="M0 100 L7 84 L16 93 Z" fill="#26252e" />
      <path d="M5 88 L14 71 L29 86 L12 95 Z" fill="#dcb988" />
      <path d="M14 71 L78 7 L93 22 L29 86 Z" fill="#b23a2a" />
      <path d="M19 76 L83 12" stroke="#d2614f" strokeWidth="4" />
      <path d="M78 7 L84 1 Q93 -1 99 16 L93 22 Z" fill="#cfc6b4" />
    </svg>
  );
}

export function ActivityYear({ contributions, drawing }: Activity) {
  const { layout, again, box } = drawings[drawing];
  const days = useMemo(() => toDays(contributions), [contributions]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pencilRef = useRef<SVGSVGElement>(null);
  const replay = useRef<() => void>(null);
  const [pointed, setPointed] = useState<Day>();
  const year = describeYear(contributions);

  useEffect(() => {
    if (!canvasRef.current) return;
    const stage = startStage({
      canvas: canvasRef.current,
      pencil: pencilRef.current,
      days,
      layout,
      onPoint: setPointed,
    });
    replay.current = stage.replay;
    return stage.stop;
  }, [days, layout]);

  return (
    <div className={`mt-14 md:mt-20 noscript:hidden ${columns}`}>
      <div className={`lg:col-start-2 ${drawing === "lights" ? "max-w-[44rem]" : ""}`}>
        <h3 className="text-heading font-light text-balance">My year on GitHub</h3>
        <div className="@container relative mt-6">
          <canvas ref={canvasRef} aria-hidden="true" className={`block w-full ${box}`} />
          {drawing === "rubbing" && <Pencil ref={pencilRef} />}
        </div>
        <div className={`${label} mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1`}>
          <p>{pointed ? describeDay(pointed) : year}</p>
          <Button
            onClick={() => replay.current?.()}
            className={`${inlineLink} motion-reduce:hidden`}
          >
            {again}
          </Button>
        </div>
      </div>
    </div>
  );
}
