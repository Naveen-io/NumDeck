import React, { useEffect, useRef, useState } from "react";
import { S, after, cancel, clamp, register, step, type MotionTimer } from "@/motion/springEngine";

interface LoadingSuccessButtonProps {
  idleLabel: string;
  successLabel?: string;
  errorLabel?: string;
  idleWidth?: number;
  successWidth?: number;
  onAction: () => Promise<void | boolean>;
  className?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

/**
 * DesignBookmark Loading > Success (13_submit.js) ported to React + shared springEngine.
 * Springs W (300, 22), T (400, 30), P (300, 28), D (220, 20), G (200, 30), K (120, 20).
 * Morphs pill into spinner circle on async execution, only morphs to green success pill
 * when the real promise resolves (or red error pill if rejected), then settles back.
 */
export const LoadingSuccessButton: React.FC<LoadingSuccessButtonProps> = ({
  idleLabel,
  successLabel = "Saved",
  errorLabel = "Failed",
  idleWidth = 148,
  successWidth = 128,
  onAction,
  className = "",
  disabled = false,
  icon,
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const txtRef = useRef<HTMLSpanElement>(null);
  const spinRef = useRef<HTMLSpanElement>(null);
  const doneRef = useRef<HTMLSpanElement>(null);
  const tickRef = useRef<SVGPathElement>(null);

  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const W = useRef(S(idleWidth, 300, 22));
  const T = useRef(S(1, 400, 30));
  const P = useRef(S(0, 300, 28));
  const D = useRef(S(0, 220, 20));
  const G = useRef(S(0, 200, 30));
  const K = useRef(S(0, 120, 20));
  const rotRef = useRef(0);
  const modeRef = useRef<"idle" | "loading" | "success" | "error">("idle");
  const timersRef = useRef<MotionTimer[]>([]);

  const later = (sec: number, fn: () => void) => {
    const t = after(sec, () => {
      timersRef.current = timersRef.current.filter((x) => x !== t);
      fn();
    });
    timersRef.current.push(t);
  };

  useEffect(() => {
    if (tickRef.current) tickRef.current.style.strokeDasharray = "22";
    const unregister = register({
      frame(dt) {
        rotRef.current += dt * 360 * 1.4;
        step(W.current, dt);
        step(T.current, dt);
        step(P.current, dt);
        step(D.current, dt);
        step(G.current, dt);
        step(K.current, dt);
      },
      render() {
        const btn = btnRef.current;
        if (!btn) return;
        btn.style.width = `${W.current.x.toFixed(2)}px`;
        const g = clamp(G.current.x, 0, 1);
        const floodColor = modeRef.current === "error" ? "#ED7777" : "#65C991";
        btn.style.background =
          g > 0.01
            ? `color-mix(in srgb, ${floodColor} ${(g * 100).toFixed(1)}%, #1D4ED8)`
            : "";
        if (txtRef.current) {
          txtRef.current.style.opacity = clamp(T.current.x, 0, 1).toFixed(3);
          txtRef.current.style.transform = `translateY(${((1 - T.current.x) * 14).toFixed(2)}px)`;
        }
        if (spinRef.current) {
          spinRef.current.style.opacity = clamp(P.current.x, 0, 1).toFixed(3);
          spinRef.current.style.transform = `rotate(${(rotRef.current % 360).toFixed(1)}deg) scale(${(
            0.6 +
            0.4 * clamp(P.current.x, 0, 1.2)
          ).toFixed(3)})`;
        }
        if (doneRef.current) {
          doneRef.current.style.opacity = clamp(D.current.x, 0, 1).toFixed(3);
          doneRef.current.style.transform = `translateY(${((1 - D.current.x) * 12).toFixed(2)}px)`;
        }
        if (tickRef.current) {
          tickRef.current.style.strokeDashoffset = (22 * (1 - clamp(K.current.x, 0, 1))).toFixed(2);
        }
      },
    });

    return () => {
      unregister();
      timersRef.current.forEach(cancel);
      timersRef.current = [];
    };
  }, []);

  const handleClick = async () => {
    if (disabled || modeRef.current !== "idle") return;
    timersRef.current.forEach(cancel);
    timersRef.current = [];

    modeRef.current = "loading";
    setStatus("loading");
    T.current.t = 0;
    W.current.t = 38;
    P.current.t = 1;

    try {
      const ok = await onAction();
      if (ok === false) throw new Error("Operation returned false");

      modeRef.current = "success";
      setStatus("success");
      P.current.t = 0;
      W.current.t = successWidth;
      G.current.t = 1;
      D.current.t = 1;
      later(0.14, () => {
        K.current.t = 1;
      });
      later(1.6, () => {
        modeRef.current = "idle";
        setStatus("idle");
        D.current.t = 0;
        G.current.t = 0;
        K.current.t = 0;
        W.current.t = idleWidth;
        later(0.12, () => {
          T.current.t = 1;
        });
      });
    } catch {
      modeRef.current = "error";
      setStatus("error");
      P.current.t = 0;
      W.current.t = successWidth;
      G.current.t = 1;
      D.current.t = 1;
      later(0.14, () => {
        K.current.t = 1;
      });
      later(1.8, () => {
        modeRef.current = "idle";
        setStatus("idle");
        D.current.t = 0;
        G.current.t = 0;
        K.current.t = 0;
        W.current.t = idleWidth;
        later(0.12, () => {
          T.current.t = 1;
        });
      });
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      disabled={disabled}
      onClick={handleClick}
      aria-live="polite"
      aria-busy={status === "loading"}
      style={{ width: idleWidth }}
      className={`relative h-9 rounded-full border border-[#3B82F6] bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-xs font-bold overflow-hidden cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      <span
        ref={txtRef}
        style={{ color: "var(--nd-accent-fg, #FFFFFF)" }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 whitespace-nowrap will-change-[transform,opacity]"
      >
        {icon}
        <span>{idleLabel}</span>
      </span>

      <span
        ref={spinRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -ml-2.5 -mt-2.5 h-5 w-5 rounded-full opacity-0 will-change-[transform,opacity]"
        style={{
          background:
            "conic-gradient(from 0deg, rgba(255,255,255,0) 0 10%, #ffffff 85%, rgba(255,255,255,0) 85%)",
          WebkitMask: "radial-gradient(circle closest-side, transparent 66%, #000 72%)",
          mask: "radial-gradient(circle closest-side, transparent 66%, #000 72%)",
        }}
      />

      <span
        ref={doneRef}
        className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 whitespace-nowrap font-bold opacity-0 will-change-[transform,opacity] ${
          status === "error" ? "text-[#1A0505]" : "text-[#04140A]"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path
            ref={tickRef}
            d={status === "error" ? "M7 7l10 10M17 7L7 17" : "M5 12.5l4.5 4.5L19 7.5"}
          />
        </svg>
        <span>{status === "error" ? errorLabel : successLabel}</span>
      </span>
    </button>
  );
};
