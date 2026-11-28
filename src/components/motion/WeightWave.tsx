import React, { useEffect, useRef } from "react";
import { S, clamp, isReducedMotion, register, step } from "@/motion/springEngine";

interface WeightWaveProps {
  text: string;
  className?: string;
}

const LIGHT = 300;
const BOLD = 820;
const SPREAD = 0.13;

/**
 * DesignBookmark Weight Wave (15_wave.js) ported to React + shared springEngine.
 * Drives per-character fontWeight springs (260, 22) via Gaussian bell curve around pointer focus.
 */
export const WeightWave: React.FC<WeightWaveProps> = ({ text, className = "" }) => {
  const waveRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wave = waveRef.current;
    if (!wave) return;
    wave.innerHTML = "";

    const letters = [...text].map((ch) => {
      const el = document.createElement("span");
      el.className = "inline-block whitespace-pre";
      el.style.fontWeight = String(LIGHT);
      el.textContent = ch;
      el.setAttribute("aria-hidden", "true");
      wave.appendChild(el);
      return { el, w: S(LIGHT, 260, 22), g: 0 };
    });

    const focus = S(-0.2, 150, 22);
    let hover = false;
    let t = 0;

    const onMove = (e: PointerEvent) => {
      const r = wave.getBoundingClientRect();
      if (!r.width) return;
      hover = true;
      focus.t = (e.clientX - r.left) / r.width;
    };
    const onLeave = () => {
      hover = false;
      t = 0;
    };

    wave.addEventListener("pointermove", onMove);
    wave.addEventListener("pointerleave", onLeave);

    const unregister = register({
      frame(dt) {
        if (isReducedMotion()) return;
        if (!hover) {
          t += dt;
          focus.t = -0.06 + 1.12 * (0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 4.6));
        }
        step(focus, dt);
        letters.forEach((l) => step(l.w, dt));
      },
      render() {
        if (isReducedMotion()) {
          letters.forEach((l) => {
            l.el.style.fontWeight = "600";
            l.el.style.opacity = "1";
          });
          return;
        }
        const total = wave.offsetWidth || 1;
        const centres = letters.map(
          (l) => (l.el.offsetLeft + l.el.offsetWidth / 2) / total
        );
        letters.forEach((l, k) => {
          const d = (centres[k] - focus.x) / SPREAD;
          l.g = Math.exp(-d * d);
          l.w.t = LIGHT + (BOLD - LIGHT) * l.g;
          l.el.style.fontWeight = clamp(l.w.x, 100, 900).toFixed(1);
          l.el.style.opacity = (
            0.62 +
            0.38 * clamp((l.w.x - LIGHT) / (BOLD - LIGHT), 0, 1)
          ).toFixed(3);
        });
      },
    });

    return () => {
      unregister();
      wave.removeEventListener("pointermove", onMove);
      wave.removeEventListener("pointerleave", onLeave);
    };
  }, [text]);

  return (
    <span ref={waveRef} aria-label={text} className={`whitespace-nowrap inline-block ${className}`} />
  );
};
