import React, { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import QRCode from 'qrcode';
import { HudMode, HudSettings, LinkSettings, LinkStatus } from '../types';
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
} from 'lucide-react';

interface HudAndLinkViewProps {
  hudSettings: HudSettings;
  linkSettings: LinkSettings;
  onUpdateHudSettings: (hud: HudSettings) => Promise<void>;
  onUpdateLinkSettings: (link: LinkSettings) => Promise<LinkStatus>;
}

export const HudAndLinkView: React.FC<HudAndLinkViewProps> = ({
  hudSettings,
  linkSettings,
  onUpdateHudSettings,
  onUpdateLinkSettings,
}) => {
  const [linkStatus, setLinkStatus] = useState<LinkStatus | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2500);
  };

  useEffect(() => {
    invoke<LinkStatus>('get_link_status')
      .then(setLinkStatus)
      .catch(console.warn);

    let unlisten: (() => void) | undefined;
    listen<LinkStatus>('link-status-changed', (e) => {
      setLinkStatus(e.payload);
    }).then((u) => {
      unlisten = u;
    });

    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  useEffect(() => {
    if (linkStatus?.url && linkStatus.running) {
      QRCode.toDataURL(linkStatus.url, {
        width: 200,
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
  }, [linkStatus?.url, linkStatus?.running]);

  const updateHud = async <K extends keyof HudSettings>(key: K, val: HudSettings[K]) => {
    const next = { ...hudSettings, [key]: val };
    await onUpdateHudSettings(next);
    showToast('Smart HUD updated');
  };

  const updateLink = async <K extends keyof LinkSettings>(key: K, val: LinkSettings[K]) => {
    const next = { ...linkSettings, [key]: val };
    const status = await onUpdateLinkSettings(next);
    setLinkStatus(status);
    showToast('NumDeck Link updated');
  };

  const handleRegeneratePin = async () => {
    try {
      const status = await invoke<LinkStatus>('regenerate_link_pin');
      setLinkStatus(status);
      showToast('New PIN generated');
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopyUrl = () => {
    if (!linkStatus?.url) return;
    navigator.clipboard.writeText(linkStatus.url);
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#08090C] text-[#F4F6FA] select-none">
      <header className="h-14 px-8 border-b border-[#1F2532] bg-[#0B0D12] flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-sm font-bold text-[#F4F6FA]">Smart HUD & Phone Link</h1>
          <span className="text-[11px] text-[#64748B]">
            Configure floating desktop overlay & companion smartphone screen
          </span>
        </div>

        {notice && (
          <span className="flex items-center gap-1.5 text-xs text-[#10B981] font-medium bg-[#10B981]/10 px-2.5 py-1 rounded-md border border-[#10B981]/30">
            <Check size={12} />
            <span>{notice}</span>
          </span>
        )}
      </header>

      <div className="p-8 max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ---------------------------------------------------------------- */}
        {/* LEFT CARD: NUMDECK SMART HUD (FLOATING OVERLAY) */}
        {/* ---------------------------------------------------------------- */}
        <section className="p-6 rounded-2xl bg-[#111520] border border-[#202736] space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Monitor size={17} className="text-[#3B82F6]" />
                  <h2 className="text-sm font-bold text-[#F8FAFC]">NumDeck Smart HUD Overlay</h2>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Always-on-top semi-transparent overlay mirroring your 17-key physical layout so you never forget macro positions.
                </p>
              </div>
              <button
                onClick={() => invoke('preview_hud')}
                className="py-1.5 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Preview HUD
              </button>
            </div>

            {/* Overlay Mode Selector */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
                Display Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'Peek', label: 'Peek Mode', desc: 'Auto-fade', icon: Eye },
                    { id: 'Pinned', label: 'Pinned', desc: 'Always visible', icon: Pin },
                    { id: 'Off', label: 'Off', desc: 'Hidden', icon: EyeOff },
                  ] as Array<{ id: HudMode; label: string; desc: string; icon: React.ComponentType<{ size?: number }> }>
                ).map((item) => {
                  const Icon = item.icon;
                  const active = hudSettings.mode === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => updateHud('mode', item.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#182338] border-[#3B82F6] text-white'
                          : 'bg-[#0C0F17] border-[#1E2535] text-[#94A3B8] hover:border-[#2B3A54]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <Icon size={13} />
                        <span className="text-xs font-bold">{item.label}</span>
                      </div>
                      <span className="text-[10px] text-[#64748B] block">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Overlay Orientation Selector (Portrait vs Landscape) */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
                HUD Layout Orientation
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => updateHud('orientation', 'portrait')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                    (hudSettings.orientation || 'portrait') === 'portrait'
                      ? 'bg-[#182338] border-[#3B82F6] text-white'
                      : 'bg-[#0C0F17] border-[#1E2535] text-[#94A3B8] hover:border-[#2B3A54]'
                  }`}
                >
                  <RectangleVertical size={15} className="shrink-0 text-[#3B82F6]" />
                  <div>
                    <span className="text-xs font-bold block">Portrait (4×5)</span>
                    <span className="text-[10px] text-[#64748B] block">Classic numpad column</span>
                  </div>
                </button>
                <button
                  onClick={() => updateHud('orientation', 'landscape')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                    hudSettings.orientation === 'landscape'
                      ? 'bg-[#182338] border-[#3B82F6] text-white'
                      : 'bg-[#0C0F17] border-[#1E2535] text-[#94A3B8] hover:border-[#2B3A54]'
                  }`}
                >
                  <RectangleHorizontal size={15} className="shrink-0 text-[#3B82F6]" />
                  <div>
                    <span className="text-xs font-bold block">Landscape (6×3 Bar)</span>
                    <span className="text-[10px] text-[#64748B] block">Widescreen deck bar</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Dock Corner & Edge Selector */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
                Screen Dock Position
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'top_left', label: 'Top Left' },
                  { id: 'top_center', label: 'Top Center' },
                  { id: 'top_right', label: 'Top Right' },
                  { id: 'bottom_left', label: 'Bottom Left' },
                  { id: 'bottom_center', label: 'Bottom Center' },
                  { id: 'bottom_right', label: 'Bottom Right' },
                ].map((corner) => (
                  <button
                    key={corner.id}
                    onClick={() => updateHud('dock_position', corner.id)}
                    className={`py-2 px-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                      hudSettings.dock_position === corner.id
                        ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#60A5FA]'
                        : 'bg-[#0C0F17] border-[#1E2535] text-[#94A3B8] hover:border-[#2B3A54]'
                    }`}
                  >
                    {corner.label}
                  </button>
                ))}
              </div>
              {hudSettings.dock_position === 'custom' && (
                <span className="text-[11px] text-[#10B981] block">
                  Custom dragged coordinates saved ({hudSettings.custom_x}, {hudSettings.custom_y}).
                </span>
              )}
            </div>

            {/* Opacity & Scale Sliders */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-[#0C0F17] border border-[#1E2535] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#94A3B8] font-medium">Opacity</span>
                  <span className="font-mono font-bold text-[#3B82F6]">
                    {Math.round(hudSettings.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={100}
                  value={Math.round(hudSettings.opacity * 100)}
                  onChange={(e) => updateHud('opacity', Number(e.target.value) / 100)}
                  className="w-full accent-[#3B82F6] cursor-pointer h-1.5"
                />
              </div>

              <div className="p-3 rounded-xl bg-[#0C0F17] border border-[#1E2535] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#94A3B8] font-medium">Scale</span>
                  <span className="font-mono font-bold text-[#3B82F6]">
                    {Math.round(hudSettings.scale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={135}
                  step={5}
                  value={Math.round(hudSettings.scale * 100)}
                  onChange={(e) => updateHud('scale', Number(e.target.value) / 100)}
                  className="w-full accent-[#3B82F6] cursor-pointer h-1.5"
                />
              </div>
            </div>

            {/* Peek Timeout & Toggles */}
            <div className="space-y-2.5">
              {hudSettings.mode === 'Peek' && (
                <div className="p-3.5 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#F1F5F9] block">Peek Auto-Fade Duration</span>
                    <span className="text-[11px] text-[#64748B] block">
                      How long the HUD stays visible after pressing a key
                    </span>
                  </div>
                  <select
                    value={hudSettings.peek_duration_ms}
                    onChange={(e) => updateHud('peek_duration_ms', Number(e.target.value))}
                    className="bg-[#131722] border border-[#2B3A54] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#F1F5F9] cursor-pointer focus:outline-none"
                  >
                    <option value={1200}>1.2 sec</option>
                    <option value={2200}>2.2 sec</option>
                    <option value={3500}>3.5 sec</option>
                    <option value={5000}>5.0 sec</option>
                  </select>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Volume2 size={14} className="text-[#60A5FA]" />
                  <div>
                    <span className="text-xs font-bold text-[#F1F5F9] block">Volume Bar OSD Popup</span>
                    <span className="text-[11px] text-[#64748B] block">
                      Show sleek audio bar popup when mixer keys adjust volume
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={hudSettings.show_volume_osd}
                  onChange={(e) => updateHud('show_volume_osd', e.target.checked)}
                  className="w-4 h-4 accent-[#2563EB] cursor-pointer"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <MousePointerClick size={14} className="text-[#94A3B8]" />
                  <div>
                    <span className="text-xs font-bold text-[#F1F5F9] block">Lock & Click-Through (Pinned)</span>
                    <span className="text-[11px] text-[#64748B] block">
                      Uncheck to drag Pinned HUD anywhere; check so mouse clicks pass through
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={hudSettings.click_through}
                  onChange={(e) => updateHud('click_through', e.target.checked)}
                  className="w-4 h-4 accent-[#2563EB] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* RIGHT CARD: NUMDECK LINK (PHONE / TABLET WEB HUD) */}
        {/* ---------------------------------------------------------------- */}
        <section className="p-6 rounded-2xl bg-[#111520] border border-[#202736] space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Smartphone size={17} className="text-[#10B981]" />
                  <h2 className="text-sm font-bold text-[#F8FAFC]">NumDeck Link (Mobile Display)</h2>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      linkStatus?.running
                        ? 'bg-[#10B981]/15 text-[#34D399] border-[#10B981]/40'
                        : 'bg-[#1E2533] text-[#94A3B8] border-[#2A3447]'
                    }`}
                  >
                    {linkStatus?.running
                      ? `Live • ${linkStatus.connected_clients} Connected`
                      : 'Stopped'}
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Prop an old smartphone or tablet beside your numpad and scan the QR code to get live, high-resolution dynamic key labels.
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={linkSettings.enabled}
                  onChange={(e) => updateLink('enabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-[#1F2637] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10B981]"></div>
              </label>
            </div>

            {linkStatus?.error && (
              <div className="p-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs text-[#F87171]">
                {linkStatus.error}
              </div>
            )}

            {/* QR Code & Direct URL Panel */}
            {linkStatus?.running ? (
              <div className="p-4 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex flex-col sm:flex-row items-center gap-5">
                <div className="p-2 bg-white rounded-xl shrink-0 shadow-md">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="NumDeck Link QR Code" className="w-36 h-36" />
                  ) : (
                    <div className="w-36 h-36 flex items-center justify-center text-xs text-black">
                      Generating QR...
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-3 min-w-0 w-full">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                      Local Wi-Fi URL
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#131722] border border-[#252D3D] text-xs font-mono text-[#3B82F6] truncate">
                        {linkStatus.url}
                      </code>
                      <button
                        onClick={handleCopyUrl}
                        className="p-1.5 rounded-lg bg-[#182030] hover:bg-[#222C42] border border-[#2B3A54] text-[#CBD5E1] cursor-pointer"
                        title="Copy pairing URL"
                      >
                        {copiedUrl ? <Check size={14} className="text-[#10B981]" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                        Pairing PIN
                      </span>
                      <span className="text-base font-mono font-extrabold text-[#F8FAFC] tracking-widest">
                        {linkStatus.require_pin ? linkStatus.pin : 'Open (No PIN)'}
                      </span>
                    </div>
                    {linkStatus.require_pin && (
                      <button
                        onClick={handleRegeneratePin}
                        className="py-1.5 px-2.5 rounded-lg bg-[#182030] hover:bg-[#222C42] border border-[#2B3A54] text-xs font-semibold text-[#94A3B8] hover:text-[#F1F5F9] flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw size={12} />
                        <span>New PIN</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-[#0C0F17] border border-dashed border-[#242D3F] text-center space-y-2">
                <Wifi size={26} className="mx-auto text-[#475569]" />
                <p className="text-xs font-bold text-[#CBD5E1]">NumDeck Link Server is Offline</p>
                <p className="text-[11px] text-[#64748B] max-w-xs mx-auto">
                  Toggle NumDeck Link ON above to generate a QR code and pair any phone or tablet over Wi-Fi. Zero background ports stay open while off.
                </p>
              </div>
            )}

            {/* Security & Interaction Settings */}
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Shield size={14} className="text-[#10B981]" />
                  <div>
                    <span className="text-xs font-bold text-[#F1F5F9] block">Require 4-Digit PIN on LAN</span>
                    <span className="text-[11px] text-[#64748B] block">
                      Prevents other devices on shared Wi-Fi from viewing or triggering keys
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={linkSettings.require_pin}
                  onChange={(e) => updateLink('require_pin', e.target.checked)}
                  className="w-4 h-4 accent-[#10B981] cursor-pointer"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <RotateCw size={14} className="text-[#8B5CF6]" />
                  <div>
                    <span className="text-xs font-bold text-[#F1F5F9] block">Mobile HUD Orientation</span>
                    <span className="text-[11px] text-[#64748B] block">
                      Auto-switches to wide 6×3 Landscape grid on rotated phones (or force below)
                    </span>
                  </div>
                </div>
                <select
                  value={linkSettings.orientation || 'auto'}
                  onChange={(e) =>
                    updateLink('orientation', e.target.value as 'auto' | 'landscape' | 'portrait')
                  }
                  className="bg-[#131722] border border-[#2B3A54] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#F1F5F9] cursor-pointer focus:outline-none shrink-0"
                >
                  <option value="auto">Auto-Rotate</option>
                  <option value="landscape">Landscape (6×3)</option>
                  <option value="portrait">Portrait (4×5)</option>
                </select>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <MousePointerClick size={14} className="text-[#3B82F6]" />
                  <div>
                    <span className="text-xs font-bold text-[#F1F5F9] block">Allow Phone Touch Triggers</span>
                    <span className="text-[11px] text-[#64748B] block">
                      Let taps on phone tiles also trigger actions alongside physical numpad presses
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={linkSettings.allow_touch_trigger}
                  onChange={(e) => updateLink('allow_touch_trigger', e.target.checked)}
                  className="w-4 h-4 accent-[#3B82F6] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
