"use client";

import { useLayoutEffect, useRef, useState } from "react";

const TOOLTIP_OFFSET = 14;

export default function NtaTooltip({ info }: { info: { lines: string[]; x: number; y: number } }) {
  const elRef = useRef<HTMLDivElement>(null);
  // Defaults to the cursor's bottom-right, same as before -- corrected to
  // flip left/up (measured against the map panel's own box, which spans
  // the full page width for the rightmost panel) whenever the tooltip
  // would otherwise overflow past where the page clips it with
  // overflow:hidden. Runs in useLayoutEffect so the flip is applied before
  // paint, avoiding a visible jump. Per project owner report, 2026-09-28:
  // hovering rightmost NTAs pushed the tooltip off-screen.
  const [placement, setPlacement] = useState({ left: info.x + TOOLTIP_OFFSET, top: info.y + TOOLTIP_OFFSET });

  useLayoutEffect(() => {
    const el = elRef.current;
    const container = el?.parentElement;
    if (!el || !container) return;
    const containerRect = container.getBoundingClientRect();

    let left = info.x + TOOLTIP_OFFSET;
    if (left + el.offsetWidth > containerRect.width) {
      left = info.x - TOOLTIP_OFFSET - el.offsetWidth;
    }
    let top = info.y + TOOLTIP_OFFSET;
    if (top + el.offsetHeight > containerRect.height) {
      top = info.y - TOOLTIP_OFFSET - el.offsetHeight;
    }
    setPlacement({ left: Math.max(4, left), top: Math.max(4, top) });
  }, [info]);

  return (
    <div
      ref={elRef}
      style={{
        position: "absolute",
        left: placement.left,
        top: placement.top,
        zIndex: 1000,
        background: "white",
        color: "#111",
        padding: "6px 10px",
        borderRadius: 4,
        fontSize: 13,
        pointerEvents: "none",
        boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
        whiteSpace: "nowrap",
      }}
    >
      {info.lines.map((line, i) => (
        <div key={i} style={i === 0 ? { fontWeight: 700 } : undefined}>
          {line}
        </div>
      ))}
    </div>
  );
}
