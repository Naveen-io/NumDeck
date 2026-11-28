import React, { useEffect, useRef, useState } from "react";
import { S, clamp, isReducedMotion, num, register, springToken, step, tune } from "@/motion/springEngine";

export interface RubberDockTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  content: React.ReactNode;
}

interface RubberDockProps {
  tabs: RubberDockTab[];
  initialIndex?: number;
  expandedWidth?: number;
  panelHeight?: number;
  tabSize?: number;
  expandDirection?: "up" | "down";
  className?: string;
}

const GAP = 4;

const rubber = (x: number, min: number, max: number, d = 42) =>
  x < min
    ? min - (1 - 1 / (((min - x) * 0.55) / d + 1)) * d
    : x > max
    ? max + (1 - 1 / (((x - max) * 0.55) / d + 1)) * d
    : x;

/**
 * DesignBookmark Rubber Dock (01_dock.js) ported to React + shared springEngine.
 * Two-spring pill (lead: 640 38, trail: 150 16) stretches elastically between tabs,
 * preserves area while squishing vertically, supports pointer drag with rubber-band
 * edge resistance, and expands upward (bottom dock) or downward (header popover).
 */
export const RubberDock: React.FC<RubberDockProps> = ({
  tabs,
  initialIndex = 0,
  expandedWidth = 360,
  panelHeight = 205,
  tabSize = 48,
  expandDirection = "up",
  className = "",
}) => {
  const TAB = tabSize;
  const N = tabs.length;
  const TW = N * TAB + Math.max(0, N - 1) * GAP;
  const COL_W = TW + 10;
  const COL_H = TAB + 8;

  const dockRef = useRef<HTMLDivElement>(null);
  const tabsWrapRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLDivElement>(null);
  const topIconsRef = useRef<HTMLDivElement>(null);
  const baseBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const topIconRefs = useRef<Array<HTMLDivElement | null>>([]);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [active, setActive] = useState(initialIndex);
  const [expanded, setExpanded] = useState(false);

  const cx = (i: number) => TAB / 2 + i * (TAB + GAP);

  const T = useRef({
    lead: springToken("--dock-lead", "640 38"),
    trail: springToken("--dock-trail", "150 16"),
    dragLead: springToken("--dock-drag-lead", "1100 56"),
    dragTrail: springToken("--dock-drag-trail", "320 26"),
    openW: springToken("--dock-open-w", "340 21"),
    openH: springToken("--dock-open-h", "230 21"),
    close: springToken("--dock-close", "420 30"),
    pop: springToken("--dock-pop", "520 16"),
    expW: Math.max(expandedWidth, num("--dock-expanded-w", expandedWidth)),
  });

  const L = useRef(S(cx(initialIndex) - TAB / 2));
  const R = useRef(S(cx(initialIndex) + TAB / 2));
  const W = useRef(S(COL_W, 260, 20));
  const H = useRef(S(COL_H, 400, 34));
  const nudge = useRef(S(0, 300, 18));
  const pops = useRef(tabs.map(() => S(1, ...T.current.pop)));

  const activeRef = useRef(initialIndex);
  const expandedRef = useRef(false);
  const dragRef = useRef<{
    id: number;
    x0: number;
    last: number;
    live: boolean;
    dir: number;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const moveTo = (center: number, dir: number, drag = false) => {
    const lead = drag ? T.current.dragLead : T.current.lead;
    const trail = drag ? T.current.dragTrail : T.current.trail;
    if (dir === 0) {
      tune(L.current, 600, 44);
      tune(R.current, 600, 44);
    } else {
      const [l, r] = dir > 0 ? [trail, lead] : [lead, trail];
      tune(L.current, ...l);
      tune(R.current, ...r);
    }
    L.current.t = center - TAB / 2;
    R.current.t = center + TAB / 2;
    if (isReducedMotion()) {
      L.current.x = L.current.t;
      R.current.x = R.current.t;
    }
  };

  const selectTab = (i: number, dirHint?: number) => {
    const next = clamp(i, 0, N - 1);
    const dir = dirHint ?? Math.sign(cx(next) - (L.current.x + R.current.x) / 2);
    moveTo(cx(next), dir);
    activeRef.current = next;
    setActive(next);
    if (!isReducedMotion() && pops.current[next]) {
      pops.current[next].v -= 3.2;
    }
  };

  const toggleExpanded = (v: boolean) => {
    if (v === expandedRef.current) return;
    expandedRef.current = v;
    setExpanded(v);
    if (v) {
      const targetW = Math.min(T.current.expW, Math.max(window.innerWidth - 32, COL_W));
      W.current.t = targetW;
      H.current.t = COL_H + panelHeight;
      tune(W.current, ...T.current.openW);
      tune(H.current, ...T.current.openH);
    } else {
      W.current.t = COL_W;
      H.current.t = COL_H;
      tune(W.current, T.current.close[0] * 0.72, T.current.close[1] * 0.66);
      tune(H.current, ...T.current.close);
    }
    if (isReducedMotion()) {
      W.current.x = W.current.t;
      H.current.x = H.current.t;
    } else if (pops.current[activeRef.current]) {
      pops.current[activeRef.current].v -= 2.4;
    }
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (expandedRef.current && !dockRef.current?.contains(e.target as Node)) {
        toggleExpanded(false);
      }
    };
    const onResize = () => {
      if (expandedRef.current) {
        W.current.t = Math.min(T.current.expW, Math.max(window.innerWidth - 32, COL_W));
      }
    };
    document.addEventListener("click", onDocClick);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("click", onDocClick);
      window.removeEventListener("resize", onResize);
    };
  }, [COL_W, panelHeight]);

  useEffect(() => {
    return register({
      frame(dt) {
        [L.current, R.current, W.current, H.current, nudge.current, ...pops.current].forEach(
          (s) => step(s, dt)
        );
      },
      render() {
        const dock = dockRef.current;
        const ind = indRef.current;
        const topIcons = topIconsRef.current;
        if (!dock || !ind || !topIcons) return;

        const w = W.current.x;
        const h = Math.max(H.current.x, TAB + 6);
        const openRatio = clamp((h - COL_H) / panelHeight, 0, 1);
        const give = clamp(-H.current.v / 9000, -0.04, 0.04);

        dock.style.width = `${(w * (1 + give)).toFixed(2)}px`;
        dock.style.height = `${h.toFixed(2)}px`;
        dock.style.borderRadius = `${Math.min(h / 2, (COL_H / 2) - 4 * openRatio).toFixed(2)}px`;
        dock.style.transform = `translateX(${nudge.current.x.toFixed(2)}px)`;

        let l = L.current.x;
        let r = R.current.x;
        if (r < l) [l, r] = [r, l];
        const iw = Math.max(r - l, Math.min(24, TAB));
        const ih = TAB * clamp(1 / Math.sqrt(iw / TAB), 0.66, 1.08);
        const top = (TAB - ih) / 2;
        ind.style.width = `${iw.toFixed(2)}px`;
        ind.style.height = `${ih.toFixed(2)}px`;
        ind.style.borderRadius = `${(ih / 2).toFixed(2)}px`;
        ind.style.transform = `translate3d(${l.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;

        topIcons.style.clipPath = `inset(${top.toFixed(2)}px ${Math.max(0, TW - l - iw).toFixed(2)}px ${Math.max(0, TAB - top - ih).toFixed(2)}px ${Math.max(0, l).toFixed(2)}px round ${(ih / 2).toFixed(2)}px)`;

        pops.current.forEach((p, idx) => {
          const scale = `scale(${p.x.toFixed(4)})`;
          const bChild = baseBtnRefs.current[idx]?.firstElementChild as HTMLElement | null;
          const tChild = topIconRefs.current[idx]?.firstElementChild as HTMLElement | null;
          if (bChild) bChild.style.transform = scale;
          if (tChild) tChild.style.transform = scale;
        });
      },
    });
  }, [TW, TAB, COL_H, panelHeight]);

  const localX = (clientX: number) => {
    const r = dockRef.current?.getBoundingClientRect();
    if (!r) return 0;
    return clientX - (r.left + r.width / 2 - nudge.current.x) + TW / 2;
  };

  const dockInner = (
    <div
      ref={dockRef}
      style={{ width: COL_W, height: COL_H }}
      className={`${
        expandDirection === "down" ? "absolute top-0 left-1/2 -translate-x-1/2 z-50" : "relative"
      } overflow-hidden bg-[#12151C] border border-[#252C39] shadow-2xl will-change-[width,height,transform] select-none`}
    >
      {/* Expandable Panel Content */}
      <div
        style={{
          width: T.current.expW,
          height: panelHeight,
          top: expandDirection === "down" ? COL_H : 0,
        }}
        className={`absolute left-1/2 -translate-x-1/2 p-4 ${
          expanded ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {tabs.map((tab, i) => {
          const isOn = expanded && active === i;
          return (
            <div
              key={tab.id}
              ref={(el) => {
                panelRefs.current[i] = el;
              }}
              aria-hidden={!isOn}
              className={`transition-all duration-300 ${
                isOn ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none hidden"
              }`}
            >
              {tab.content}
            </div>
          );
        })}
      </div>

      {/* Tab Bar (pinned to top when expanding downward, bottom when expanding upward) */}
      <div
        ref={tabsWrapRef}
        style={{
          width: TW,
          height: TAB,
          ...(expandDirection === "down" ? { top: 4 } : { bottom: 4 }),
        }}
        onPointerDown={(e) => {
          dragRef.current = {
            id: e.pointerId,
            x0: e.clientX,
            last: localX(e.clientX),
            live: false,
            dir: 0,
          };
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d || e.pointerId !== d.id) return;
          if (!d.live && Math.abs(e.clientX - d.x0) > 4) {
            d.live = true;
            tabsWrapRef.current?.setPointerCapture(e.pointerId);
          }
          if (!d.live) return;
          const raw = localX(e.clientX);
          const delta = raw - d.last;
          d.last = raw;
          if (Math.abs(delta) > 0.5) d.dir = Math.sign(delta);
          const c = rubber(raw, cx(0), cx(N - 1));
          moveTo(c, d.dir, true);
          nudge.current.t = (c - clamp(c, cx(0), cx(N - 1))) * 0.35;
        }}
        onPointerUp={(e) => {
          const d = dragRef.current;
          if (!d || e.pointerId !== d.id) return;
          if (d.live) {
            const c = (L.current.t + R.current.t) / 2;
            nudge.current.t = 0;
            selectTab(Math.round((c - cx(0)) / (TAB + GAP) + d.dir * 0.18), d.dir || 0);
            suppressClickRef.current = true;
            window.setTimeout(() => {
              suppressClickRef.current = false;
            }, 0);
          }
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          nudge.current.t = 0;
          dragRef.current = null;
        }}
        className="absolute left-1/2 -translate-x-1/2 touch-none cursor-grab active:cursor-grabbing"
      >
        <div role="tablist" aria-label="Workspace Deck Utility Dock" className="absolute inset-0 flex gap-1">
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              ref={(el) => {
                baseBtnRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active === i}
              aria-expanded={active === i && expanded}
              aria-label={tab.label}
              title={tab.label}
              tabIndex={active === i ? 0 : -1}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  const next = clamp(active + 1, 0, N - 1);
                  selectTab(next);
                  baseBtnRefs.current[next]?.focus();
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  const prev = clamp(active - 1, 0, N - 1);
                  selectTab(prev);
                  baseBtnRefs.current[prev]?.focus();
                } else if (e.key === "Escape") {
                  toggleExpanded(false);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (suppressClickRef.current) return;
                if (i === activeRef.current) toggleExpanded(!expandedRef.current);
                else {
                  selectTab(i);
                  if (!expandedRef.current) toggleExpanded(true);
                }
              }}
              style={{ width: TAB, height: TAB }}
              className="grid place-items-center text-[#929CAC] hover:text-[#F4F6FA] rounded-full cursor-pointer shrink-0"
            >
              <span className="flex items-center justify-center will-change-transform">
                {tab.icon}
              </span>
            </button>
          ))}
        </div>

        <div
          ref={indRef}
          aria-hidden="true"
          style={{ width: TAB, height: TAB }}
          className="pointer-events-none absolute left-0 top-0 rounded-full bg-[#397BFF]"
        />

        <div
          ref={topIconsRef}
          aria-hidden="true"
          style={{ color: "var(--nd-accent-fg, #FFFFFF)" }}
          className="pointer-events-none absolute inset-0 flex gap-1"
        >
          {tabs.map((tab, i) => (
            <div
              key={tab.id}
              ref={(el) => {
                topIconRefs.current[i] = el;
              }}
              style={{ width: TAB, height: TAB }}
              className="grid place-items-center shrink-0"
            >
              <span className="flex items-center justify-center will-change-transform">
                {tab.icon}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (expandDirection === "down") {
    return (
      <div
        style={{ width: COL_W, height: COL_H }}
        className={`relative flex justify-center shrink-0 ${className}`}
      >
        {dockInner}
      </div>
    );
  }

  return <div className={`relative flex justify-center ${className}`}>{dockInner}</div>;
};
