import React, { useEffect, useRef, useState } from "react";
import { S, after, cancel, clamp, register, step, type MotionTimer } from "@/motion/springEngine";

interface FileDropProps {
  title: string;
  subtitle: string;
  accept: string;
  maxBytes?: number;
  ariaLabel?: string;
  onFile: (file: File) => Promise<string | void>;
  className?: string;
}

const CIRC = 2 * Math.PI * 30;
const formatBytes = (b: number) =>
  b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`;
const shortName = (n: string) =>
  n.length > 22 ? `${n.slice(0, 11)}…${n.slice(-8)}` : n;

/**
 * DesignBookmark File Drop (08_drop.js) ported to React + shared springEngine.
 * Uses real drag/drop and file input selection (zero fake ghost demo), with exact
 * hover lift, arrow bob (sin(clock*7)), ring arc progress, flood completion/error states,
 * and rolling dual-line text transitions.
 */
export const FileDrop: React.FC<FileDropProps> = ({
  title,
  subtitle,
  accept,
  maxBytes = 5 * 1024 * 1024,
  ariaLabel = "Drop a file here or press Enter to choose one.",
  onFile,
  className = "",
}) => {
  const zoneRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const floodRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const upRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const okRef = useRef<HTMLSpanElement>(null);
  const tickRef = useRef<SVGPathElement>(null);
  const tWrapRef = useRef<HTMLDivElement>(null);
  const sWrapRef = useRef<HTMLDivElement>(null);
  const pickRef = useRef<HTMLInputElement>(null);

  const [statusKind, setStatusKind] = useState<"idle" | "upload" | "done" | "error">("idle");

  const ZS = useRef(S(1, 380, 16));
  const ZH = useRef(S(0, 300, 26));
  const CS = useRef(S(1, 420, 14));
  const UP = useRef(S(1, 420, 30));
  const PO = useRef(S(0, 420, 30));
  const RO = useRef(S(0, 300, 30));
  const G = useRef(S(0, 260, 21));
  const K = useRef(S(0, 200, 26));

  const lineT = useRef<{ cur: HTMLSpanElement | null; old: HTMLSpanElement | null; o: ReturnType<typeof S> }>({
    cur: null,
    old: null,
    o: S(1, 360, 30),
  });
  const lineS = useRef<{ cur: HTMLSpanElement | null; old: HTMLSpanElement | null; o: ReturnType<typeof S> }>({
    cur: null,
    old: null,
    o: S(1, 360, 30),
  });

  const phaseRef = useRef<"idle" | "upload" | "done" | "error">("idle");
  const progressRef = useRef(0);
  const hoverClockRef = useRef(-9);
  const clockRef = useRef(0);
  const resetTimerRef = useRef<MotionTimer | null>(null);

  const say = (line: typeof lineT.current, wrap: HTMLDivElement | null, text: string) => {
    if (!wrap || !line.cur || line.cur.textContent === text) return;
    if (line.old) line.old.remove();
    line.old = line.cur;
    const next = document.createElement("span");
    next.className = "absolute inset-x-0 top-0 whitespace-nowrap overflow-hidden text-ellipsis will-change-[transform,opacity]";
    next.textContent = text;
    wrap.appendChild(next);
    line.cur = next;
    line.o.x = 0;
    line.o.v = 0;
    line.o.t = 1;
  };

  useEffect(() => {
    if (arcRef.current) arcRef.current.style.strokeDasharray = CIRC.toFixed(2);
    if (tWrapRef.current) {
      const span = document.createElement("span");
      span.className = "absolute inset-x-0 top-0 whitespace-nowrap overflow-hidden text-ellipsis will-change-[transform,opacity]";
      span.textContent = title;
      tWrapRef.current.innerHTML = "";
      tWrapRef.current.appendChild(span);
      lineT.current.cur = span;
    }
    if (sWrapRef.current) {
      const span = document.createElement("span");
      span.className = "absolute inset-x-0 top-0 whitespace-nowrap overflow-hidden text-ellipsis will-change-[transform,opacity]";
      span.textContent = subtitle;
      sWrapRef.current.innerHTML = "";
      sWrapRef.current.appendChild(span);
      lineS.current.cur = span;
    }

    const unregister = register({
      frame(dt) {
        clockRef.current += dt;
        ZH.current.t =
          phaseRef.current !== "upload" &&
          clockRef.current - hoverClockRef.current < 0.16
            ? 1
            : 0;
        [
          ZS.current,
          ZH.current,
          CS.current,
          UP.current,
          PO.current,
          RO.current,
          G.current,
          K.current,
          lineT.current.o,
          lineS.current.o,
        ].forEach((s) => step(s, dt));
      },
      render() {
        const h = clamp(ZH.current.x, 0, 1);
        if (zoneRef.current) {
          zoneRef.current.style.setProperty("--h", h.toFixed(3));
          zoneRef.current.style.transform = `scale(${(ZS.current.x * (1 + 0.02 * h)).toFixed(4)})`;
        }
        if (coreRef.current) {
          coreRef.current.style.transform = `translateY(${(-4 * h).toFixed(2)}px) scale(${CS.current.x.toFixed(4)})`;
        }
        const bob = -3 * h * (0.5 + 0.5 * Math.sin(clockRef.current * 7));
        if (upRef.current) {
          upRef.current.style.opacity = clamp(UP.current.x, 0, 1).toFixed(3);
          upRef.current.style.transform = `translateY(${(bob + (1 - UP.current.x) * -10).toFixed(2)}px) scale(${(
            0.6 +
            0.4 * UP.current.x
          ).toFixed(3)})`;
        }
        if (pctRef.current) {
          pctRef.current.style.opacity = clamp(PO.current.x, 0, 1).toFixed(3);
          pctRef.current.style.transform = `scale(${(0.7 + 0.3 * PO.current.x).toFixed(3)})`;
          pctRef.current.textContent = String(Math.round(progressRef.current * 100));
        }
        if (ringRef.current) ringRef.current.style.opacity = clamp(RO.current.x, 0, 1).toFixed(3);
        if (arcRef.current) arcRef.current.style.strokeDashoffset = (CIRC * (1 - progressRef.current)).toFixed(2);
        if (floodRef.current) floodRef.current.style.transform = `scale(${Math.max(0, G.current.x).toFixed(4)})`;
        if (okRef.current) okRef.current.style.opacity = clamp(K.current.x * 4, 0, 1).toFixed(3);
        if (tickRef.current) tickRef.current.style.strokeDashoffset = (24 * (1 - clamp(K.current.x, 0, 1))).toFixed(2);

        [lineT.current, lineS.current].forEach((l) => {
          const o = clamp(l.o.x, 0, 1);
          if (l.cur) {
            l.cur.style.opacity = clamp((o - 0.35) / 0.65, 0, 1).toFixed(3);
            l.cur.style.transform = `translateY(${((1 - l.o.x) * 14).toFixed(2)}px)`;
          }
          if (l.old) {
            if (o > 0.985) {
              l.old.remove();
              l.old = null;
            } else {
              l.old.style.opacity = clamp(1 - o * 1.8, 0, 1).toFixed(3);
              l.old.style.transform = `translateY(${(-l.o.x * 14).toFixed(2)}px)`;
            }
          }
        });
      },
    });

    return () => {
      unregister();
      cancel(resetTimerRef.current);
    };
  }, [title, subtitle]);

  const scheduleReset = () => {
    cancel(resetTimerRef.current);
    resetTimerRef.current = after(2.2, () => {
      phaseRef.current = "idle";
      setStatusKind("idle");
      G.current.t = 0;
      K.current.t = 0;
      UP.current.t = 1;
      PO.current.t = 0;
      RO.current.t = 0;
      progressRef.current = 0;
      say(lineT.current, tWrapRef.current, title);
      say(lineS.current, sWrapRef.current, subtitle);
    });
  };

  const processFile = async (file?: File) => {
    if (!file || phaseRef.current === "upload") return;
    cancel(resetTimerRef.current);

    if (file.size > maxBytes) {
      phaseRef.current = "error";
      setStatusKind("error");
      UP.current.t = 0;
      PO.current.t = 0;
      RO.current.t = 0;
      G.current.t = 1;
      K.current.t = 1;
      CS.current.x = 0.86;
      say(lineT.current, tWrapRef.current, "File exceeds limit");
      say(lineS.current, sWrapRef.current, `Max ${formatBytes(maxBytes)} allowed`);
      scheduleReset();
      return;
    }

    phaseRef.current = "upload";
    setStatusKind("upload");
    progressRef.current = 0.35;
    UP.current.t = 0;
    PO.current.t = 1;
    RO.current.t = 1;
    G.current.t = 0;
    K.current.t = 0;
    CS.current.x = 1.18;
    ZS.current.x = 0.97;
    const name = shortName(file.name);
    say(lineT.current, tWrapRef.current, `Reading ${name}`);
    say(lineS.current, sWrapRef.current, formatBytes(file.size));

    try {
      progressRef.current = 0.78;
      const doneMsg = await onFile(file);
      progressRef.current = 1;
      phaseRef.current = "done";
      setStatusKind("done");
      PO.current.t = 0;
      RO.current.t = 0;
      G.current.t = 1;
      K.current.t = 1;
      CS.current.x = 0.86;
      say(lineT.current, tWrapRef.current, doneMsg || "Loaded successfully");
      say(lineS.current, sWrapRef.current, `${name} · ${formatBytes(file.size)}`);
      scheduleReset();
    } catch (err) {
      progressRef.current = 0;
      phaseRef.current = "error";
      setStatusKind("error");
      PO.current.t = 0;
      RO.current.t = 0;
      G.current.t = 1;
      K.current.t = 1;
      CS.current.x = 0.86;
      say(lineT.current, tWrapRef.current, "Import failed");
      say(lineS.current, sWrapRef.current, err instanceof Error ? err.message : "Invalid file format");
      scheduleReset();
    }
  };

  return (
    <div
      ref={zoneRef}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onDragOver={(e) => {
        e.preventDefault();
        hoverClockRef.current = clockRef.current;
      }}
      onPointerEnter={() => {
        hoverClockRef.current = clockRef.current;
      }}
      onPointerMove={() => {
        hoverClockRef.current = clockRef.current;
      }}
      onPointerDown={() => {
        ZS.current.x = 0.975;
      }}
      onDrop={(e) => {
        e.preventDefault();
        hoverClockRef.current = -9;
        void processFile(e.dataTransfer?.files?.[0]);
      }}
      onClick={(e) => {
        if (e.target !== pickRef.current) pickRef.current?.click();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pickRef.current?.click();
        }
      }}
      className={`relative rounded-xl border border-[#252C39] bg-[#0B0E14] px-4 py-4 flex items-center gap-4 cursor-pointer overflow-hidden will-change-transform select-none ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[#397BFF]/[0.08]"
        style={{ opacity: "var(--h, 0)" }}
      />

      <div
        ref={coreRef}
        className="relative z-10 h-12 w-12 shrink-0 rounded-full bg-[#191E28] border border-[#252C39] will-change-transform"
      >
        <div
          ref={floodRef}
          className={`absolute inset-0 rounded-full will-change-transform ${
            statusKind === "error" ? "bg-[#ED7777]" : "bg-[#65C991]"
          }`}
          style={{ transform: "scale(0)" }}
        />

        <svg
          ref={ringRef}
          viewBox="0 0 72 72"
          fill="none"
          strokeWidth={4}
          strokeLinecap="round"
          className="absolute inset-0 h-full w-full -rotate-90 opacity-0"
        >
          <circle cx="36" cy="36" r="30" stroke="rgba(255,255,255,0.14)" />
          <circle ref={arcRef} cx="36" cy="36" r="30" stroke="#397BFF" />
        </svg>

        <span
          ref={upRef}
          className="absolute inset-0 grid place-items-center text-[#F4F6FA] will-change-[transform,opacity]"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
          </svg>
        </span>

        <span
          ref={pctRef}
          className="absolute inset-0 grid place-items-center text-xs font-bold tabular-nums text-[#F4F6FA] opacity-0 will-change-[transform,opacity]"
        >
          0
        </span>

        <span
          ref={okRef}
          className="absolute inset-0 grid place-items-center text-[#04140A] opacity-0 will-change-[transform,opacity]"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <path
              ref={tickRef}
              d={statusKind === "error" ? "M7 7l10 10M17 7L7 17" : "M5 12.5l4.5 4.5L19 7.5"}
              style={{ strokeDasharray: 24, strokeDashoffset: 24 }}
            />
          </svg>
        </span>
      </div>

      <div className="relative z-10 min-w-0 flex-1 space-y-0.5">
        <div
          ref={tWrapRef}
          className="relative h-5 overflow-hidden text-xs font-bold text-[#F4F6FA]"
        />
        <div
          ref={sWrapRef}
          className="relative h-4 overflow-hidden text-[11px] text-[#929CAC] tabular-nums"
        />
      </div>

      <input
        ref={pickRef}
        type="file"
        accept={accept}
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void processFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
};
