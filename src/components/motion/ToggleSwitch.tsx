import React, { useEffect, useRef } from "react";
import { S, clamp, isReducedMotion, register, step } from "@/motion/springEngine";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
  accentColor?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * DesignBookmark Toggle Switch (11_switch.js) ported to React + shared springEngine.
 * Two-spring pill: position spring (320, 18) bounces gently while stretch spring (300, 20)
 * kicks the thumb horizontally during travel before rounding back. No auto-flip demo loop.
 */
export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
  accentColor = "#397BFF",
  disabled = false,
  className = "",
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const pRef = useRef(S(checked ? 1 : 0, 320, 18));
  const wRef = useRef(S(0, 300, 20));
  const checkedRef = useRef(checked);

  useEffect(() => {
    const prev = checkedRef.current;
    checkedRef.current = checked;
    const p = pRef.current;
    const w = wRef.current;
    p.t = checked ? 1 : 0;
    if (prev !== checked) {
      w.t = 0;
      w.v = isReducedMotion() ? 0 : 60;
      if (isReducedMotion()) {
        p.x = p.t;
        p.v = 0;
      }
    }
  }, [checked]);

  useEffect(() => {
    const paint = () => {
      const btn = btnRef.current;
      const knob = knobRef.current;
      if (!btn || !knob) return;
      const p = pRef.current;
      const w = wRef.current;
      const grow = clamp(w.x, 0, 1) * 9;
      const x = p.x * 18;
      knob.style.width = `${(20 + grow).toFixed(2)}px`;
      knob.style.transform = `translateX(${(
        checkedRef.current ? x - grow * clamp(p.x, 0, 1) : x
      ).toFixed(2)}px)`;
      const fillPct = (clamp(p.x, 0, 1) * 100).toFixed(1);
      btn.style.background = `color-mix(in srgb, ${accentColor} ${fillPct}%, #1F2637)`;
    };

    paint();
    return register({
      frame(dt) {
        step(pRef.current, dt);
        step(wRef.current, dt);
      },
      render: paint,
    });
  }, [accentColor]);

  return (
    <button
      ref={btnRef}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        onChange(!checked);
        e.currentTarget.blur();
      }}
      className={`relative h-[26px] w-[44px] shrink-0 rounded-full border border-[#2A3347] p-0 transition-opacity cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
    >
      <span
        ref={knobRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-[2.5px] top-[2px] block h-[20px] w-[20px] rounded-full bg-white shadow-sm will-change-[transform,width]"
      />
    </button>
  );
};
