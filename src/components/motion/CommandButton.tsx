"use client";

/**
 * Command button, DesignBookmark (designbookmark.com/motion).
 * React 19 + Tailwind v4 + motion. MIT.
 * Preserves exact PRESS spring (stiffness: 520, damping: 34, mass: 0.6),
 * openSpring(bounce), SWAP blur transition, live modifier keycap lighting,
 * and extends cleanly with interactive result dropdown support for TopBar search.
 */

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";

const THEME = {
  "--cb-bg": "var(--nd-surface, #131722)",
  "--cb-bg-hover": "var(--nd-elevated, #181E2C)",
  "--cb-text": "var(--nd-text-2, #CBD5E1)",
  "--cb-strong": "var(--nd-text, #F4F6FA)",
  "--cb-placeholder": "var(--nd-text-muted, #626D7E)",
  "--cb-muted": "var(--nd-text-muted, #929CAC)",
  "--cb-key": "var(--fill-1, rgba(255,255,255,.07))",
  "--cb-key-on": "var(--nd-accent-soft, rgba(57,123,255,.35))",
} as CSSProperties;

const PRESS = { stiffness: 520, damping: 34, mass: 0.6 };
const openSpring = (bounce: number) => ({
  type: "spring" as const,
  stiffness: 300,
  damping: 34 - (Math.min(100, Math.max(0, bounce)) / 100) * 20,
});
const SWAP = { duration: 0.18, ease: [0.23, 1, 0.32, 1] } as const;

type Modifier = "mod" | "ctrl" | "alt" | "shift";
const MODIFIERS: Modifier[] = ["mod", "ctrl", "alt", "shift"];
const MAC: Record<Modifier, string> = { mod: "⌘", ctrl: "⌃", alt: "⌥", shift: "⇧" };
const PC: Record<Modifier, string> = { mod: "Ctrl", ctrl: "Ctrl", alt: "Alt", shift: "Shift" };

function parse(shortcut: string) {
  const parts = shortcut
    .toLowerCase()
    .split("+")
    .map((p) => p.trim())
    .filter(Boolean);
  const modifiers = parts.filter((p): p is Modifier =>
    MODIFIERS.includes(p as Modifier)
  );
  const key = parts.find((p) => !MODIFIERS.includes(p as Modifier)) ?? "k";
  return { modifiers, key };
}

const isKey = (e: KeyboardEvent, key: string) =>
  e.key.toLowerCase() === key ||
  e.code === `Key${key.toUpperCase()}` ||
  e.code === `Digit${key}`;

const noSubscribe = () => () => {};
function readIsMac() {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad|ipod/i.test(
    nav.userAgentData?.platform ?? navigator.platform
  );
}

function isDown(m: Modifier, e: KeyboardEvent, mac: boolean) {
  if (m === "mod") return mac ? e.metaKey : e.ctrlKey;
  if (m === "ctrl") return e.ctrlKey;
  if (m === "alt") return e.altKey;
  return e.shiftKey;
}

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function Key({ label, on = false }: { label: string; on?: boolean }) {
  return (
    <kbd
      data-on={on || undefined}
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[var(--cb-key)] px-1.5 font-sans text-[10px] font-semibold leading-none text-[var(--cb-muted)] transition-colors duration-150 data-[on]:bg-[var(--cb-key-on)] data-[on]:text-[var(--cb-strong)] data-[on]:duration-75"
    >
      {label}
    </kbd>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-3.5 shrink-0 text-[var(--cb-muted)]"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export interface CommandResult {
  id: string;
  label: string;
  sublabel?: string;
  badge?: string;
  onSelect: () => void;
}

type Props = {
  children?: ReactNode;
  shortcut?: string;
  placeholder?: string;
  onSearch?: (query: string) => void;
  getResults?: (query: string) => CommandResult[];
  width?: number;
  bounce?: number;
  className?: string;
  style?: CSSProperties;
};

export default function CommandButton({
  children = "Find key",
  shortcut = "mod+k",
  placeholder = "Search keys & profiles...",
  onSearch,
  getResults,
  width = 250,
  bounce = 30,
  className = "",
  style,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();
  const mac = useSyncExternalStore(noSubscribe, readIsMac, () => null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [held, setHeld] = useState<{ mods: Modifier[]; key: boolean }>({
    mods: [],
    key: false,
  });

  const pressTarget = useMotionValue(1);
  const scale = useSpring(pressTarget, PRESS);
  const press = (down: boolean) => pressTarget.set(down && !reduce ? 0.97 : 1);

  const { modifiers, key } = parse(shortcut);
  const live = useRef({ modifiers, key, open });
  useLayoutEffect(() => {
    live.current = { modifiers, key, open };
  });
  const takeFocus = useRef(false);

  const openWith = (trusted: boolean) => {
    takeFocus.current = trusted;
    setOpen(true);
  };
  const close = () => {
    if (!live.current.open) return;
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
    input.current?.blur();
  };

  useEffect(() => {
    if (mac === null) return;
    const sync = (e: KeyboardEvent, down: boolean) => {
      const { modifiers: mods, key: k } = live.current;
      const next = {
        mods: mods.filter((m) => isDown(m, e, mac)),
        key: down && isKey(e, k),
      };
      setHeld((cur) =>
        cur.key === next.key && cur.mods.join() === next.mods.join() ? cur : next
      );
      press(next.key || next.mods.length > 0);
    };
    const onDown = (e: KeyboardEvent) => {
      const { modifiers: mods, key: k, open: isOpen } = live.current;
      if (isOpen) return;
      if (!mods.some((m) => m !== "shift") && typing(e.target)) return;
      sync(e, true);
      if (!e.repeat && mods.every((m) => isDown(m, e, mac)) && isKey(e, k)) {
        e.preventDefault();
        openWith(e.isTrusted);
      }
    };
    const onUp = (e: KeyboardEvent) => sync(e, false);
    const release = () => {
      setHeld({ mods: [], key: false });
      press(false);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", release);
    };
  }, [mac]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const results = open && getResults ? getResults(query) : [];
  const labels = mac === false ? PC : MAC;

  return (
    <div ref={root} className="relative z-40">
      <motion.div
        layout
        transition={{ layout: reduce ? { duration: 0 } : openSpring(bounce) }}
        style={{
          ...THEME,
          ...style,
          scale,
          borderRadius: 10,
          width: open ? width : "auto",
        }}
        onPointerDown={() => {
          if (!open) press(true);
        }}
        onPointerUp={() => press(false)}
        onPointerLeave={() => press(false)}
        className={`relative flex h-8 items-center overflow-hidden border border-[#202736] bg-[var(--cb-bg)] text-xs font-medium text-[var(--cb-text)] transition-colors duration-150 ${
          open ? "border-[#397BFF]/70" : "hover:bg-[var(--cb-bg-hover)]"
        } ${className}`}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {open ? (
            <motion.div
              key="field"
              className="flex w-full items-center gap-2 pl-2.5 pr-2"
              initial={{ opacity: 0, filter: "blur(4px)" }}
              animate={{
                opacity: 1,
                filter: "blur(0px)",
                transition: { ...SWAP, delay: 0.06 },
              }}
              exit={{ opacity: 0, filter: "blur(4px)", transition: SWAP }}
              onAnimationStart={() =>
                takeFocus.current && input.current?.focus({ preventScroll: true })
              }
            >
              <SearchIcon />
              <input
                ref={input}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    close();
                  } else if (e.key === "ArrowDown" && results.length > 0) {
                    e.preventDefault();
                    setActiveIndex((prev) => (prev + 1) % results.length);
                  } else if (e.key === "ArrowUp" && results.length > 0) {
                    e.preventDefault();
                    setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
                  } else if (e.key === "Enter") {
                    if (results[activeIndex]) {
                      results[activeIndex].onSelect();
                      close();
                    } else if (query.trim()) {
                      onSearch?.(query.trim());
                      close();
                    }
                  }
                }}
                placeholder={placeholder}
                aria-label={placeholder}
                className="min-w-0 flex-1 bg-transparent text-xs text-[var(--cb-strong)] outline-none placeholder:text-[var(--cb-placeholder)]"
              />
              <button
                type="button"
                onClick={() => close()}
                className="cursor-pointer"
                aria-label="Close command search"
              >
                <Key label="Esc" />
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="button"
              type="button"
              aria-keyshortcuts={[
                ...modifiers.map((m) =>
                  m === "mod"
                    ? mac
                      ? "Meta"
                      : "Control"
                    : m[0].toUpperCase() + m.slice(1)
                ),
                key.toUpperCase(),
              ].join("+")}
              aria-expanded={false}
              onClick={(e) => openWith(e.isTrusted)}
              className="flex h-8 cursor-pointer select-none items-center gap-2 whitespace-nowrap pl-2.5 pr-2 outline-none"
              initial={{ opacity: 0, filter: "blur(4px)" }}
              animate={{
                opacity: 1,
                filter: "blur(0px)",
                transition: { ...SWAP, delay: 0.06 },
              }}
              exit={{ opacity: 0, filter: "blur(4px)", transition: SWAP }}
            >
              <SearchIcon />
              <span className="text-[11px] font-semibold">{children}</span>
              <span
                aria-hidden="true"
                className={`flex items-center gap-0.5 transition-opacity duration-200 ${
                  mac === null ? "opacity-0" : ""
                }`}
              >
                {modifiers.map((m) => (
                  <Key key={m} label={labels[m]} on={held.mods.includes(m)} />
                ))}
                <Key
                  label={key.length === 1 ? key.toUpperCase() : key}
                  on={held.key}
                />
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {open && getResults && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            style={{ width }}
            className="absolute right-0 top-10 rounded-xl border border-[#252C39] bg-[#111520] shadow-2xl p-1.5 z-50 max-h-64 overflow-y-auto"
          >
            {results.length === 0 ? (
              <div className="px-3 py-3 text-center text-[11px] text-[#64748B]">
                No matching keys or profiles
              </div>
            ) : (
              results.map((res, idx) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => {
                    res.onSelect();
                    close();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left cursor-pointer transition-colors ${
                    idx === activeIndex
                      ? "bg-[#182030] text-[#F4F6FA]"
                      : "text-[#CBD5E1] hover:bg-[#161B28]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{res.label}</div>
                    {res.sublabel && (
                      <div className="text-[10px] text-[#64748B] truncate font-mono">
                        {res.sublabel}
                      </div>
                    )}
                  </div>
                  {res.badge && (
                    <span className="shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#191E28] border border-[#252C39] text-[#397BFF]">
                      {res.badge}
                    </span>
                  )}
                </button>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
