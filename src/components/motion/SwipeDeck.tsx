import React, { useEffect, useRef, useState } from "react";
import { S, after, clamp, isReducedMotion, num, register, springToken, step, tune } from "@/motion/springEngine";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

export interface SwipeDeckItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  tags: string[];
  avIndex: number;
  active?: boolean;
}

interface SwipeDeckProps {
  items: SwipeDeckItem[];
  onApply: (item: SwipeDeckItem) => void;
  onSkip?: (item: SwipeDeckItem) => void;
  className?: string;
}

/**
 * DesignBookmark Swipe Deck (05_deck.js) ported to React + shared springEngine.
 * Preserves --deck-drag (900 50), --deck-return (280 16), velocity fling (1500+ px/s),
 * top/bottom grab tilt (grabSign), background rise compensation (o.d.x),
 * and adds accessible Skip / Apply buttons + scoped arrow-key controls.
 */
export const SwipeDeck: React.FC<SwipeDeckProps> = ({
  items,
  onApply,
  onSkip,
  className = "",
}) => {
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const saveRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const skipRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const T = useRef({
    drag: springToken("--deck-drag", "900 50"),
    back: springToken("--deck-return", "280 16"),
    th: num("--deck-threshold", 110),
  });

  const simRef = useRef(
    items.map((item, i) => ({
      item,
      origIdx: i,
      x: S(0, ...T.current.drag),
      y: S(0, ...T.current.drag),
      d: S(i, 260, 22),
      grabSign: 1,
      flying: false,
    }))
  );

  const [orderIndices, setOrderIndices] = useState<number[]>(() => items.map((_, i) => i));
  const orderRef = useRef<number[]>(items.map((_, i) => i));

  const dragRef = useRef<{
    cardIdx: number;
    id: number;
    x0: number;
    y0: number;
    lx: number;
    ly: number;
    lt: number;
    vx: number;
    vy: number;
  } | null>(null);

  useEffect(() => {
    simRef.current = items.map((item, i) => {
      const existing = simRef.current.find((c) => c.item.id === item.id);
      if (existing) {
        existing.item = item;
        existing.origIdx = i;
        return existing;
      }
      return {
        item,
        origIdx: i,
        x: S(0, ...T.current.drag),
        y: S(0, ...T.current.drag),
        d: S(i, 260, 22),
        grabSign: 1,
        flying: false,
      };
    });
    const nextOrder = items.map((_, i) => i);
    orderRef.current = nextOrder;
    setOrderIndices(nextOrder);
  }, [items]);

  const fling = (dir: 1 | -1, vx = 0, vy = 0) => {
    const topIdx = orderRef.current[0];
    const topCard = simRef.current[topIdx];
    if (!topCard || topCard.flying) return;

    const p = clamp(Math.abs(topCard.x.x) / (T.current.th * 1.6), 0, 1);
    orderRef.current.forEach((idx) => {
      const o = simRef.current[idx];
      if (o && o !== topCard) o.d.x = Math.max(0, o.d.x - p);
    });

    if (dir > 0) {
      onApply(topCard.item);
    } else {
      onSkip?.(topCard.item);
    }

    if (isReducedMotion()) {
      const next = [...orderRef.current.slice(1), topIdx];
      orderRef.current = next;
      setOrderIndices(next);
      topCard.x.x = topCard.x.t = topCard.x.v = 0;
      topCard.y.x = topCard.y.t = topCard.y.v = 0;
      next.forEach((idx, depth) => {
        simRef.current[idx].d.x = simRef.current[idx].d.t = depth;
      });
      return;
    }

    topCard.flying = true;
    tune(topCard.x, 70, 17);
    tune(topCard.y, 70, 17);
    topCard.x.v = dir * Math.max(Math.abs(vx), 1500);
    topCard.x.t = dir * Math.max(window.innerWidth / 2 + 240, Math.abs(topCard.x.x) + 340);
    topCard.y.t = topCard.y.x + clamp(vy * 0.2, -120, 120);

    const next = [...orderRef.current.slice(1), topIdx];
    orderRef.current = next;
    setOrderIndices(next);

    after(0.42, () => {
      topCard.flying = false;
      tune(topCard.x, ...T.current.drag);
      tune(topCard.y, ...T.current.drag);
      topCard.x.x = topCard.x.t = topCard.x.v = 0;
      topCard.y.x = topCard.y.t = topCard.y.v = 0;
      topCard.d.x = next.length + 0.5;
    });
  };

  useEffect(() => {
    return register({
      frame(dt) {
        orderRef.current.forEach((idx, depth) => {
          if (simRef.current[idx]) simRef.current[idx].d.t = depth;
        });
        simRef.current.forEach((c) => {
          step(c.x, dt);
          step(c.y, dt);
          step(c.d, dt);
        });
      },
      render() {
        const topIdx = orderRef.current[0];
        const top = simRef.current[topIdx];
        const p =
          top && !top.flying
            ? clamp(Math.abs(top.x.x) / (T.current.th * 1.6), 0, 1)
            : 0;

        simRef.current.forEach((c, idx) => {
          const el = cardRefs.current[idx];
          if (!el) return;
          const isTop = c === top;
          const depth = Math.max(0, c.d.x - (isTop || c.flying ? 0 : p));
          const s = 1 - Math.min(depth, 3) * 0.045;
          const y = Math.min(depth, 3) * 8;
          const rot = c.x.x * 0.065 * c.grabSign;

          el.style.transform = `translate(${c.x.x.toFixed(2)}px, ${(c.y.x + y).toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
          el.style.opacity = clamp(3.6 - depth, 0, 1).toFixed(3);
          el.style.filter =
            depth > 0.01 ? `brightness(${(1 - Math.min(depth, 3) * 0.22).toFixed(3)})` : "";
          el.style.zIndex = String(c.flying ? 50 : 40 - Math.round(c.d.t));

          const saveEl = saveRefs.current[idx];
          const skipEl = skipRefs.current[idx];
          if (saveEl) {
            saveEl.style.opacity =
              isTop || c.flying ? clamp(c.x.x / T.current.th, 0, 1).toFixed(3) : "0";
          }
          if (skipEl) {
            skipEl.style.opacity =
              isTop || c.flying ? clamp(-c.x.x / T.current.th, 0, 1).toFixed(3) : "0";
          }
        });
      },
    });
  }, []);

  const topItem = simRef.current[orderIndices[0]]?.item;

  return (
    <div
      className={`flex flex-col items-center select-none ${className}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          fling(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          fling(1);
        }
      }}
    >
      <div className="relative w-[248px] h-[202px] mb-8" aria-live="polite">
        {items.map((item, idx) => {
          const isTop = orderIndices[0] === idx;
          return (
            <article
              key={item.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              tabIndex={isTop ? 0 : -1}
              aria-label={`${item.title}, ${item.subtitle}, ${item.badge}`}
              onPointerDown={(e) => {
                const c = simRef.current[idx];
                if (orderRef.current[0] !== idx || !c || c.flying) return;
                const r = e.currentTarget.getBoundingClientRect();
                dragRef.current = {
                  cardIdx: idx,
                  id: e.pointerId,
                  x0: e.clientX - c.x.x,
                  y0: e.clientY - c.y.x,
                  lx: e.clientX,
                  ly: e.clientY,
                  lt: performance.now(),
                  vx: 0,
                  vy: 0,
                };
                c.grabSign = e.clientY < r.top + r.height / 2 ? 1 : -1;
                tune(c.x, ...T.current.drag);
                tune(c.y, ...T.current.drag);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}
              }}
              onPointerMove={(e) => {
                const d = dragRef.current;
                if (!d || d.cardIdx !== idx || e.pointerId !== d.id) return;
                const c = simRef.current[idx];
                const now = performance.now();
                const dt = Math.max(1, now - d.lt) / 1000;
                d.vx = d.vx * 0.5 + ((e.clientX - d.lx) / dt) * 0.5;
                d.vy = d.vy * 0.5 + ((e.clientY - d.ly) / dt) * 0.5;
                d.lx = e.clientX;
                d.ly = e.clientY;
                d.lt = now;
                c.x.t = e.clientX - d.x0;
                c.y.t = (e.clientY - d.y0) * 0.6;
              }}
              onPointerUp={(e) => {
                const d = dragRef.current;
                if (!d || d.cardIdx !== idx || e.pointerId !== d.id) return;
                const c = simRef.current[idx];
                const { vx, vy } = d;
                dragRef.current = null;
                const x = c.x.t;
                const dir =
                  Math.abs(x) > T.current.th
                    ? (Math.sign(x) as 1 | -1)
                    : Math.abs(vx) > 700 && Math.sign(vx) === Math.sign(x || vx)
                    ? (Math.sign(vx) as 1 | -1)
                    : 0;
                if (dir !== 0) fling(dir, vx, vy);
                else {
                  tune(c.x, ...T.current.back);
                  tune(c.y, ...T.current.back);
                  c.x.t = 0;
                  c.y.t = 0;
                }
              }}
              onPointerCancel={() => {
                const d = dragRef.current;
                if (!d || d.cardIdx !== idx) return;
                const c = simRef.current[idx];
                dragRef.current = null;
                tune(c.x, ...T.current.back);
                tune(c.y, ...T.current.back);
                c.x.t = 0;
                c.y.t = 0;
              }}
              className="absolute inset-0 rounded-[20px] bg-[#12151C] border border-[#252C39] p-3 touch-none cursor-grab active:cursor-grabbing will-change-transform flex flex-col justify-between"
            >
              <div
                data-av={String(((item.avIndex - 1) % 6) + 1)}
                className="h-[92px] rounded-[12px] p-2.5 flex flex-col justify-between relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-black/45 backdrop-blur-sm text-[9px] font-bold text-white uppercase tracking-wider">
                    {item.active ? "Active Profile" : "Preset"}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-white/90 bg-black/35 px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                </div>
                <div className="text-base font-extrabold text-white tracking-tight">
                  {item.title}
                </div>
              </div>

              <div className="px-1 pt-1.5 space-y-1.5">
                <p className="text-[11px] text-[#929CAC] line-clamp-2 leading-snug">
                  {item.subtitle}
                </p>
                <div className="flex flex-wrap gap-1">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-semibold text-[#CBD5E1] bg-[#191E28] border border-[#252C39] rounded-full px-2 py-0.5"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <span
                ref={(el) => {
                  saveRefs.current[idx] = el;
                }}
                className="pointer-events-none absolute top-5 left-5 -rotate-12 rounded-full bg-[#65C991] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#04140A] opacity-0"
              >
                Activate
              </span>

              <span
                ref={(el) => {
                  skipRefs.current[idx] = el;
                }}
                className="pointer-events-none absolute top-5 right-5 rotate-12 rounded-full bg-[#F4F6FA] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#08090C] opacity-0"
              >
                Next
              </span>
            </article>
          );
        })}
      </div>

      {/* Accessible Non-Gesture Action Buttons */}
      <div className="flex items-center gap-2.5 w-[256px]">
        <button
          type="button"
          onClick={() => fling(-1)}
          className="flex-1 py-2 px-3 rounded-xl bg-[#131722] hover:bg-[#191E28] border border-[#252C39] text-xs font-semibold text-[#CBD5E1] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft size={13} />
          <span>Next Card</span>
        </button>
        <button
          type="button"
          onClick={() => fling(1)}
          className="flex-1 py-2 px-3 rounded-xl bg-[#1D4ED8] hover:bg-[#2563EB] border border-[#3B82F6] text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Check size={13} />
          <span>{topItem?.active ? "Open Deck" : "Activate"}</span>
          <ArrowRight size={12} />
        </button>
      </div>
    </div>
  );
};
