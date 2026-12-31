"use client";

import { useEffect, useRef, useState } from "react";
import { toView } from "./islandArt";
import type { QuestStep } from "../lib/quests";

// Shows the way during a 幫忙小任務, as online games do: a trail of dots on the
// ground, a big marker over who or what to go to, and, when that is off the
// screen, an arrow at the edge pointing to it.

interface Point {
  x: number;
  y: number;
}
export interface QuestGoal {
  at: Point;
  /** How far above the spot the marker floats. */
  up: number;
}

/** Inside the map's svg. `route` gives the walking path from the player to a spot. */
export function QuestTrail({ goal, route, land }: { goal: () => QuestGoal | null; route: (to: Point) => Point[]; land: boolean }) {
  const [d, setD] = useState("");
  const live = useRef({ goal, route });
  useEffect(() => {
    live.current = { goal, route };
  });
  useEffect(() => {
    const draw = () => {
      if (document.hidden) return;
      const g = live.current.goal();
      const pts = g ? live.current.route(g.at).map((p) => toView(p, land)) : [];
      setD(pts.length > 1 ? `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}` : "");
    };
    const first = setTimeout(draw, 0);
    const id = setInterval(draw, 500);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [land]);
  if (!d) return null;
  return (
    <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#ffffff" strokeWidth={6} strokeDasharray="0.1 11" className="quest-trail" />
      <path d={d} style={{ stroke: "var(--tc-coral)" }} strokeWidth={3.6} strokeDasharray="0.1 11" className="quest-trail" />
    </g>
  );
}

/** The marker itself, above everyone; it follows an islander who strolls. */
export function QuestMark({ goal, land, k }: { goal: () => QuestGoal | null; land: boolean; /** Map units per screen pixel. */ k: number }) {
  const node = useRef<SVGGElement>(null);
  const live = useRef(goal);
  useEffect(() => {
    live.current = goal;
  });
  useEffect(() => {
    let raf = requestAnimationFrame(function step() {
      const g = live.current();
      const el = node.current;
      if (el) {
        el.style.display = g ? "" : "none";
        if (g) {
          const p = toView(g.at, land);
          el.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
          el.lastElementChild?.setAttribute("transform", `translate(0 ${-g.up})`);
        }
      }
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [land]);
  const size = Math.max(0.6, k);
  return (
    <g ref={node} data-quest-mark="" pointerEvents="none" style={{ display: "none" }}>
      <ellipse rx="13" ry="5" fill="none" stroke="var(--hd-mark)" strokeWidth={3} className="isle-target" />
      <g>
        <g className="isle-bounce">
          <g transform={`scale(${size})`}>
            <path d="M0 0C-3 -5 -15 -11 -15 -22A15 15 0 0 1 15 -22C15 -11 3 -5 0 0Z" fill="#ffffff" />
            <path d="M0 -3.6C-3 -7.6 -12.4 -13 -12.4 -22A12.4 12.4 0 0 1 12.4 -22C12.4 -13 3 -7.6 0 -3.6Z" fill="var(--hd-mark)" />
            <path d="M0 -28.5V-17M-5 -21.5L0 -16.5L5 -21.5" fill="none" stroke="var(--tc-navy)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** At the edge of the screen while the marker is out of sight; a tap walks there. */
export function QuestArrow({ label, onGo }: { label: string; onGo: () => void }) {
  const box = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const place = () => {
      const el = box.current;
      const mark = document.querySelector("[data-quest-mark]");
      if (!el || !tip.current || !mark) return;
      const m = mark.getBoundingClientRect();
      const wide = window.matchMedia("(min-width: 1024px)").matches;
      const header = document.querySelector("[data-isle-top]")?.getBoundingClientRect().bottom ?? 60;
      const panel = wide ? parseFloat(getComputedStyle(el).getPropertyValue("--isle-panel")) || 0 : 0;
      const area = { l: 8, r: window.innerWidth - panel - 8, t: wide ? 90 : header + 52, b: window.innerHeight - (wide ? 110 : 170) };
      const x = m.left + m.width / 2;
      const y = m.top + m.height / 2;
      const out = m.width > 0 && (x < area.l + 6 || x > area.r - 6 || y < area.t - 30 || y > area.b + 40);
      el.style.visibility = out ? "visible" : "hidden";
      if (!out) return;
      const w = el.offsetWidth / 2;
      const h = el.offsetHeight / 2;
      const cx = Math.min(Math.max(x, area.l + w), area.r - w);
      const cy = Math.min(Math.max(y, area.t + h), area.b - h);
      el.style.transform = `translate(${Math.round(cx - w)}px, ${Math.round(cy - h)}px)`;
      tip.current.style.transform = `rotate(${Math.round((Math.atan2(y - cy, x - cx) * 180) / Math.PI)}deg)`;
    };
    const id = setInterval(place, 80);
    return () => clearInterval(id);
  }, []);
  return (
    <button
      ref={box}
      type="button"
      onClick={onGo}
      aria-label={`任務在這邊：${label}，走過去`}
      className="hd-font fixed top-0 left-0 z-20 flex min-h-11 items-center gap-1.5 rounded-full border-[3px] border-white bg-(--hd-mark) py-1 pr-3.5 pl-1.5 text-[15px] whitespace-nowrap text-(--hd-navy) shadow-[0_3px_10px_rgb(48_60_68/0.22)] active:scale-95"
      style={{ visibility: "hidden" }}
    >
      <span ref={tip} className="flex h-7 w-7 items-center justify-center rounded-full bg-white" aria-hidden="true">
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 8H13M8.5 3.5L13 8l-4.5 4.5" />
        </svg>
      </span>
      {label}
    </button>
  );
}

/** What to do, one step under another: done ones ticked, the one to do now in bold. */
export function QuestSteps({ steps, only = false }: { steps: QuestStep[]; /** Just the one to do now (長輩模式). */ only?: boolean }) {
  const now = steps.findIndex((s) => !s.done);
  return (
    <ol className="space-y-1">
      {steps.map((s, i) => only && i !== now ? null : (
        <li key={i} aria-current={i === now ? "step" : undefined} className={`flex items-start gap-2 leading-snug ${i === now ? "text-[16px]" : "text-[14px] opacity-75"}`}>
          <span className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[12px] ${s.done ? "bg-white text-(--hd-navy)" : i === now ? "bg-(--hd-mark) text-(--hd-navy)" : "border-[1.5px] border-current"}`} aria-hidden="true">
            {s.done ? (
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8.5l3.4 3.4L13 4.6" />
              </svg>
            ) : (
              i + 1
            )}
          </span>
          <span className={`min-w-0 ${s.done ? "line-through" : ""}`}>{s.text}</span>
        </li>
      ))}
    </ol>
  );
}
