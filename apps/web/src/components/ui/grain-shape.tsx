"use client";
// A soft decorative shape: a stepped or angled block in two of the palette's tints, with a fine grain made by an SVG noise filter. Drawn for
// this project. It carries no information, so a screen reader skips it. Colours come from classes that read the design tokens.
import { useId } from "react";

export type ShapeKind = "step" | "chevron" | "gate";
export type ShapeTone = "sky" | "accent" | "ice";

// Each on a 160 by 160 field, with room round the edge for the rounded corners.
const PATHS: Record<ShapeKind, string> = {
  step: "M20 118 L66 36 L104 36 L104 70 L140 70 L140 112 L112 126 Z",
  chevron: "M34 22 L136 62 L120 140 L84 128 L94 88 L22 62 Z",
  gate: "M26 66 L92 22 L140 52 L114 66 L132 128 L86 142 L70 86 L44 96 Z",
};

export function GrainShape({ kind, tone, className }: { kind: ShapeKind; tone: ShapeTone; className?: string }) {
  // The ids must be usable inside url(#...), so anything but letters and digits is dropped from React's id.
  const id = `shape-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg className={className ? `grain grain-${tone} ${className}` : `grain grain-${tone}`} viewBox="0 0 160 160" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="grain-from" />
          <stop offset="1" className="grain-to" />
        </linearGradient>
        <filter id={`${id}-noise`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="noise" />
          {/* Speckles of the page's own colour, their strength following the noise, kept inside the shape and laid over it. */}
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.28" result="mask" />
          <feFlood className="grain-speck" result="ink" />
          <feComposite in="ink" in2="mask" operator="in" result="speckle" />
          <feComposite in="speckle" in2="SourceAlpha" operator="in" result="inside" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="inside" />
          </feMerge>
        </filter>
      </defs>
      <path d={PATHS[kind]} fill={`url(#${id}-fill)`} stroke={`url(#${id}-fill)`} strokeWidth="12" strokeLinejoin="round" filter={`url(#${id}-noise)`} />
    </svg>
  );
}
