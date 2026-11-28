import React, { useEffect, useState, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow';
import {
  AppData,
  AudioOsdEvent,
  HudSettings,
  LANDSCAPE_NUMPAD_KEYS_LAYOUT,
  NUMPAD_KEYS_LAYOUT,
  Profile,
} from '../types';
import { IconRenderer } from './IconRenderer';
import { GripHorizontal, Layers } from 'lucide-react';

interface HudVisibilityPayload {
  visible: boolean;
  volume_only: boolean;
}

const DEFAULT_HUD: HudSettings = {
  mode: 'Peek',
  orientation: 'portrait',
  dock_position: 'bottom_right',
  opacity: 0.92,
  scale: 1.0,
  peek_duration_ms: 2200,
  click_through: false,
  show_volume_osd: true,
};

export const SmartHudWindow: React.FC = () => {
  const [appData, setAppData] = useState<AppData | null>(null);
  const [isDeckMode, setIsDeckMode] = useState(false);
  const [activeLayer, setActiveLayer] = useState(0);
  const [triggeredKeyId, setTriggeredKeyId] = useState<string | null>(null);
  const [hudSettings, setHudSettings] = useState<HudSettings>(DEFAULT_HUD);
  const [visible, setVisible] = useState(true);
  const [volumeOnly, setVolumeOnly] = useState(false);
  const [audioOsd, setAudioOsd] = useState<AudioOsdEvent | null>(null);
  const osdTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    // Ensure completely transparent WebView background with zero dark canvas rectangle
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.className = 'bg-transparent select-none overflow-hidden antialiased';

    const init = async () => {
      try {
        const data = await invoke<AppData>('get_initial_data');
        setAppData(data);
        setIsDeckMode(data.settings.deck_mode);
        setHudSettings(data.settings.hud || DEFAULT_HUD);
        const layer = await invoke<number>('get_active_layer').catch(
          () => data.settings.active_layer || 0
        );
        setActiveLayer(layer);
        if ((data.settings.hud?.mode || 'Peek') === 'Pinned') {
          setVisible(true);
          setVolumeOnly(false);
        }
      } catch (e) {
        console.warn('HUD init fallback:', e);
      }
    };
    init();
  }, []);

  useEffect(() => {
    const unlisteners: Array<() => void> = [];

    const setup = async () => {
      unlisteners.push(
        await listen<HudVisibilityPayload>('hud-visibility', (e) => {
          setVisible(e.payload.visible);
          setVolumeOnly(e.payload.volume_only);
        })
      );
      unlisteners.push(
        await listen<HudSettings>('hud-settings-changed', (e) => {
          setHudSettings(e.payload);
          if (e.payload.mode === 'Pinned') {
            setVisible(true);
            setVolumeOnly(false);
          }
        })
      );
      unlisteners.push(
        await listen<boolean>('deck-mode-changed', (e) => setIsDeckMode(e.payload))
      );
      unlisteners.push(
        await listen<number>('layer-changed', (e) => setActiveLayer(e.payload))
      );
      unlisteners.push(
        await listen<string>('profile-switched', (e) => {
          setAppData((prev) =>
            prev
              ? { ...prev, settings: { ...prev.settings, active_profile_id: e.payload } }
              : prev
          );
        })
      );
      unlisteners.push(
        await listen<Profile[]>('profiles-updated', (e) => {
          setAppData((prev) => (prev ? { ...prev, profiles: e.payload } : prev));
        })
      );
      unlisteners.push(
        await listen<string>('deck-key-triggered', (e) => {
          setTriggeredKeyId(e.payload);
          window.setTimeout(() => {
            setTriggeredKeyId((curr) => (curr === e.payload ? null : curr));
          }, 220);
        })
      );
      unlisteners.push(
        await listen<AudioOsdEvent>('audio-osd', (e) => {
          setAudioOsd(e.payload);
          if (osdTimeoutRef.current) {
            window.clearTimeout(osdTimeoutRef.current);
          }
          osdTimeoutRef.current = window.setTimeout(() => {
            setAudioOsd(null);
          }, 2200);
        })
      );
    };

    setup();
    return () => {
      unlisteners.forEach((u) => u());
      if (osdTimeoutRef.current) window.clearTimeout(osdTimeoutRef.current);
    };
  }, []);

  const handleStartDrag = async () => {
    if (hudSettings.mode !== 'Pinned' || hudSettings.click_through) return;
    try {
      const win = getCurrentWebviewWindow();
      await win.startDragging();
      const pos = await win.outerPosition();
      await invoke('save_hud_custom_position', { x: pos.x, y: pos.y });
    } catch (_) {}
  };

  const currentProfile =
    appData?.profiles.find((p) => p.id === appData.settings.active_profile_id) ||
    appData?.profiles[0];

  const assignments =
    activeLayer === 1
      ? currentProfile?.layer_b_keys || {}
      : currentProfile?.keys || {};

  const isTopDocked = hudSettings.dock_position.startsWith('top');
  const isLandscape = hudSettings.orientation === 'landscape';
  const activeLayout = isLandscape ? LANDSCAPE_NUMPAD_KEYS_LAYOUT : NUMPAD_KEYS_LAYOUT;
  const containerOpacity = visible ? Math.max(0.35, Math.min(1.0, hudSettings.opacity)) : 0;

  return (
    <div
      className={`w-screen h-screen bg-transparent flex flex-col ${
        isTopDocked ? 'justify-start' : 'justify-end'
      } ${isLandscape ? 'p-2' : 'p-2.5'} transition-all duration-200 ease-out`}
      style={{
        opacity: containerOpacity,
        transform: visible ? 'translateY(0) scale(1)' : `translateY(${isTopDocked ? '-8px' : '8px'}) scale(0.97)`,
      }}
    >
      {/* Sleek Volume Mixer OSD Popup Bar */}
      {audioOsd && (
        <div
          className={`${
            isLandscape ? 'mb-1.5 px-3 py-1.5' : 'mb-2 px-3.5 py-2.5'
          } rounded-xl bg-[#0D1017]/95 backdrop-blur-xl border border-[#3B82F6]/45 shadow-2xl`}
        >
          <div className={`flex items-center justify-between ${isLandscape ? 'mb-1' : 'mb-1.5'} gap-2`}>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-5 h-5 rounded-md bg-[#162033] flex items-center justify-center shrink-0">
                <IconRenderer
                  name={audioOsd.is_muted ? 'VolumeX' : audioOsd.icon || 'Volume2'}
                  size={13}
                  color={audioOsd.is_muted ? '#EF4444' : '#60A5FA'}
                />
              </div>
              <span className="text-xs font-bold text-[#F4F6FA] truncate">
                {audioOsd.display_name}
                {!audioOsd.active && (
                  <span className="text-[#94A3B8] font-medium ml-1">(No Audio)</span>
                )}
              </span>
            </div>
            <span
              className={`text-[11px] font-mono font-extrabold shrink-0 ${
                !audioOsd.active
                  ? 'text-[#64748B]'
                  : audioOsd.is_muted
                  ? 'text-[#F87171]'
                  : 'text-[#60A5FA]'
              }`}
            >
              {!audioOsd.active
                ? 'INACTIVE'
                : audioOsd.is_muted
                ? `MUTED (${audioOsd.volume}%)`
                : `${audioOsd.volume}%`}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#1E2535] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-75 ${
                audioOsd.is_muted ? 'bg-[#EF4444]' : 'bg-gradient-to-r from-[#2563EB] to-[#60A5FA]'
              }`}
              style={{ width: `${audioOsd.active ? audioOsd.volume : 0}%` }}
            />
          </div>
        </div>
      )}

      {/* Compact 17-Key Physical Numpad Overlay (Portrait 4x5 or Landscape 6x3 Bar) */}
      {!volumeOnly && (
        <div
          className={`w-full rounded-2xl bg-[#0B0E14]/92 backdrop-blur-xl border shadow-2xl ${
            isLandscape ? 'p-2' : 'p-2.5'
          } ${
            activeLayer === 1
              ? 'border-[#8B5CF6]/45'
              : isDeckMode
              ? 'border-[#3B82F6]/40'
              : 'border-white/10'
          }`}
        >
          {/* Compact Header / Optional Drag Strip */}
          <div
            onMouseDown={handleStartDrag}
            className={`flex items-center justify-between ${
              isLandscape ? 'pb-1.5 mb-1.5' : 'pb-2 mb-2'
            } border-b border-white/8 px-1 ${
              hudSettings.mode === 'Pinned' && !hudSettings.click_through
                ? 'cursor-grab active:cursor-grabbing'
                : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isDeckMode
                    ? activeLayer === 1
                      ? 'bg-[#8B5CF6] shadow-[0_0_8px_#8B5CF6]'
                      : 'bg-[#3B82F6] shadow-[0_0_8px_#3B82F6]'
                    : 'bg-[#475569]'
                }`}
              />
              <span className="text-[11px] font-bold text-[#F1F5F9] truncate">
                {currentProfile?.name || 'NumDeck'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                  activeLayer === 1
                    ? 'bg-[#8B5CF6]/20 text-[#C4B5FD] border border-[#8B5CF6]/40'
                    : 'bg-[#3B82F6]/20 text-[#93C5FD] border border-[#3B82F6]/35'
                }`}
              >
                <Layers size={9} />
                {activeLayer === 1 ? 'Layer B' : 'Layer A'}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                  isDeckMode
                    ? 'bg-[#10B981]/15 text-[#34D399]'
                    : 'bg-[#1E2433] text-[#64748B]'
                }`}
              >
                {isDeckMode ? 'DECK' : 'NORM'}
              </span>
              {hudSettings.mode === 'Pinned' && !hudSettings.click_through && (
                <GripHorizontal size={12} className="text-[#475569] ml-0.5" />
              )}
            </div>
          </div>

          {/* Adaptive Grid: 4x5 Portrait OR 6x3 Widescreen Landscape Bar */}
          <div
            className="grid gap-1.5"
            style={
              isLandscape
                ? {
                    gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
                    gridTemplateRows: 'repeat(3, minmax(46px, 1fr))',
                  }
                : {
                    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                    gridTemplateRows: 'repeat(5, minmax(52px, 1fr))',
                  }
            }
          >
            {activeLayout.map((keyDef) => {
              const assign = assignments[keyDef.id];
              const hasAction = !!assign && !!assign.action;
              const isTriggered = triggeredKeyId === keyDef.id;
              const style: React.CSSProperties = isLandscape
                ? {
                    gridRow: keyDef.rowSpan
                      ? `${keyDef.row} / span ${keyDef.rowSpan}`
                      : keyDef.row,
                    gridColumn: keyDef.colSpan
                      ? `${keyDef.col} / span ${keyDef.colSpan}`
                      : keyDef.col,
                  }
                : {
                    gridRow: keyDef.rowSpan ? `span ${keyDef.rowSpan}` : undefined,
                    gridColumn: keyDef.colSpan ? `span ${keyDef.colSpan}` : undefined,
                  };

              return (
                <div
                  key={keyDef.id}
                  style={style}
                  className={`flex flex-col items-center justify-between ${
                    isLandscape ? 'p-1' : 'p-1.5'
                  } rounded-lg border transition-all duration-100 overflow-hidden ${
                    isTriggered
                      ? 'bg-[#2563EB] border-[#93C5FD] text-white scale-95 shadow-[0_0_16px_rgba(59,130,246,0.8)]'
                      : hasAction
                      ? 'bg-[#151A26]/90 border-[#263044] text-[#E2E8F0]'
                      : 'bg-[#0E1118]/65 border-[#1A202C]/70 text-[#475569]'
                  }`}
                >
                  <div className="w-full flex items-center justify-between leading-none">
                    <span
                      className={`text-[8px] font-mono font-bold ${
                        isTriggered ? 'text-white' : 'text-[#64748B]'
                      }`}
                    >
                      {keyDef.defaultLabel}
                    </span>
                    {hasAction && assign?.color && (
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: assign.color }}
                      />
                    )}
                  </div>

                  <div className="flex-1 flex items-center justify-center my-0.5">
                    {hasAction ? (
                      <IconRenderer
                        name={assign.icon}
                        size={keyDef.rowSpan ? 19 : isLandscape ? 15 : 16}
                        color={isTriggered ? '#FFFFFF' : assign.color}
                      />
                    ) : (
                      <span className="text-[10px] text-[#334155]">•</span>
                    )}
                  </div>

                  <div className="w-full text-center truncate leading-tight">
                    <span
                      className={`text-[9px] font-semibold truncate block ${
                        isTriggered
                          ? 'text-white'
                          : hasAction
                          ? 'text-[#CBD5E1]'
                          : 'text-[#334155]'
                      }`}
                    >
                      {hasAction ? assign.label : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
