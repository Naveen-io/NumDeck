import React, { useEffect, useRef } from "react";
import { S, clamp, isReducedMotion, register, step } from "@/motion/springEngine";

interface NumberStepperProps {
  value: number;
  min: number;
  max: number;
  stepAmount?: number;
  suffix?: string;
  onChange: (nextValue: number) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * DesignBookmark Number Stepper (10_stepper.js) ported to React + shared springEngine.
 * Uses vertical roll spring (260, 24) for incoming/outgoing values plus horizontal
 * boundary wall-kick springs (600, 14) and label nudge (500, 16) when hitting min/max.
 */
export const NumberStepper: React.FC<NumberStepperProps> = ({
  value,
  min,
  max,
  stepAmount = 1,
  suffix = "",
  onChange,
  ariaLabel = "Numeric value",
  className = "",
}) => {
  const minusRef = useRef<HTMLButtonElement>(null);
  const plusRef = useRef<HTMLButtonElement>(null);
  const numRef = useRef<HTMLDivElement>(null);
  const naRef = useRef<HTMLSpanElement>(null);
  const nbRef = useRef<HTMLSpanElement>(null);

  const prevValueRef = useRef(value);
  const dirRef = useRef(1);
  const R = useRef(S(0, 260, 24));
  const KM = useRef(S(0, 600, 14));
  const KP = useRef(S(0, 600, 14));
  const NN = useRef(S(0, 500, 16));

  useEffect(() => {
    const prev = prevValueRef.current;
    if (prev !== value) {
      dirRef.current = value > prev ? 1 : -1;
      if (nbRef.current) nbRef.current.textContent = `${prev}${suffix}`;
      if (naRef.current) naRef.current.textContent = `${value}${suffix}`;
      prevValueRef.current = value;
      if (!isReducedMotion()) {
        R.current.x = 1;
        R.current.v = 0;
      } else {
        R.current.x = 0;
        R.current.v = 0;
      }
    } else if (naRef.current) {
      naRef.current.textContent = `${value}${suffix}`;
    }
  }, [value, suffix]);

  useEffect(() => {
    if (naRef.current) naRef.current.textContent = `${value}${suffix}`;
    return register({
      frame(dt) {
        step(R.current, dt);
        step(KM.current, dt);
        step(KP.current, dt);
        step(NN.current, dt);
      },
      render() {
        const r = R.current.x;
        const dir = dirRef.current;
        if (naRef.current && nbRef.current) {
          naRef.current.style.transform = `translateY(${(dir * r * 100).toFixed(2)}%)`;
          naRef.current.style.opacity = clamp(1 - Math.abs(r), 0, 1).toFixed(3);
          nbRef.current.style.transform = `translateY(${((r - 1) * dir * 100).toFixed(2)}%)`;
          nbRef.current.style.opacity = clamp(r, 0, 1).toFixed(3);
        }
        if (minusRef.current) {
          minusRef.current.style.transform = `translateX(${(KM.current.x * 0.06).toFixed(2)}px)`;
        }
        if (plusRef.current) {
          plusRef.current.style.transform = `translateX(${(KP.current.x * 0.06).toFixed(2)}px)`;
        }
        if (numRef.current) {
          numRef.current.style.transform = `translateX(${(NN.current.x * 0.04).toFixed(2)}px)`;
        }
      },
    });
  }, []);

  const triggerStep = (delta: number) => {
    const next = clamp(value + delta * stepAmount, min, max);
    if (next === value) {
      if (!isReducedMotion()) {
        (delta < 0 ? KM.current : KP.current).v = 300 * (delta < 0 ? -1 : 1);
        NN.current.v = 160 * delta;
      }
      return;
    }
    onChange(next);
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-xl bg-[#131722] border border-[#202736] p-1 ${className}`}
      role="spinbutton"
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") {
          e.preventDefault();
          triggerStep(1);
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
          e.preventDefault();
          triggerStep(-1);
        }
      }}
    >
      <button
        ref={minusRef}
        type="button"
        aria-label={`Decrease ${ariaLabel}`}
        onClick={() => triggerStep(-1)}
        className={`grid h-7 w-7 place-items-center rounded-lg bg-[#191E28] hover:bg-[#222938] text-[#F4F6FA] cursor-pointer will-change-transform transition-opacity ${
          value <= min ? "opacity-40" : ""
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
          <path d="M6 12h12" />
        </svg>
      </button>

      <div
        ref={numRef}
        aria-live="polite"
        className="relative h-7 min-w-[48px] px-1 overflow-hidden text-xs font-mono font-bold tabular-nums text-[#F4F6FA] will-change-transform"
      >
        <span ref={naRef} className="absolute inset-0 grid place-items-center will-change-[transform,opacity]" />
        <span ref={nbRef} className="absolute inset-0 grid place-items-center will-change-[transform,opacity] opacity-0" aria-hidden="true" />
      </div>

      <button
        ref={plusRef}
        type="button"
        aria-label={`Increase ${ariaLabel}`}
        onClick={() => triggerStep(1)}
        className={`grid h-7 w-7 place-items-center rounded-lg bg-[#191E28] hover:bg-[#222938] text-[#F4F6FA] cursor-pointer will-change-transform transition-opacity ${
          value >= max ? "opacity-40" : ""
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
          <path d="M6 12h12M12 6v12" />
        </svg>
      </button>
    </div>
  );
};
