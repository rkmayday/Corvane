"use client";

import * as React from "react";
import type { ToolId } from "@/lib/events";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

const round = (n: number) => Math.round(n * 100) / 100;

const DEFAULT_NODES: ToolId[] = ["figma", "lovable", "claude-code", "base44", "openai", "gemini"];

/**
 * Neural routing pulse: the Orchestrator Core in the middle, AI tools around it, joined by bezier curves.
 * Light packets run along the active path in that tool's color whenever Corvane sends it a prompt.
 * Controlled (`active`) in the workspace; cycles on its own when `active` is undefined and `auto` is set.
 */
export function RoutingPulse({
  nodes = DEFAULT_NODES,
  active,
  auto = false,
  className,
  size = 420,
}: {
  nodes?: ToolId[];
  active?: ToolId | null;
  auto?: boolean;
  className?: string;
  size?: number;
}) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [cycle, setCycle] = React.useState(0);
  React.useEffect(() => {
    if (!auto || active !== undefined) return;
    const t = setInterval(() => setCycle((c) => c + 1), 1700);
    return () => clearInterval(t);
  }, [auto, active]);

  const current: ToolId | null = active !== undefined ? active : auto ? nodes[cycle % nodes.length] : null;
  const c = 200;
  const r = 150;
  const points = nodes.map((tool, i) => {
    const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
    // Rounded so server and browser render identical numbers (no hydration mismatch).
    return { tool, x: round(c + Math.cos(angle) * r), y: round(c + Math.sin(angle) * r), angle };
  });
  const pathFor = (p: (typeof points)[number]) => {
    // Bend each curve sideways so the web looks organic rather than spoked.
    const mx = round((c + p.x) / 2 + Math.cos(p.angle + Math.PI / 2) * 34);
    const my = round((c + p.y) / 2 + Math.sin(p.angle + Math.PI / 2) * 34);
    return `M ${c} ${c} Q ${mx} ${my} ${p.x} ${p.y}`;
  };

  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      className={cn("max-w-full", className)}
      role="img"
      aria-label={current ? `Corvane is routing to ${TOOLS[current].label}` : "Corvane routing graph"}
    >
      <defs>
        <radialGradient id={`${uid}-core-glow`}>
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-packet-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>

      {points.map((p) => {
        const on = current === p.tool;
        return (
          <path
            key={`line-${p.tool}`}
            id={`${uid}-route-${p.tool}`}
            d={pathFor(p)}
            fill="none"
            stroke={on ? TOOLS[p.tool].color : "var(--border)"}
            strokeOpacity={on ? 0.9 : 1}
            strokeWidth={on ? 1.6 : 1}
            strokeDasharray={on ? undefined : "3 4"}
            style={{ transition: "stroke 300ms, stroke-width 300ms" }}
          />
        );
      })}

      {current &&
        [0, 0.35, 0.7].map((delay) => (
          <g key={`${current}-${cycle}-${delay}`}>
            <circle r="5" fill={TOOLS[current].color} filter={`url(#${uid}-packet-blur)`} opacity="0.9">
              <animateMotion dur="1.1s" begin={`${delay}s`} repeatCount="indefinite" rotate="auto">
                <mpath href={`#${uid}-route-${current}`} />
              </animateMotion>
            </circle>
            <circle r="2" fill="#fff">
              <animateMotion dur="1.1s" begin={`${delay}s`} repeatCount="indefinite">
                <mpath href={`#${uid}-route-${current}`} />
              </animateMotion>
            </circle>
          </g>
        ))}

      <circle cx={c} cy={c} r="70" fill={`url(#${uid}-core-glow)`}>
        <animate attributeName="r" values="62;74;62" dur="3s" repeatCount="indefinite" />
      </circle>
      <circle cx={c} cy={c} r="34" fill="var(--card)" stroke="var(--accent)" strokeWidth="1.5" />
      <text x={c} y={c - 2} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--foreground)">
        Orchestrator
      </text>
      <text x={c} y={c + 11} textAnchor="middle" fontSize="8" fill="var(--muted-foreground)">
        core
      </text>

      {points.map((p) => {
        const on = current === p.tool;
        const color = TOOLS[p.tool].color;
        return (
          <g key={`node-${p.tool}`} style={{ transition: "opacity 300ms" }} opacity={current && !on ? 0.55 : 1}>
            {on && (
              <circle cx={p.x} cy={p.y} r="26" fill={color} opacity="0.18">
                <animate attributeName="r" values="22;30;22" dur="1.1s" repeatCount="indefinite" />
              </circle>
            )}
            <circle cx={p.x} cy={p.y} r="20" fill="var(--card)" stroke={on ? color : "var(--border)"} strokeWidth={on ? 2 : 1} />
            <text x={p.x} y={p.y + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill={color} fontFamily="var(--font-mono)">
              {TOOLS[p.tool].short}
            </text>
            <text
              x={p.x}
              y={p.y + (p.y > c ? 36 : -28)}
              textAnchor="middle"
              fontSize="10"
              fill={on ? "var(--foreground)" : "var(--muted-foreground)"}
            >
              {TOOLS[p.tool].label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
