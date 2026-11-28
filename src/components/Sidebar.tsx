import React, { useEffect, useRef, useState } from 'react';
import { Home, LayoutGrid, Settings, Power, Sliders, MonitorSmartphone } from 'lucide-react';
import { NavTab } from '../types';
import { S, after, clamp, isReducedMotion, register, step } from '@/motion/springEngine';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isDeckMode: boolean;
  onToggleDeckMode: () => void;
  activeProfileName: string;
}

/**
 * Navigation sidebar with DesignBookmark Sidebar Collapse physics and clean single Deck Mode switch.
 */
export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isDeckMode,
  onToggleDeckMode,
  activeProfileName,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const collapsedRef = useRef(false);

  const asideRef = useRef<HTMLElement>(null);
  const colBtnRef = useRef<HTMLButtonElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const hlRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelRefs = useRef<Array<HTMLElement | null>>([]);

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'deck', label: 'My Deck', icon: LayoutGrid },
    { id: 'mixer', label: 'Audio Mixer', icon: Sliders },
    { id: 'hud', label: 'HUD & Link', icon: MonitorSmartphone },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const activeIdx = Math.max(0, navItems.findIndex((i) => i.id === currentTab));

  const W = useRef(S(228, 260, 24));
  const R = useRef(S(0, 300, 22));
  const Y = useRef(S(0, 380, 28));
  const labelSprings = useRef(Array.from({ length: 10 }, () => S(1, 300, 26)));

  useEffect(() => {
    const activeBtn = itemRefs.current[activeIdx];
    if (activeBtn) {
      Y.current.t = activeBtn.offsetTop;
      if (isReducedMotion()) Y.current.x = Y.current.t;
    }
  }, [activeIdx, collapsed]);

  useEffect(() => {
    const activeBtn = itemRefs.current[activeIdx];
    if (activeBtn) Y.current.x = Y.current.t = activeBtn.offsetTop;

    return register({
      frame(dt) {
        step(W.current, dt);
        step(R.current, dt);
        step(Y.current, dt);
        labelSprings.current.forEach((s) => step(s, dt));
      },
      render() {
        const aside = asideRef.current;
        if (!aside) return;
        aside.style.width = `${W.current.x.toFixed(2)}px`;

        if (colBtnRef.current) {
          const arrow = colBtnRef.current.firstElementChild as HTMLElement | null;
          if (arrow) arrow.style.transform = `rotate(${(180 * R.current.x).toFixed(2)}deg)`;
          colBtnRef.current.style.right = `${(clamp(R.current.x, 0, 1) * 4).toFixed(2)}px`;
        }
        if (logoRef.current) {
          logoRef.current.style.opacity = clamp(1 - R.current.x * 2, 0, 1).toFixed(3);
        }
        labelRefs.current.forEach((el, idx) => {
          const s = labelSprings.current[idx];
          if (!el || !s) return;
          const o = clamp(s.x, 0, 1);
          el.style.opacity = o.toFixed(3);
          el.style.transform = `translateX(${((1 - o) * -10).toFixed(2)}px)`;
        });
        if (hlRef.current) {
          hlRef.current.style.transform = `translateY(${Y.current.x.toFixed(2)}px)`;
        }
      },
    });
  }, []);

  const toggleCollapse = () => {
    const nextCollapsed = !collapsedRef.current;
    collapsedRef.current = nextCollapsed;
    setCollapsed(nextCollapsed);
    W.current.t = nextCollapsed ? 68 : 228;
    R.current.t = nextCollapsed ? 1 : 0;

    if (isReducedMotion()) {
      W.current.x = W.current.t;
      R.current.x = R.current.t;
      labelSprings.current.forEach((s) => {
        s.x = s.t = nextCollapsed ? 0 : 1;
      });
      return;
    }

    if (nextCollapsed) {
      labelSprings.current.forEach((s) => {
        s.t = 0;
      });
    } else {
      labelSprings.current.forEach((s, i) => {
        after(0.06 + i * 0.04, () => {
          if (!collapsedRef.current) s.t = 1;
        });
      });
    }
  };

  let lbSlot = 0;

  return (
    <aside
      ref={asideRef}
      style={{ width: 228 }}
      className="bg-[#0B0D12] border-r border-[#1F2532] flex flex-col justify-between h-screen shrink-0 overflow-hidden select-none will-change-[width]"
    >
      <div>
        <div className="relative h-14 px-4 border-b border-[#1F2532] flex items-center bg-[#0B0D12]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              ref={logoRef}
              className="w-7 h-7 rounded-lg bg-[#151923] border border-[#273042] flex items-center justify-center text-[#3B82F6] shrink-0"
            >
              <LayoutGrid size={15} strokeWidth={2.5} />
            </div>
            <div
              ref={(el) => {
                labelRefs.current[0] = el;
              }}
              className={`flex flex-col whitespace-nowrap will-change-[transform,opacity] ${
                collapsed ? 'pointer-events-none' : ''
              }`}
            >
              <span className="text-xs font-bold tracking-wider text-[#F4F6FA] uppercase">
                NumDeck
              </span>
              <span className="text-[10px] text-[#64748B] font-medium leading-none">
                Stream Deck Controller
              </span>
            </div>
          </div>

          <button
            ref={colBtnRef}
            type="button"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={(e) => {
              toggleCollapse();
              e.currentTarget.blur();
            }}
            className="absolute right-3 top-3 w-8 h-8 rounded-lg bg-[#151923] hover:bg-[#1E2534] border border-[#252C39] text-[#929CAC] hover:text-[#F4F6FA] grid place-items-center cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 will-change-transform" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.5 6.5 9 12l5.5 5.5" />
            </svg>
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="relative p-2.5 space-y-1" aria-label="Main navigation">
          <span
            ref={hlRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 right-2.5 top-0 h-[38px] rounded-lg bg-[#182030] border border-[#2B3A54] will-change-transform"
          />
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            const labelIndex = ++lbSlot;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                title={collapsed ? item.label : undefined}
                onClick={(e) => {
                  onSelectTab(item.id);
                  e.currentTarget.blur();
                }}
                className={`relative z-10 w-full h-[38px] flex items-center gap-3 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-[#3B82F6]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Icon
                  size={16}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={`shrink-0 ${isActive ? 'text-[#3B82F6]' : 'text-[#64748B]'}`}
                />
                <span
                  ref={(el) => {
                    labelRefs.current[labelIndex] = el;
                  }}
                  className="inline-block whitespace-nowrap will-change-[transform,opacity]"
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Single Authoritative Deck Mode Toggle */}
      <div className="p-2.5 border-t border-[#1F2532] bg-[#0E1117] space-y-2">
        <button
          type="button"
          aria-label={isDeckMode ? 'Disable Deck Mode' : 'Enable Deck Mode'}
          title={
            collapsed
              ? `${isDeckMode ? 'Disable Deck Mode' : 'Enable Deck Mode'} (${activeProfileName})`
              : undefined
          }
          onClick={(e) => {
            onToggleDeckMode();
            e.currentTarget.blur();
          }}
          className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap transition-colors ${
            isDeckMode
              ? 'bg-[#1D4ED8] hover:bg-[#2563EB] text-white border-[#3B82F6] shadow-md shadow-blue-500/20'
              : 'bg-[#151923] hover:bg-[#1E2433] text-[#E2E8F0] border-[#252D3D]'
          }`}
        >
          <Power size={14} strokeWidth={2.5} className="shrink-0" />
          {!collapsed && <span>{isDeckMode ? 'Deck Mode ON' : 'Enable Deck Mode'}</span>}
        </button>

        {!collapsed && (
          <div className="text-center pb-0.5 whitespace-nowrap">
            <span className="text-[11px] text-[#475569] font-medium">Made by Naveen</span>
          </div>
        )}
      </div>
    </aside>
  );
};
