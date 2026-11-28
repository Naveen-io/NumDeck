import React, { useEffect, useRef, useState } from "react";
import { S, after, clamp, isReducedMotion, register, step } from "@/motion/springEngine";

export interface DynamicMenuItem {
  id: string;
  label: string;
  badge?: string;
  active?: boolean;
  onSelect: () => void;
}

interface DynamicMenuProps {
  title: string;
  items: DynamicMenuItem[];
  footerAction?: {
    label: string;
    onSelect: () => void;
  };
  closedWidth?: number;
  openWidth?: number;
  className?: string;
}

/**
 * DesignBookmark Dynamic Menu (02_menu.js) ported to React + shared springEngine.
 * Uses separate W (320, 26) and H (240, 22) springs plus line-to-cross toggle spring X (380, 24)
 * and staggered item rise springs (260, 22). No demo autoplay loop.
 */
export const DynamicMenu: React.FC<DynamicMenuProps> = ({
  title,
  items,
  footerAction,
  closedWidth = 176,
  openWidth = 264,
  className = "",
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const b1Ref = useRef<HTMLSpanElement>(null);
  const b2Ref = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [open, setOpen] = useState(false);
  const openRef = useRef(false);

  const CLOSED_H = 34;
  const ROW_H = 38;
  const totalRows = items.length + (footerAction ? 1 : 0);

  const W = useRef(S(closedWidth, 320, 26));
  const H = useRef(S(CLOSED_H, 240, 22));
  const X = useRef(S(0, 380, 24));
  const rowSprings = useRef<Array<ReturnType<typeof S>>>([]);

  useEffect(() => {
    rowSprings.current = Array.from({ length: totalRows }, () =>
      S(openRef.current ? 1 : 0, 260, 22)
    );
  }, [totalRows]);

  const applyOpenState = (nextOpen: boolean) => {
    openRef.current = nextOpen;
    setOpen(nextOpen);
    const maxW = Math.min(openWidth, Math.max(window.innerWidth - 32, closedWidth));
    W.current.t = nextOpen ? maxW : closedWidth;
    H.current.t = nextOpen ? CLOSED_H + 6 + totalRows * ROW_H + 8 : CLOSED_H;
    X.current.t = nextOpen ? 1 : 0;

    if (isReducedMotion()) {
      W.current.x = W.current.t;
      H.current.x = H.current.t;
      X.current.x = X.current.t;
      rowSprings.current.forEach((s) => {
        s.x = s.t = nextOpen ? 1 : 0;
      });
      return;
    }

    rowSprings.current.forEach((s, i) => {
      const delay = nextOpen
        ? 0.06 + i * 0.045
        : (rowSprings.current.length - 1 - i) * 0.025;
      after(delay, () => {
        if (openRef.current === nextOpen) s.t = nextOpen ? 1 : 0;
      });
    });
  };

  useEffect(() => {
    const onDocDown = (e: PointerEvent) => {
      if (openRef.current && !wrapRef.current?.contains(e.target as Node)) {
        applyOpenState(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openRef.current) {
        applyOpenState(false);
      }
    };
    document.addEventListener("pointerdown", onDocDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDocDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [totalRows, closedWidth, openWidth]);

  useEffect(() => {
    if (!openRef.current) {
      W.current.t = W.current.x = closedWidth;
    }
  }, [closedWidth]);

  useEffect(() => {
    return register({
      frame(dt) {
        step(W.current, dt);
        step(H.current, dt);
        step(X.current, dt);
        rowSprings.current.forEach((s) => step(s, dt));
      },
      render() {
        const menu = menuRef.current;
        if (!menu) return;
        menu.style.width = `${W.current.x.toFixed(2)}px`;
        menu.style.height = `${H.current.x.toFixed(2)}px`;
        const x = clamp(X.current.x, -0.1, 1.1);
        menu.style.borderRadius = `${(12 + 2 * clamp(x, 0, 1)).toFixed(2)}px`;
        if (b1Ref.current && b2Ref.current) {
          b1Ref.current.style.transform = `translateY(${(-3 * (1 - x)).toFixed(2)}px) rotate(${(45 * x).toFixed(2)}deg)`;
          b2Ref.current.style.transform = `translateY(${(3 * (1 - x)).toFixed(2)}px) rotate(${(-45 * x).toFixed(2)}deg)`;
        }
        const list = listRef.current;
        if (list) {
          const children = list.children;
          rowSprings.current.forEach((s, i) => {
            const li = children[i] as HTMLElement | undefined;
            if (!li) return;
            li.style.opacity = clamp(s.x, 0, 1).toFixed(3);
            li.style.transform = `translateY(${((1 - s.x) * 14).toFixed(2)}px)`;
          });
        }
      },
    });
  }, []);

  return (
    <div
      ref={wrapRef}
      style={{ width: closedWidth, height: CLOSED_H }}
      className={`relative shrink-0 z-40 ${className}`}
    >
      <div
        ref={menuRef}
        style={{ width: closedWidth, height: CLOSED_H }}
        className={`absolute left-0 top-0 overflow-hidden bg-[#131722] border transition-colors ${
          open
            ? "border-[#397BFF]/70 shadow-2xl"
            : "border-[#202736] hover:bg-[#181E2C]"
        }`}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => applyOpenState(!openRef.current)}
          className="h-[34px] w-full flex items-center justify-between pl-3 pr-2.5 text-xs font-semibold text-[#F4F6FA] cursor-pointer"
        >
          <span className="truncate">{title}</span>
          <span className="relative w-5 h-5 shrink-0 ml-2" aria-hidden="true">
            <span
              ref={b1Ref}
              className="absolute left-[3px] right-[3px] top-[9px] h-[1.8px] rounded-full bg-[#929CAC] will-change-transform"
            />
            <span
              ref={b2Ref}
              className="absolute left-[3px] right-[3px] top-[9px] h-[1.8px] rounded-full bg-[#929CAC] will-change-transform"
            />
          </span>
        </button>

        <ul
          ref={listRef}
          role="menu"
          aria-hidden={!open}
          className={`px-1.5 pb-1.5 pt-1 space-y-0.5 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
        >
          {items.map((item) => (
            <li key={item.id} role="none" className="opacity-0 will-change-[transform,opacity]">
              <button
                type="button"
                role="menuitem"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  item.onSelect();
                  applyOpenState(false);
                }}
                className={`w-full h-[36px] px-2.5 rounded-lg flex items-center justify-between text-xs font-semibold cursor-pointer transition-colors ${
                  item.active
                    ? "bg-[#14264A] text-[#397BFF]"
                    : "text-[#CBD5E1] hover:bg-[#191E28] hover:text-[#F4F6FA]"
                }`}
              >
                <span className="truncate">{item.label}</span>
                {item.badge && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#191E28] text-[#929CAC] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            </li>
          ))}

          {footerAction && (
            <li role="none" className="opacity-0 will-change-[transform,opacity] pt-0.5 border-t border-[#202736]">
              <button
                type="button"
                role="menuitem"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  footerAction.onSelect();
                  applyOpenState(false);
                }}
                className="w-full h-[36px] px-2.5 rounded-lg flex items-center justify-between text-xs font-bold text-[#397BFF] hover:bg-[#191E28] cursor-pointer transition-colors"
              >
                <span>{footerAction.label}</span>
                <span className="text-[10px] text-[#626D7E]">→</span>
              </button>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
};
