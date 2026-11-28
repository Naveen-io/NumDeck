import React, { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import { HudMode, HudSettings, LinkSettings, LinkStatus } from '../types';
import { ToggleSwitch } from './motion/ToggleSwitch';
import { NumberStepper } from './motion/NumberStepper';
import { SegmentedControl } from './motion/SegmentedControl';
import { SpringSlider } from './motion/SpringSlider';
import { WeightWave } from './motion/WeightWave';
import { LoadingSuccessButton } from './motion/LoadingSuccessButton';
import { NumberTicker } from './magicui/number-ticker';
import {
  Monitor,
  Smartphone,
  Eye,
  Pin,
  EyeOff,
  Copy,
  Check,
  RefreshCw,
  Wifi,
  Shield,
  MousePointerClick,
  Volume2,
  RectangleHorizontal,
  RectangleVertical,
  RotateCw,
  Play,
} from 'lucide-react';

interface HudAndLinkViewProps {
  hudSettings: HudSettings;
  linkSettings: LinkSettings;
  onUpdateHudSettings: (hud: HudSettings) => Promise<void>;
  onUpdateLinkSettings: (link: LinkSettings) => Promise<LinkStatus>;
}

const DOCK_SPOTS: Array<{ id: string; label: string; posClass: string }> = [
  { id: 'top_left', label: 'Top Left', posClass: 'top-2.5 left-2.5' },
  { id: 'top_center', label: 'Top Center', posClass: 'top-2.5 left-1/2 -translate-x-1/2' },
  { id: 'top_right', label: 'Top Right', posClass: 'top-2.5 right-2.5' },
  { id: 'bottom_left', label: 'Bottom Left', posClass: 'bottom-2.5 left-2.5' },
  { id: 'bottom_center', label: 'Bottom Center', posClass: 'bottom-2.5 left-1/2 -translate-x-1/2' },
  { id: 'bottom_right', label: 'Bottom Right', posClass: 'bottom-2.5 right-2.5' },
];

export const HudAndLinkView: React.FC<HudAndLinkViewProps> = ({
  hudSettings,
  linkSettings,
  onUpdateHudSettings,
  onUpdateLinkSettings,
}) => {
  const [linkStatus, setLinkStatus] = useState<LinkStatus | null>(null);
  const [selectedIp, setSelectedIp] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2400);
  };

  useEffect(() => {
    const fetchStatus = () => {
      invoke<LinkStatus>('get_link_status')
        .then((st) => {
          setLinkStatus(st);
          setLinkError(null);
        })
        .catch(() => {});
    };
    fetchStatus();

    const interval = window.setInterval(fetchStatus, 4000);

    let unlisten: (() => void) | undefined;
    listen<LinkStatus>('link-status-changed', (e) => {
      setLinkStatus(e.payload);
    }).then((u) => {
      unlisten = u;
    });

    return () => {
      window.clearInterval(interval);
      if (unlisten) unlisten();
    };
  }, []);

  const availableIps = linkStatus?.available_ips?.length
    ? linkStatus.available_ips
    : linkStatus?.ip
    ? [linkStatus.ip]
    : [];

  const activeIp =
    selectedIp && availableIps.includes(selectedIp)
      ? selectedIp
      : linkStatus?.ip || '127.0.0.1';

  const activeUrl = linkStatus?.running
    ? `http://${activeIp}:${linkStatus.port}${
        linkStatus.require_pin && linkStatus.pin ? `/?pin=${linkStatus.pin}` : ''
      }`
    : '';

  useEffect(() => {
    if (activeUrl && linkStatus?.running) {
      QRCode.toDataURL(activeUrl, {
        width: 180,
        margin: 2,
        color: {
          dark: '#08090C',
          light: '#FFFFFF',
        },
      })
        .then(setQrDataUrl)
        .catch(console.error);
    } else {
      setQrDataUrl('');
    }
  }, [activeUrl, linkStatus?.running]);

  const updateHud = async <K extends keyof HudSettings>(key: K, val: HudSettings[K]) => {
    const next = { ...hudSettings, [key]: val };
    try {
      await onUpdateHudSettings(next);
      showToast('Smart HUD updated');
    } catch (e) {
      console.warn(e);
    }
  };

  const updateLink = async <K extends keyof LinkSettings>(key: K, val: LinkSettings[K]) => {
    const next = { ...linkSettings, [key]: val };
    try {
      const status = await onUpdateLinkSettings(next);
      setLinkStatus(status);
      setLinkError(null);
      showToast('Phone Link updated');
    } catch (e) {
      setLinkError(
        'Phone Link server requires the installed NumDeck desktop app running on Windows.'
      );
      console.warn(e);
    }
  };

  const hudOrientation = hudSettings.orientation || 'portrait';
  const activeDock = DOCK_SPOTS.find((d) => d.id === hudSettings.dock_position) || DOCK_SPOTS[5];
  const isLandscape = hudOrientation === 'landscape';

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#08090C] text-[#F4F6FA] select-none">
      {/* Studio Header */}
      <header className="h-12 px-6 border-b border-[#1F2532] bg-[#0B0D12] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <WeightWave text="Smart HUD & Phone Link" className="text-sm text-[#F4F6FA]" />
          <span className="text-[11px] text-[#64748B] hidden md:inline">
            Floating screen overlay &amp; smartphone second display
          </span>
        </div>

        {notice && (
          <span className="flex items-center gap-1.5 text-xs text-[#10B981] font-medium bg-[#10B981]/10 px-2.5 py-1 rounded-md border border-[#10B981]/30">
            <Check size={12} />
            <span>{notice}</span>
          </span>
        )}
      </header>

      <div className="p-5 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* ── LEFT STUDIO PANEL: SMART HUD OVERLAY ──────────────────── */}
        <section className="p-5 rounded-2xl bg-[#111520] border border-[#202736] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#3B82F6]">
                <Monitor size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">Desktop Smart HUD</h2>
                <p className="text-[11px] text-[#64748B]">
                  Floating on-screen keypad preview
                </p>
              </div>
            </div>

            <LoadingSuccessButton
              idleLabel="Preview HUD"
              successLabel="Shown"
              idleWidth={124}
              successWidth={102}
              icon={<Play size={12} />}
              onAction={async () => {
                await invoke('preview_hud').catch(() => {});
              }}
            />
          </div>

          {/* Interactive Screen Dock Visualizer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold uppercase tracking-wider text-[#64748B]">
                Screen Position
              </span>
              <span className="font-mono text-[#3B82F6] font-semibold">
                {hudSettings.dock_position === 'custom'
                  ? `Custom (${hudSettings.custom_x}, ${hudSettings.custom_y})`
                  : activeDock.label}
              </span>
            </div>

            <div className="relative h-36 rounded-xl bg-[#080A0E] border border-[#1E2535] overflow-hidden">
              {/* Subtle monitor dot-grid */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, #475569 1px, transparent 0)',
                  backgroundSize: '16px 16px',
                }}
              />

              {/* Animated Floating Mini HUD Widget */}
              {hudSettings.mode !== 'Off' && (
                <motion.div
                  layout
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  style={{
                    opacity: hudSettings.opacity,
                    transform: `scale(${Math.max(0.78, Math.min(1.18, hudSettings.scale))})`,
                  }}
                  className={`pointer-events-none absolute ${activeDock.posClass} rounded-lg bg-[#182338]/95 border border-[#3B82F6]/70 p-1.5 shadow-lg`}
                >
                  <div
                    className={`grid gap-0.5 ${
                      isLandscape ? 'grid-cols-6 w-16 h-6' : 'grid-cols-4 w-10 h-11'
                    }`}
                  >
                    {Array.from({ length: isLandscape ? 12 : 12 }).map((_, i) => (
                      <span key={i} className="rounded-[2px] bg-[#397BFF]/45" />
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Clickable Corner / Edge Snap Targets */}
              {DOCK_SPOTS.map((spot) => {
                const isActive = hudSettings.dock_position === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => updateHud('dock_position', spot.id)}
                    title={`Dock HUD to ${spot.label}`}
                    className={`absolute ${spot.posClass} w-8 h-6 rounded-md border text-[9px] font-bold transition-all cursor-pointer flex items-center justify-center ${
                      isActive
                        ? 'border-transparent bg-transparent text-transparent'
                        : 'border-[#252D3D] bg-[#131722]/75 text-[#64748B] hover:border-[#3B82F6] hover:text-[#F1F5F9]'
                    }`}
                  >
                    •
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated Mode & Layout Segmented Controls */}
          <div className="space-y-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
                Visibility Mode
              </label>
              <SegmentedControl<HudMode>
                ariaLabel="HUD Display Mode"
                value={hudSettings.mode}
                onChange={(m) => updateHud('mode', m)}
                options={[
                  { value: 'Peek', label: 'Peek (Auto-fade)', icon: <Eye size={13} /> },
                  { value: 'Pinned', label: 'Pinned', icon: <Pin size={13} /> },
                  { value: 'Off', label: 'Off', icon: <EyeOff size={13} /> },
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
                HUD Shape
              </label>
              <SegmentedControl<'portrait' | 'landscape'>
                ariaLabel="HUD Layout Orientation"
                value={hudOrientation}
                onChange={(ori) => updateHud('orientation', ori)}
                options={[
                  { value: 'portrait', label: 'Portrait (4×5 Pad)', icon: <RectangleVertical size={13} /> },
                  { value: 'landscape', label: 'Landscape (6×3 Bar)', icon: <RectangleHorizontal size={13} /> },
                ]}
              />
            </div>
          </div>

          {/* Opacity & Scale Spring Sliders */}
          <div className="grid grid-cols-2 gap-3">
            <SpringSlider
              compact
              label="Opacity"
              value={Math.round(hudSettings.opacity * 100)}
              min={40}
              max={100}
              onChange={(val) => updateHud('opacity', val / 100)}
            />
            <SpringSlider
              compact
              label="Size Scale"
              value={Math.round(hudSettings.scale * 100)}
              min={75}
              max={135}
              step={5}
              onChange={(val) => updateHud('scale', val / 100)}
            />
          </div>

          {/* Interactive Feature Switches */}
          <div className="space-y-2">
            {hudSettings.mode === 'Peek' && (
              <div className="p-3 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-[#F1F5F9] block">Auto-Hide Timer</span>
                  <span className="text-[11px] text-[#64748B] block">
                    Seconds HUD stays visible after key press
                  </span>
                </div>
                <NumberStepper
                  value={Math.max(1, Math.round(hudSettings.peek_duration_ms / 1000))}
                  min={1}
                  max={15}
                  stepAmount={1}
                  suffix="s"
                  ariaLabel="Peek auto-fade seconds"
                  onChange={(sec) => updateHud('peek_duration_ms', sec * 1000)}
                />
              </div>
            )}

            <div className="p-3 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Volume2 size={14} className="text-[#60A5FA]" />
                <div>
                  <span className="text-xs font-bold text-[#F1F5F9] block">Volume Bar Popup</span>
                  <span className="text-[11px] text-[#64748B] block">
                    Show visual bar when adjusting app volume
                  </span>
                </div>
              </div>
              <ToggleSwitch
                checked={hudSettings.show_volume_osd}
                onChange={(on) => updateHud('show_volume_osd', on)}
                ariaLabel="Toggle Volume Bar Popup"
                accentColor="#397BFF"
              />
            </div>

            <div className="p-3 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MousePointerClick size={14} className="text-[#94A3B8]" />
                <div>
                  <span className="text-xs font-bold text-[#F1F5F9] block">Lock &amp; Click-Through</span>
                  <span className="text-[11px] text-[#64748B] block">
                    Turn off to drag Pinned HUD; turn on for games
                  </span>
                </div>
              </div>
              <ToggleSwitch
                checked={hudSettings.click_through}
                onChange={(on) => updateHud('click_through', on)}
                ariaLabel="Toggle Lock and Click-Through"
                accentColor="#397BFF"
              />
            </div>
          </div>
        </section>

        {/* ── RIGHT STUDIO PANEL: NUMDECK LINK (PHONE / TABLET) ─────── */}
        <section className="p-5 rounded-2xl bg-[#111520] border border-[#202736] space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                <Smartphone size={16} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#F8FAFC]">Phone Link Display</h2>
                  {linkStatus?.running && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/35 inline-flex items-center gap-1">
                      <NumberTicker value={linkStatus.connected_clients} className="text-[#34D399]" />
                      <span>Online</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Use any phone on Wi-Fi as live labels next to your numpad
                </p>
              </div>
            </div>

            <ToggleSwitch
              checked={linkSettings.enabled}
              onChange={(on) => updateLink('enabled', on)}
              ariaLabel="Enable NumDeck Link Server"
              accentColor="#65C991"
            />
          </div>

          {(linkStatus?.error || linkError) && (
            <div className="p-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs text-[#F87171]">
              {linkStatus?.error || linkError}
            </div>
          )}

          {/* Pairing Panel OR Interactive Phone Preview */}
          {linkStatus?.running ? (
            <div className="p-4 rounded-xl bg-[#0C0F17] border border-[#1E2535] space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="p-2 bg-white rounded-xl shrink-0 shadow-md">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="NumDeck Link QR Code" className="w-32 h-32" />
                  ) : (
                    <div className="w-32 h-32 flex items-center justify-center text-xs text-black">
                      Generating QR...
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2.5 min-w-0 w-full">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                      Wi-Fi Link
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#131722] border border-[#252D3D] text-xs font-mono text-[#3B82F6] truncate">
                        {activeUrl}
                      </code>
                      <LoadingSuccessButton
                        idleLabel="Copy"
                        successLabel="Copied"
                        idleWidth={72}
                        successWidth={78}
                        icon={<Copy size={12} />}
                        onAction={async () => {
                          await navigator.clipboard.writeText(activeUrl);
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                        4-Digit PIN
                      </span>
                      <span className="text-base font-mono font-extrabold text-[#F8FAFC] tracking-widest">
                        {linkStatus.require_pin ? linkStatus.pin : 'No PIN'}
                      </span>
                    </div>
                    {linkStatus.require_pin && (
                      <LoadingSuccessButton
                        idleLabel="New PIN"
                        successLabel="Updated"
                        idleWidth={94}
                        successWidth={96}
                        icon={<RefreshCw size={12} />}
                        onAction={async () => {
                          const status = await invoke<LinkStatus>('regenerate_link_pin');
                          setLinkStatus(status);
                          showToast('New PIN generated');
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>

              {availableIps.length > 1 && (
                <div className="pt-2 border-t border-[#1E2535] flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-[#64748B] font-semibold mr-1">
                    Switch IP:
                  </span>
                  {availableIps.map((ipOpt) => (
                    <button
                      key={ipOpt}
                      type="button"
                      onClick={() => setSelectedIp(ipOpt)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                        ipOpt === activeIp
                          ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#60A5FA]'
                          : 'bg-[#131722] border-[#252C39] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {ipOpt}
                    </button>
                  ))}
                </div>
              )}

              <p className="text-[10px] text-[#64748B] leading-relaxed">
                Keep both PC and phone on the same Wi-Fi (or turn on PC Mobile Hotspot if your phone hotspot blocks local devices) and allow NumDeck through Windows Firewall if prompted.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0C0F17] border border-dashed border-[#242D3F] flex items-center gap-4">
              {/* Miniature Phone Preview reflecting chosen Orientation */}
              <motion.div
                layout
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className={`shrink-0 rounded-xl bg-[#131722] border-2 border-[#2B3A54] p-1.5 flex items-center justify-center ${
                  linkSettings.orientation === 'portrait' ? 'w-14 h-22' : 'w-24 h-14'
                }`}
              >
                <div
                  className={`grid gap-0.5 w-full h-full ${
                    linkSettings.orientation === 'portrait' ? 'grid-cols-4' : 'grid-cols-6'
                  }`}
                >
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <span key={idx} className="rounded-[2px] bg-[#3B82F6]/30 border border-[#3B82F6]/40" />
                  ))}
                </div>
              </motion.div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <Wifi size={14} className="text-[#64748B]" />
                  <p className="text-xs font-bold text-[#CBD5E1]">Phone Link is Off</p>
                </div>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  Turn on the switch above to show a scannable QR code and open your deck labels on any phone browser.
                </p>
              </div>
            </div>
          )}

          {/* Mobile Screen Orientation Segmented Control */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
              <RotateCw size={11} className="text-[#8B5CF6]" />
              <span>Phone Screen Orientation</span>
            </label>
            <SegmentedControl<'auto' | 'landscape' | 'portrait'>
              ariaLabel="Phone Link Screen Orientation"
              value={linkSettings.orientation || 'auto'}
              onChange={(ori) => updateLink('orientation', ori)}
              options={[
                { value: 'auto', label: 'Auto-Rotate' },
                { value: 'landscape', label: 'Landscape (6×3)' },
                { value: 'portrait', label: 'Portrait (4×5)' },
              ]}
            />
          </div>

          {/* Security & Touch Toggles */}
          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Shield size={14} className="text-[#10B981]" />
                <div>
                  <span className="text-xs font-bold text-[#F1F5F9] block">Protect with 4-Digit PIN</span>
                  <span className="text-[11px] text-[#64748B] block">
                    Ask for a PIN before letting phones view or tap keys
                  </span>
                </div>
              </div>
              <ToggleSwitch
                checked={linkSettings.require_pin}
                onChange={(on) => updateLink('require_pin', on)}
                ariaLabel="Require 4-Digit PIN"
                accentColor="#65C991"
              />
            </div>

            <div className="p-3 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MousePointerClick size={14} className="text-[#3B82F6]" />
                <div>
                  <span className="text-xs font-bold text-[#F1F5F9] block">Tap Phone Keys to Run</span>
                  <span className="text-[11px] text-[#64748B] block">
                    Allow touching buttons directly on your phone screen
                  </span>
                </div>
              </div>
              <ToggleSwitch
                checked={linkSettings.allow_touch_trigger}
                onChange={(on) => updateLink('allow_touch_trigger', on)}
                ariaLabel="Allow Phone Touch Triggers"
                accentColor="#397BFF"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
