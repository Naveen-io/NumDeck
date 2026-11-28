import React, { useMemo } from 'react';
import {
  LayoutGrid,
  ArrowRight,
  CheckCircle2,
  Sliders,
  MonitorSmartphone,
  Keyboard,
  Layers,
} from 'lucide-react';
import { HudMode, KeyboardDeviceInfo, Profile } from '../types';
import { BentoCard, BentoGrid } from './magicui/bento-grid';
import { NumberTicker } from './magicui/number-ticker';
import { TextAnimate } from './magicui/text-animate';
import { WordRoll } from './motion/WordRoll';
import { SwipeDeck, type SwipeDeckItem } from './motion/SwipeDeck';
import { ExpandCardList, type ExpandCardItem } from './motion/ExpandCardList';

interface HomeViewProps {
  isDeckMode: boolean;
  numLockOn: boolean;
  activeProfile: Profile;
  profiles: Profile[];
  onSelectProfile: (id: string) => void;
  onNavigateToDeck: () => void;
  onNavigateToSettings: () => void;
  onNavigateToMixer?: () => void;
  onNavigateToHud?: () => void;
  onOpenCalibration: () => void;
  connectedKeyboards?: KeyboardDeviceInfo[];
  hudMode?: HudMode;
  linkRunning?: boolean;
}

export const HomeView: React.FC<HomeViewProps> = ({
  isDeckMode,
  numLockOn,
  activeProfile,
  profiles,
  onSelectProfile,
  onNavigateToDeck,
  onNavigateToSettings,
  onNavigateToMixer,
  onNavigateToHud,
  onOpenCalibration,
  connectedKeyboards = [],
  hudMode = 'Peek',
  linkRunning = false,
}) => {
  const configuredKeyCount = Object.values(activeProfile.keys || {}).filter((k) => !!k.action).length;
  const layerBCount = Object.values(activeProfile.layer_b_keys || {}).filter((k) => !!k.action).length;
  const totalBindings = profiles.reduce(
    (sum, p) =>
      sum +
      Object.values(p.keys || {}).filter((k) => !!k.action).length +
      Object.values(p.layer_b_keys || {}).filter((k) => !!k.action).length,
    0
  );

  const swipeItems = useMemo<SwipeDeckItem[]>(
    () =>
      profiles.map((p, idx) => ({
        id: p.id,
        title: p.name,
        subtitle: p.app_association
          ? `Auto-switches when ${p.app_association} focuses`
          : `Workspace layout preset for ${p.name.toLowerCase()} controls`,
        badge: `${Object.values(p.keys || {}).filter((k) => !!k.action).length}/17 Keys`,
        tags: [
          p.app_association || 'Manual',
          Object.keys(p.layer_b_keys || {}).length > 0 ? 'Layer B Ready' : 'Single Layer',
        ],
        avIndex: idx + 1,
        active: p.id === activeProfile.id,
      })),
    [profiles, activeProfile.id]
  );

  const expandItems = useMemo<ExpandCardItem[]>(
    () => [
      {
        id: 'exp-layers',
        title: 'Dual-Layer Key Mapping',
        subtitle: `${configuredKeyCount} Layer A • ${layerBCount} Layer B bound`,
        badge: '34 Actions',
        description:
          'Every profile stores Layer A and Layer B key banks. Bind Toggle Layer so work apps, gaming macros, and audio keys never collide.',
        chips: ['Layer A / B', 'Brand Icons', 'Auto-Switch'],
        ctaLabel: 'Open My Deck',
        avIndex: 1,
        icon: <Layers size={16} />,
        onAction: onNavigateToDeck,
      },
      {
        id: 'exp-audio',
        title: 'Virtual GoXLR Audio Mixer',
        subtitle: 'Control Spotify, Discord & active games',
        badge: 'Per-App Volume',
        description:
          'Use physical numpad keys as instant volume sliders for Spotify, Discord, Chrome, active game audio, Master output, or Mic Mute.',
        chips: ['Spotify', 'Discord', 'Active App'],
        ctaLabel: 'Open Mixer',
        avIndex: 3,
        icon: <Sliders size={16} />,
        onAction: () => (onNavigateToMixer ? onNavigateToMixer() : onNavigateToDeck()),
      },
      {
        id: 'exp-hud',
        title: 'Smart HUD & Phone Link',
        subtitle: `HUD: ${hudMode} • Phone Link: ${linkRunning ? 'Live' : 'Off'}`,
        badge: 'HUD + Wi-Fi',
        description:
          'Float a clean Portrait or Landscape 6×3 key overlay on screen, or prop your phone beside your numpad via QR code.',
        chips: ['Peek Mode', 'Landscape 6×3', '4-Digit PIN'],
        ctaLabel: 'Configure HUD',
        avIndex: 5,
        icon: <MonitorSmartphone size={16} />,
        onAction: () => (onNavigateToHud ? onNavigateToHud() : onNavigateToSettings()),
      },
    ],
    [
      configuredKeyCount,
      layerBCount,
      hudMode,
      linkRunning,
      onNavigateToDeck,
      onNavigateToMixer,
      onNavigateToHud,
      onNavigateToSettings,
    ]
  );

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#08090C] text-[#F4F6FA] select-none">
      {/* Compact Header */}
      <header className="h-12 px-6 border-b border-[#1F2532] bg-[#0B0D12] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-bold text-[#F4F6FA]">Overview</h1>
          <span className="text-[11px] text-[#64748B] hidden sm:inline">
            Keypad status, presets &amp; quick launch
          </span>
        </div>
        <span className="text-[11px] text-[#64748B] font-medium">
          NumLock:{' '}
          <strong className={numLockOn ? 'text-[#10B981]' : 'text-[#F59E0B]'}>
            {numLockOn ? 'ON' : 'OFF'}
          </strong>
        </span>
      </header>

      {/* Single-Viewport Dashboard Container (Fits without vertical scrolling) */}
      <div className="flex-1 min-h-0 p-4 max-w-6xl mx-auto w-full flex flex-col gap-3 overflow-hidden">
        {/* Compact Hero Status Strip */}
        <div className="py-3.5 px-5 rounded-2xl bg-[#111520] border border-[#202736] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className={`w-2 h-2 rounded-full ${isDeckMode ? 'bg-[#3B82F6]' : 'bg-[#64748B]'}`} />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B82F6]">
                {isDeckMode ? 'Stream Deck Mode Active' : 'Normal Keyboard Mode Active'}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <TextAnimate
                as="h2"
                animation="fadeIn"
                by="word"
                startOnView={false}
                duration={0.24}
                className="text-base font-bold text-[#F8FAFC]"
              >
                {isDeckMode
                  ? 'Your numpad is running as a Stream Deck'
                  : 'Your numpad works as a normal keypad'}
              </TextAnimate>

              <div className="text-xs hidden lg:block">
                <WordRoll
                  lead="Ready for"
                  words={['Stream Decking', 'Audio Mixing', 'Quick Macros', 'Live HUDs']}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateToDeck}
            className="py-2 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
          >
            <LayoutGrid size={14} />
            <span>Open My Deck</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Single-Row 4-Column Magic UI Bento Cards */}
        <BentoGrid className="md:grid-cols-4 auto-rows-[112px] gap-3 shrink-0">
          <BentoCard
            name={`Active: ${activeProfile.name}`}
            Icon={LayoutGrid}
            description={`${configuredKeyCount}/17 active keys • ${totalBindings} total`}
            cta="Edit My Deck"
            onAction={onNavigateToDeck}
            badge={
              <span className="px-2 py-0.5 rounded-md bg-[#182030] border border-[#28364E] text-[10px] font-bold text-[#3B82F6]">
                <NumberTicker value={configuredKeyCount} /> / 17
              </span>
            }
          />

          <BentoCard
            name="Keypad Hardware"
            Icon={Keyboard}
            description={
              connectedKeyboards.length > 0
                ? `${connectedKeyboards.length} keyboard device(s) detected`
                : 'Plug & play USB or laptop numpad'
            }
            cta="Setup Keys"
            onAction={onOpenCalibration}
            badge={
              <span className="flex items-center gap-1 text-[10px] text-[#65C991] font-semibold">
                <CheckCircle2 size={11} />
                <NumberTicker value={Math.max(connectedKeyboards.length, 1)} className="text-[#65C991]" />
              </span>
            }
          />

          <BentoCard
            name="Virtual GoXLR Audio"
            Icon={Sliders}
            description="Volume sliders for Spotify, Discord & games"
            cta="Open Mixer"
            onAction={() => (onNavigateToMixer ? onNavigateToMixer() : onNavigateToDeck())}
          />

          <BentoCard
            name="Smart HUD & Link"
            Icon={MonitorSmartphone}
            description={`HUD: ${hudMode} • Phone: ${linkRunning ? 'Live' : 'Standby'}`}
            cta="Configure"
            onAction={() => (onNavigateToHud ? onNavigateToHud() : onNavigateToSettings())}
          />
        </BentoGrid>

        {/* Bottom Structured Row: Fits remaining height cleanly with zero scrolling */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-5 p-4 rounded-2xl bg-[#0D1017] border border-[#1E2534] flex flex-col justify-between min-h-0">
            <div className="w-full flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#F4F6FA]">
                  Profile Explorer
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Drag cards or click to switch profile
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#397BFF] font-mono">
                <NumberTicker value={profiles.length} className="text-[#397BFF]" /> Profiles
              </span>
            </div>

            <div className="flex-1 min-h-0 flex items-center justify-center pt-1">
              <SwipeDeck items={swipeItems} onApply={(item) => onSelectProfile(item.id)} />
            </div>
          </div>

          <div className="lg:col-span-7 p-4 rounded-2xl bg-[#0D1017] border border-[#1E2534] flex flex-col min-h-0 space-y-3">
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#F4F6FA]">
                  Core Capabilities
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Click any card to expand details and launch
                </p>
              </div>
              <span className="text-[11px] text-[#626D7E]">Esc to collapse</span>
            </div>

            <div className="flex-1 min-h-0 flex items-center">
              <ExpandCardList items={expandItems} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
