import React, { useEffect, useRef, useState } from "react";
import { S, after, cancel, clamp, isReducedMotion, register, step, type MotionTimer } from "@/motion/springEngine";

interface WordRollProps {
  lead: string;
  words: string[];
  intervalSec?: number;
  className?: string;
}

interface LiveWord {
  el: HTMLSpanElement;
  letters: Array<{ el: HTMLSpanElement; s: ReturnType<typeof S> }>;
  out: boolean;
}

/**
 * DesignBookmark Word Roll (14_roll.js) ported to React + shared springEngine.
 * Uses width spring (320, 30) and per-letter stagger springs (420, 26)
 * at k * 0.022s out / 0.06 + k * 0.028s in. Click or Enter/Space rotates manually.
 */
export const WordRoll: React.FC<WordRollProps> = ({
  lead,
  words,
  intervalSec = 2.6,
  className = "",
}) => {
  const slotRef = useRef<HTMLSpanElement>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const idxRef = useRef(0);
  const widthSpring = useRef(S(0, 320, 30));
  const liveRef = useRef<LiveWord[]>([]);
  const timerRef = useRef<MotionTimer | null>(null);

  useEffect(() => {
    const slot = slotRef.current;
    if (!slot || words.length === 0) return;
    slot.innerHTML = "";
    liveRef.current = [];

    const makeWord = (word: string): LiveWord => {
      const el = document.createElement("span");
      el.className = "absolute left-0 top-0 flex";
      const letters = [...word].map((ch) => {
        const l = document.createElement("span");
        l.className = "inline-block whitespace-pre will-change-[transform,opacity]";
        l.textContent = ch;
        el.appendChild(l);
        return { el: l, s: S(1, 420, 26) };
      });
      slot.appendChild(el);
      return { el, letters, out: false };
    };

    const show = (word: string, first = false) => {
      liveRef.current.forEach((w) => {
        if (w.out) return;
        w.out = true;
        w.letters.forEach((l, k) => {
          if (isReducedMotion()) {
            l.s.x = l.s.t = -1;
          } else {
            after(k * 0.022, () => {
              l.s.t = -1;
            });
          }
        });
        after(isReducedMotion() ? 0.05 : 1, () => {
          w.el.remove();
          liveRef.current = liveRef.current.filter((x) => x !== w);
        });
      });

      const w = makeWord(word);
      w.letters.forEach((l, k) => {
        if (first || isReducedMotion()) {
          l.s.x = l.s.t = 0;
        } else {
          after(0.06 + k * 0.028, () => {
            l.s.t = 0;
          });
        }
      });
      liveRef.current.push(w);
      widthSpring.current.t = w.el.offsetWidth;
      if (first || isReducedMotion()) widthSpring.current.x = widthSpring.current.t;
    };

    const nextWord = () => {
      idxRef.current = (idxRef.current + 1) % words.length;
      setCurrentIdx(idxRef.current);
      show(words[idxRef.current], false);
      schedule();
    };

    const schedule = () => {
      cancel(timerRef.current);
      if (!isReducedMotion()) {
        timerRef.current = after(intervalSec, nextWord);
      }
    };

    show(words[0], true);
    schedule();
    if (document.fonts) {
      document.fonts.ready.then(() => {
        const latest = liveRef.current[liveRef.current.length - 1];
        if (latest) widthSpring.current.t = latest.el.offsetWidth;
      });
    }

    const unregister = register({
      frame(dt) {
        step(widthSpring.current, dt);
        liveRef.current.forEach((w) => w.letters.forEach((l) => step(l.s, dt)));
      },
      render() {
        slot.style.width = `${Math.max(widthSpring.current.x, 20)}px`;
        liveRef.current.forEach((w) =>
          w.letters.forEach((l) => {
            const y = l.s.x;
            l.el.style.transform = `translateY(${(y * 105).toFixed(2)}%)`;
            l.el.style.opacity = clamp(1 - Math.abs(y) * 0.9, 0, 1).toFixed(3);
          })
        );
      },
    });

    (slot as HTMLSpanElement & { _advanceWord?: () => void })._advanceWord = nextWord;

    return () => {
      unregister();
      cancel(timerRef.current);
    };
  }, [words.join("|"), intervalSec]);

  const advance = () => {
    const slot = slotRef.current as (HTMLSpanElement & { _advanceWord?: () => void }) | null;
    slot?._advanceWord?.();
  };

  return (
    <span
      role="button"
      tabIndex={0}
      onClick={advance}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          advance();
        }
      }}
      aria-label={`${lead} ${words[currentIdx] ?? ""}`}
      className={`inline-flex items-center gap-[0.26em] whitespace-nowrap cursor-pointer leading-[1.25] tracking-[-0.02em] font-bold ${className}`}
    >
      <span className="text-[#929CAC]" aria-hidden="true">
        {lead}
      </span>
      <span
        ref={slotRef}
        aria-hidden="true"
        className="relative inline-block h-[1.25em] text-[#397BFF]"
        style={{ clipPath: "inset(0 -0.5em)" }}
      />
    </span>
  );
};
