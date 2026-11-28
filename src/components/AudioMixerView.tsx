import React, { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import {
  AudioOsdEvent,
  AudioSessionInfo,
  KeyAssignment,
  Profile,
} from '../types';
import { IconRenderer } from './IconRenderer';
import {
  RefreshCw,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Sliders,
  Sparkles,
  Check,
  Activity,
} from 'lucide-react';

interface AudioMixerViewProps {
  profiles: Profile[];
  activeProfileId: string;
  onSaveProfiles: (profiles: Profile[]) => Promise<void>;
  onSelectProfile: (id: string) => Promise<void>;
  onSwitchLayer: (layer: number) => Promise<void>;
  onNavigateToDeck: () => void;
}

export const AudioMixerView: React.FC<AudioMixerViewProps> = ({
  profiles,
  activeProfileId,
  onSaveProfiles,
  onSelectProfile,
  onSwitchLayer,
  onNavigateToDeck,
}) => {
  const [sessions, setSessions] = useState<AudioSessionInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const list = await invoke<AudioSessionInfo[]>('get_audio_sessions');
      setSessions(list);
    } catch (e) {
      console.warn('Audio sessions fetch failed:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
    const interval = window.setInterval(loadSessions, 3000);

    let unlistenOsd: (() => void) | undefined;
    listen<AudioOsdEvent>('audio-osd', (e) => {
      const osd = e.payload;
      setSessions((prev) =>
        prev.map((s) =>
          s.exe_name.toLowerCase() === osd.target.toLowerCase() ||
          s.id.toLowerCase() === osd.target.toLowerCase()
            ? { ...s, volume: osd.volume, is_muted: osd.is_muted }
            : s
        )
      );
    }).then((u) => {
      unlistenOsd = u;
    });

    return () => {
      window.clearInterval(interval);
      if (unlistenOsd) unlistenOsd();
    };
  }, []);

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const handleAdjust = async (
    target: string,
    operation: 'volume_up' | 'volume_down' | 'mute_toggle' | 'set_volume',
    amount: number
  ) => {
    try {
      const osd = await invoke<AudioOsdEvent>('adjust_audio_session', {
        target,
        operation,
        amount,
      });
      setSessions((prev) =>
        prev.map((s) =>
          s.exe_name.toLowerCase() === target.toLowerCase() || s.id.toLowerCase() === target.toLowerCase()
            ? { ...s, volume: osd.volume, is_muted: osd.is_muted }
            : s
        )
      );
    } catch (err) {
      console.error('Failed to adjust audio:', err);
    }
  };

  const applyGoXlrTemplate = async (destination: 'layer_b' | 'layer_a' | 'new_profile') => {
    try {
      const template = await invoke<Record<string, KeyAssignment>>('get_goxlr_mixer_template');

      if (destination === 'new_profile') {
        const newId = `goxlr_${Date.now()}`;
        const newProfile: Profile = {
          id: newId,
          name: 'Audio Mixer (GoXLR)',
          icon: 'Sliders',
          keys: template,
          layer_b_keys: {},
          folders: [],
        };
        await onSaveProfiles([...profiles, newProfile]);
        await onSelectProfile(newId);
        await onSwitchLayer(0);
        showToast('Created dedicated "Audio Mixer (GoXLR)" profile!');
      } else {
        const updated = profiles.map((p) => {
          if (p.id !== activeProfileId) return p;
          return destination === 'layer_b'
            ? { ...p, layer_b_keys: template }
            : { ...p, keys: template };
        });
        await onSaveProfiles(updated);
        await onSwitchLayer(destination === 'layer_b' ? 1 : 0);
        const targetProf = profiles.find((p) => p.id === activeProfileId);
        showToast(
          `Applied Virtual GoXLR layout to "${targetProf?.name}" (${
            destination === 'layer_b' ? 'Layer B' : 'Layer A'
          })!`
        );
      }
    } catch (e) {
      console.error('Failed to apply GoXLR template:', e);
    }
  };

  const resolveIconName = (sess: AudioSessionInfo) => {
    if (sess.id === 'master') return sess.is_muted ? 'VolumeX' : 'Volume2';
    if (sess.id === 'mic') return sess.is_muted ? 'MicOff' : 'Mic';
    const stem = sess.exe_name.toLowerCase().replace('.exe', '');
    if (['discord', 'spotify', 'chrome', 'edge', 'firefox', 'steam', 'obs64', 'vlc'].includes(stem)) {
      return stem === 'obs64' ? 'obs' : stem;
    }
    return 'Volume2';
  };

  const activeProf = profiles.find((p) => p.id === activeProfileId) || profiles[0];

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#08090C] text-[#F4F6FA] select-none">
      {/* Header */}
      <header className="h-14 px-8 border-b border-[#1F2532] bg-[#0B0D12] flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-sm font-bold text-[#F4F6FA]">Virtual GoXLR — Per-App Audio Mixer</h1>
          <span className="text-[11px] text-[#64748B]">
            Control Discord, Spotify, Active Games, Master, and Mic directly from physical numpad keys
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {notice && (
            <span className="flex items-center gap-1.5 text-xs text-[#10B981] font-medium bg-[#10B981]/10 px-2.5 py-1 rounded-md border border-[#10B981]/30">
              <Check size={12} />
              <span>{notice}</span>
            </span>
          )}
          <button
            onClick={loadSessions}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131722] hover:bg-[#181E2C] border border-[#202736] text-xs font-semibold text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Scan Audio Apps</span>
          </button>
        </div>
      </header>

      <div className="p-8 max-w-5xl mx-auto w-full space-y-6">
        {/* 1-Click Virtual GoXLR Keypad Template Card */}
        <div className="p-5 rounded-2xl bg-[#111520] border border-[#202736] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2">
              <Sliders size={16} className="text-[#3B82F6]" />
              <h2 className="text-sm font-bold text-[#F8FAFC]">1-Click Virtual GoXLR Numpad Layout</h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30">
                Hold Keys to Slide
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Automatically maps <strong className="text-[#E2E8F0]">Keys 7/4/1</strong> to Spotify,{' '}
              <strong className="text-[#E2E8F0]">8/5/2</strong> to Discord,{' '}
              <strong className="text-[#E2E8F0]">9/6/3</strong> to Active Game/Window,{' '}
              <strong className="text-[#E2E8F0]">+/-</strong> to Master Volume,{' '}
              <strong className="text-[#E2E8F0]">0</strong> to Mic Mute, and{' '}
              <strong className="text-[#E2E8F0]">Enter</strong> to toggle Layer A/B.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => applyGoXlrTemplate('layer_b')}
              className="py-2 px-3.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles size={13} />
              <span>Load to {activeProf?.name} (Layer B)</span>
            </button>
            <button
              onClick={() => applyGoXlrTemplate('new_profile')}
              className="py-2 px-3.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
            >
              Create Dedicated Mixer Profile
            </button>
            <button
              onClick={onNavigateToDeck}
              className="py-2 px-3 rounded-lg bg-[#182030] hover:bg-[#202B40] border border-[#2B3A54] text-[#CBD5E1] text-xs font-semibold cursor-pointer"
            >
              View Deck
            </button>
          </div>
        </div>

        {/* Live Channel Strips */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Live Audio Channels ({sessions.length} Detected)
            </span>
            <span className="text-[11px] text-[#64748B]">
              Drag sliders or click Mute to test live Windows Core Audio + HUD OSD
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Active Foreground Window Target Card */}
            <div className="p-4 rounded-xl bg-[#10141D] border border-[#F59E0B]/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B]">
                    <Activity size={18} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#F1F5F9]">Active Foreground App</h3>
                    <span className="text-[10px] font-mono text-[#F59E0B]">target: active_window</span>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F59E0B]/10 text-[#F59E0B]">
                  Dynamic
                </span>
              </div>
              <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                Automatically detects whichever game or application is focused and adjusts its audio session live.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => handleAdjust('active_window', 'volume_down', 0.05)}
                  className="flex-1 py-1.5 rounded-lg bg-[#161B26] hover:bg-[#1E2534] border border-[#252D3D] text-xs font-bold text-[#CBD5E1] cursor-pointer"
                >
                  -5%
                </button>
                <button
                  onClick={() => handleAdjust('active_window', 'volume_up', 0.05)}
                  className="flex-1 py-1.5 rounded-lg bg-[#161B26] hover:bg-[#1E2534] border border-[#252D3D] text-xs font-bold text-[#CBD5E1] cursor-pointer"
                >
                  +5%
                </button>
                <button
                  onClick={() => handleAdjust('active_window', 'mute_toggle', 0.05)}
                  className="py-1.5 px-3 rounded-lg bg-[#161B26] hover:bg-[#2F1D20] border border-[#252D3D] text-xs font-bold text-[#F87171] cursor-pointer"
                >
                  Mute
                </button>
              </div>
            </div>

            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="p-4 rounded-xl bg-[#10141D] border border-[#1E2534] flex flex-col justify-between space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#182030] border border-[#28364E] flex items-center justify-center shrink-0">
                      <IconRenderer
                        name={resolveIconName(sess)}
                        size={18}
                        color={sess.is_muted ? '#EF4444' : '#3B82F6'}
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-[#F1F5F9] truncate">{sess.display_name}</h3>
                      <span className="text-[10px] font-mono text-[#64748B] truncate block">
                        {sess.exe_name}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-mono font-extrabold px-2 py-0.5 rounded ${
                      sess.is_muted
                        ? 'bg-[#EF4444]/15 text-[#F87171]'
                        : 'bg-[#3B82F6]/15 text-[#60A5FA]'
                    }`}
                  >
                    {sess.is_muted ? 'MUTED' : `${sess.volume}%`}
                  </span>
                </div>

                {/* Volume Slider */}
                <div className="space-y-1.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sess.volume}
                    onChange={(e) => {
                      const val = Number(e.target.value) / 100.0;
                      handleAdjust(sess.id, 'set_volume', val);
                    }}
                    className="w-full accent-[#3B82F6] cursor-pointer h-1.5 bg-[#1E2535] rounded-lg"
                  />
                </div>

                {/* Controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAdjust(sess.id, 'volume_down', 0.05)}
                    className="flex-1 py-1.5 rounded-lg bg-[#161B26] hover:bg-[#1E2534] border border-[#252D3D] text-xs font-bold text-[#CBD5E1] cursor-pointer"
                  >
                    -5%
                  </button>
                  <button
                    onClick={() => handleAdjust(sess.id, 'volume_up', 0.05)}
                    className="flex-1 py-1.5 rounded-lg bg-[#161B26] hover:bg-[#1E2534] border border-[#252D3D] text-xs font-bold text-[#CBD5E1] cursor-pointer"
                  >
                    +5%
                  </button>
                  <button
                    onClick={() => handleAdjust(sess.id, 'mute_toggle', 0.05)}
                    className={`py-1.5 px-3 rounded-lg border text-xs font-bold cursor-pointer flex items-center gap-1 ${
                      sess.is_muted
                        ? 'bg-[#EF4444]/20 border-[#EF4444]/40 text-[#F87171]'
                        : 'bg-[#161B26] hover:bg-[#1E2534] border-[#252D3D] text-[#94A3B8]'
                    }`}
                  >
                    {sess.id === 'mic' ? (
                      sess.is_muted ? <MicOff size={12} /> : <Mic size={12} />
                    ) : sess.is_muted ? (
                      <VolumeX size={12} />
                    ) : (
                      <Volume2 size={12} />
                    )}
                    <span>{sess.is_muted ? 'Unmute' : 'Mute'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
