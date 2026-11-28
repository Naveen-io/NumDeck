import React, { useEffect, useRef, useState } from "react";
import { S, after, clamp, isReducedMotion, register, step } from "@/motion/springEngine";

export interface ExpandCardItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  chips: string[];
  ctaLabel: string;
  avIndex: number;
  icon: React.ReactNode;
  onAction: () => void;
}

interface ExpandCardListProps {
  items: ExpandCardItem[];
  className?: string;
}

const ROW = 72;
const GAP = 9;

/**
 * DesignBookmark Expand Card (06_expand.js) ported to React + shared springEngine.
 * Uses per-row springs p (240, 21), a (260, 28), y (300, 26), o (300, 30), s (300, 26).
 * Clicking any row (or pressing Enter/Space) glides it to the top and expands details & CTA
 * while siblings recede gracefully. No demo autoplay loop.
 */
export const ExpandCardList: React.FC<ExpandCardListProps> = ({
  items,
  className = "",
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const thumbRefs = useRef<Array<HTMLDivElement | null>>([]);
  const headRefs = useRef<Array<HTMLDivElement | null>>([]);
  const badgeRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const moreRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [openIndex, setOpenIndex] = useState<number>(-1);
  const openRef = useRef<number>(-1);

  const listHeight = Math.max(items.length * ROW + (items.length - 1) * GAP, 234);

  const sims = useRef(
    items.map((_, i) => ({
      i,
      p: S(0, 240, 21),
      a: S(0, 260, 28),
      y: S(i * (ROW + GAP), 300, 26),
      o: S(1, 300, 30),
      s: S(1, 300, 26),
    }))
  );

  const toggleRow = (targetIdx: number) => {
    const next = openRef.current === targetIdx ? -1 : targetIdx;
    openRef.current = next;
    setOpenIndex(next);

    sims.current.forEach((r) => {
      const home = r.i * (ROW + GAP);
      if (next < 0) {
        r.p.t = 0;
        r.a.t = 0;
        r.y.t = home;
        r.o.t = 1;
        r.s.t = 1;
        if (isReducedMotion()) {
          r.p.x = r.p.t;
          r.a.x = r.a.t;
          r.y.x = r.y.t;
          r.o.x = r.o.t;
          r.s.x = r.s.t;
        }
        return;
      }

      if (r.i === next) {
        r.p.t = 1;
        r.y.t = 0;
        r.o.t = 1;
        r.s.t = 1;
        if (rowRefs.current[r.i]) rowRefs.current[r.i]!.style.zIndex = "2";
        if (isReducedMotion()) {
          r.p.x = 1;
          r.a.x = r.a.t = 1;
          r.y.x = 0;
          r.o.x = 1;
          r.s.x = 1;
        } else {
          after(0.14, () => {
            if (openRef.current === next) r.a.t = 1;
          });
        }
      } else {
        r.a.t = 0;
        r.p.t = 0;
        r.o.t = 0;
        r.s.t = 0.94;
        r.y.t = home + (r.i < next ? -22 : 22);
        if (rowRefs.current[r.i]) rowRefs.current[r.i]!.style.zIndex = "1";
        if (isReducedMotion()) {
          r.p.x = r.p.t;
          r.a.x = r.a.t;
          r.y.x = r.y.t;
          r.o.x = r.o.t;
          r.s.x = r.s.t;
        }
      }
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openRef.current >= 0) {
        toggleRow(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    return register({
      frame(dt) {
        sims.current.forEach((r) => {
          step(r.p, dt);
          step(r.a, dt);
          step(r.y, dt);
          step(r.o, dt);
          step(r.s, dt);
        });
      },
      render() {
        const list = listRef.current;
        if (!list) return;
        const W = list.offsetWidth;
        sims.current.forEach((r, idx) => {
          const el = rowRefs.current[idx];
          const thumb = thumbRefs.current[idx];
          const head = headRefs.current[idx];
          const badge = badgeRefs.current[idx];
          const more = moreRefs.current[idx];
          if (!el || !thumb || !head || !badge || !more) return;

          const p = r.p.x;
          const q = clamp(p, 0, 1);
          const full = 114 + more.offsetHeight + 14;
          el.style.height = `${(ROW + p * (full - ROW)).toFixed(2)}px`;
          el.style.transform = `translateY(${r.y.x.toFixed(2)}px) scale(${r.s.x.toFixed(4)})`;
          el.style.opacity = clamp(r.o.x, 0, 1).toFixed(3);
          el.style.pointerEvents = r.o.t > 0.5 ? "auto" : "none";

          thumb.style.width = `${(40 + q * Math.max(W - 24 - 40, 0)).toFixed(2)}px`;
          thumb.style.height = `${Math.max(40, 40 + p * 8).toFixed(2)}px`;
          thumb.style.transform = `translateY(${(4 * (1 - p)).toFixed(2)}px)`;
          thumb.style.borderRadius = `${(10 + q * 3).toFixed(2)}px`;

          head.style.transform = `translate(${(64 - 52 * q).toFixed(2)}px, ${(18 + 52 * p).toFixed(2)}px)`;
          badge.style.transform = `translateY(${(28 + 44 * p).toFixed(2)}px)`;

          const a = clamp(r.a.x, 0, 1);
          more.style.opacity = a.toFixed(3);
          more.style.transform = `translateY(${((1 - r.a.x) * 10).toFixed(2)}px)`;
        });
      },
    });
  }, []);

  return (
    <div
      ref={listRef}
      style={{ height: listHeight }}
      className={`relative w-full select-none ${className}`}
    >
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.id}
            ref={(el) => {
              rowRefs.current[idx] = el;
            }}
            role="button"
            tabIndex={openIndex < 0 || isOpen ? 0 : -1}
            aria-expanded={isOpen}
            onClick={() => toggleRow(idx)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleRow(idx);
              }
            }}
            style={{ height: ROW, top: 0 }}
            className="absolute inset-x-0 rounded-2xl bg-[#10141D] border border-[#1E2534] hover:border-[#2E3A54] overflow-hidden cursor-pointer will-change-[transform,height,opacity]"
          >
            <div
              ref={(el) => {
                thumbRefs.current[idx] = el;
              }}
              data-av={String(((item.avIndex - 1) % 6) + 1)}
              className="absolute left-3 top-3 w-10 h-10 rounded-[10px] flex items-center justify-center text-white"
            >
              {item.icon}
            </div>

            <div
              ref={(el) => {
                headRefs.current[idx] = el;
              }}
              className="absolute left-0 top-0 will-change-transform pr-24"
            >
              <p className="text-xs font-bold leading-5 whitespace-nowrap text-[#F4F6FA]">
                {item.title}
              </p>
              <p className="text-[11px] leading-4 text-[#929CAC] whitespace-nowrap">
                {item.subtitle}
              </p>
            </div>

            <span
              ref={(el) => {
                badgeRefs.current[idx] = el;
              }}
              className="absolute right-4 top-0 text-[11px] font-bold text-[#397BFF] will-change-transform"
            >
              {item.badge}
            </span>

            <div
              ref={(el) => {
                moreRefs.current[idx] = el;
              }}
              className="absolute left-4 right-4 top-[114px] opacity-0 will-change-[transform,opacity]"
            >
              <p className="text-xs leading-relaxed text-[#CBD5E1]">
                {item.description}
              </p>
              <div className="flex items-center gap-1.5 mt-3">
                {item.chips.map((chip) => (
                  <span
                    key={chip}
                    className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#191E28] border border-[#252C39] text-[#CBD5E1] whitespace-nowrap"
                  >
                    {chip}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    item.onAction();
                  }}
                  className="ml-auto text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#397BFF] hover:bg-[#5B91FF] text-white whitespace-nowrap cursor-pointer"
                >
                  {item.ctaLabel}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
