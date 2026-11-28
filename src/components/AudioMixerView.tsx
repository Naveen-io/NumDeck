import React, { useEffect, useMemo, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import {
  AudioOsdEvent,
  AudioSessionInfo,
  KeyAssignment,
  Profile,
} from '../types';
import { IconRenderer } from './IconRenderer';
import { getAppIconComponent } from './icons/AppIcons';
import {
  MIXER_PRESET_TEMPLATES,
  PRELOADED_AUDIO_APPS,
} from '../data/mixerPresets';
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
  Plus,
} from 'lucide-react';
import { NumberTicker } from './magicui/number-ticker';
import { WeightWave } from './motion/WeightWave';
import { LoadingSuccessButton } from './motion/LoadingSuccessButton';
import { SegmentedControl } from './motion/SegmentedControl';
import { SpringSlider } from './motion/SpringSlider';
import { DynamicMenu } from './motion/DynamicMenu';
import { LoaderOne } from './ui/loader';
import { Button } from './ui/button';

interface AudioMixerViewProps {
  profiles: Profile[];
  activeProfileId: string;
  onSaveProfiles: (profiles: Profile[]) => Promise<void>;
  onSelectProfile: (id: string) => Promise<void>;
  onSwitchLayer: (layer: number) => Promise<void>;
}

type ChannelFilter = 'all' | 'live' | 'presets';
type ApplyDestination = 'layer_b' | 'layer_a' | 'new_profile';

export const AudioMixerView: React.FC<AudioMixerViewProps> = ({
  profiles,
  activeProfileId,
  onSaveProfiles,
  onSelectProfile,
  onSwitchLayer,
}) => {
  const [sessions, setSessions] = useState<AudioSessionInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('streamer-classic');
  const [destination, setDestination] = useState<ApplyDestination>('layer_b');
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all');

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
    const interval = window.setInterval(loadSessions, 3500);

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
    window.setTimeout(() => setNotice(null), 3000);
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
          s.exe_name.toLowerCase() === target.toLowerCase() ||
          s.id.toLowerCase() === target.toLowerCase()
            ? { ...s, volume: osd.volume, is_muted: osd.is_muted }
            : s
        )
      );
    } catch (err) {
      console.error('Failed to adjust audio:', err);
    }
  };

  const selectedPreset =
    MIXER_PRESET_TEMPLATES.find((p) => p.id === selectedPresetId) ||
    MIXER_PRESET_TEMPLATES[0];

  const activeProf = profiles.find((p) => p.id === activeProfileId) || profiles[0];

  const handleApplySelectedPreset = async () => {
    let template: Record<string, KeyAssignment> = selectedPreset.buildKeys();
    if (selectedPreset.id === 'streamer-classic') {
      try {
        template = await invoke<Record<string, KeyAssignment>>('get_goxlr_mixer_template');
      } catch {
        // Browser preview fallback uses buildKeys() seamlessly
      }
    }

    if (destination === 'new_profile') {
      const newId = `mixer_${selectedPreset.id}_${Date.now()}`;
      const newProfile: Profile = {
        id: newId,
        name: `Mixer: ${selectedPreset.name}`,
        icon: 'Sliders',
        keys: template,
        layer_b_keys: {},
        folders: [],
      };
      await onSaveProfiles([...profiles, newProfile]);
      await onSelectProfile(newId);
      await onSwitchLayer(0);
      showToast(`Created "${newProfile.name}" profile`);
      return;
    }

    const updated = profiles.map((p) => {
      if (p.id !== activeProfileId) return p;
      return destination === 'layer_b'
        ? { ...p, layer_b_keys: template }
        : { ...p, keys: template };
    });
    await onSaveProfiles(updated);
    await onSwitchLayer(destination === 'layer_b' ? 1 : 0);
    showToast(
      `Loaded "${selectedPreset.name}" to ${activeProf?.name} (${
        destination === 'layer_b' ? 'Layer B' : 'Layer A'
      })`
    );
  };

  const handleBindAppColumn = async (
    target: string,
    shortName: string,
    icon: string,
    color: string,
    colIndex: 1 | 2 | 3
  ) => {
    const slots: Array<[string, string, string, 'volume_up' | 'volume_down' | 'mute_toggle']> =
      colIndex === 1
        ? [
            ['numpad_7', `${shortName} +`, icon, 'volume_up'],
            ['numpad_4', `${shortName} -`, icon, 'volume_down'],
            ['numpad_1', `${shortName} Mute`, 'VolumeX', 'mute_toggle'],
          ]
        : colIndex === 2
        ? [
            ['numpad_8', `${shortName} +`, icon, 'volume_up'],
            ['numpad_5', `${shortName} -`, icon, 'volume_down'],
            ['numpad_2', `${shortName} Mute`, 'VolumeX', 'mute_toggle'],
          ]
        : [
            ['numpad_9', `${shortName} +`, icon, 'volume_up'],
            ['numpad_6', `${shortName} -`, icon, 'volume_down'],
            ['numpad_3', `${shortName} Mute`, 'VolumeX', 'mute_toggle'],
          ];

    const updated = profiles.map((p) => {
      if (p.id !== activeProfileId) return p;
      const nextLayerB = { ...(p.layer_b_keys || {}) };
      for (const [keyId, label, keyIcon, operation] of slots) {
        nextLayerB[keyId] = {
          key_id: keyId,
          label,
          icon: keyIcon,
          color,
          action: { type: 'AppVolume', payload: { target, operation, amount: 0.05 } },
        };
      }
      return { ...p, layer_b_keys: nextLayerB };
    });

    await onSaveProfiles(updated);
    await onSwitchLayer(1);
    const colLabel = colIndex === 1 ? '7/4/1' : colIndex === 2 ? '8/5/2' : '9/6/3';
    showToast(`Mapped ${shortName} controls to Keys ${colLabel} (Layer B)`);
  };

  const resolveIconName = (sess: AudioSessionInfo) => {
    if (sess.id === 'master') return sess.is_muted ? 'VolumeX' : 'Volume2';
    if (sess.id === 'mic') return sess.is_muted ? 'MicOff' : 'Mic';
    const stem = sess.exe_name.toLowerCase().replace(/\.exe$/, '');
    return getAppIconComponent(stem) ? stem : 'Volume2';
  };

  // Preloaded popular apps that are not already live in `sessions`
  const standbyPresets = useMemo(() => {
    const liveExes = new Set(sessions.map((s) => s.exe_name.toLowerCase()));
    return PRELOADED_AUDIO_APPS.filter(
      (app) => !liveExes.has(app.exe_name.toLowerCase())
    );
  }, [sessions]);

  const showLive = channelFilter === 'all' || channelFilter === 'live';
  const showPresets = channelFilter === 'all' || channelFilter === 'presets';

  const destinationLabel: Record<ApplyDestination, string> = {
    layer_b: `Load to ${activeProf?.name} (Layer B)`,
    layer_a: `Load to ${activeProf?.name} (Layer A)`,
    new_profile: 'Create New Mixer Profile',
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#08090C] text-[#F4F6FA] select-none">
      {/* Header */}
      <header className="h-12 px-6 border-b border-[#1F2532] bg-[#0B0D12] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <WeightWave text="Virtual GoXLR Audio Mixer" className="text-sm text-[#F4F6FA]" />
          <span className="text-[11px] text-[#64748B] hidden md:inline">
            Per-app volume keys for Spotify, Discord, Chrome, OBS &amp; Games
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {loading && <LoaderOne className="scale-75" />}
          {notice && (
            <span className="flex items-center gap-1.5 text-xs text-[#10B981] font-medium bg-[#10B981]/10 px-2.5 py-1 rounded-md border border-[#10B981]/30">
              <Check size={12} />
              <span>{notice}</span>
            </span>
          )}
          <Button variant="outline" size="sm" onClick={loadSessions} className="gap-1.5">
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            <span>Scan Apps</span>
          </Button>
        </div>
      </header>

      <div className="p-5 max-w-6xl mx-auto w-full space-y-5">
        {/* ── PRELOADED MIXER LAYOUT TEMPLATES STUDIO ───────────────── */}
        <section className="p-5 rounded-2xl bg-[#111520] border border-[#202736] space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#3B82F6]">
                <Sliders size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  Preloaded Audio Mixer Presets
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Pick a ready-made app mixer layout and apply it in one click
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <DynamicMenu
                title={destinationLabel[destination]}
                closedWidth={210}
                openWidth={240}
                items={[
                  {
                    id: 'layer_b',
                    label: `Load to ${activeProf?.name} (Layer B)`,
                    badge: 'Recommended',
                    active: destination === 'layer_b',
                    onSelect: () => setDestination('layer_b'),
                  },
                  {
                    id: 'layer_a',
                    label: `Load to ${activeProf?.name} (Layer A)`,
                    active: destination === 'layer_a',
                    onSelect: () => setDestination('layer_a'),
                  },
                  {
                    id: 'new_profile',
                    label: 'Create New Mixer Profile',
                    active: destination === 'new_profile',
                    onSelect: () => setDestination('new_profile'),
                  },
                ]}
              />

              <LoadingSuccessButton
                idleLabel="Apply Preset"
                successLabel="Applied!"
                idleWidth={132}
                successWidth={112}
                icon={<Sparkles size={12} />}
                onAction={handleApplySelectedPreset}
              />
            </div>
          </div>

          {/* Preset Selector Tabs */}
          <SegmentedControl<string>
            ariaLabel="Audio Mixer Preset Template"
            value={selectedPresetId}
            onChange={setSelectedPresetId}
            options={MIXER_PRESET_TEMPLATES.map((preset) => ({
              value: preset.id,
              label: preset.name,
            }))}
          />

          {/* Selected Preset Visual Key Map Strip */}
          <div className="p-3.5 rounded-xl bg-[#0C0F17] border border-[#1E2535] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-xs font-bold text-[#F1F5F9] block">
                {selectedPreset.name}
              </span>
              <p className="text-[11px] text-[#94A3B8]">{selectedPreset.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {selectedPreset.apps.map((app) => (
                <div
                  key={app.label}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#131722] border border-[#222B3B]"
                >
                  <IconRenderer name={app.icon} size={15} />
                  <div className="leading-tight">
                    <span className="text-[11px] font-bold text-[#F1F5F9] block">
                      {app.label}
                    </span>
                    <span className="text-[9.5px] font-mono text-[#64748B] block">
                      Keys {app.keys}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── AUDIO CHANNELS & PRELOADED APP STRIPS ────────────────── */}
        <section className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                App Volume Channels
              </span>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[#131722] border border-[#222B3B] text-[#397BFF] inline-flex items-center gap-1">
                <NumberTicker value={sessions.length} className="text-[#397BFF]" />
                <span>Live •</span>
                <NumberTicker value={PRELOADED_AUDIO_APPS.length} className="text-[#10B981]" />
                <span>App Presets</span>
              </span>
            </div>

            <div className="w-full sm:w-80">
              <SegmentedControl<ChannelFilter>
                size="sm"
                ariaLabel="Filter audio channels"
                value={channelFilter}
                onChange={setChannelFilter}
                options={[
                  { value: 'all', label: 'All Channels' },
                  { value: 'live', label: `Playing Now (${sessions.length})` },
                  { value: 'presets', label: 'Preloaded Apps' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Active Foreground Window Target Card */}
            {showLive && (
              <div className="p-4 rounded-xl bg-[#10141D] border border-[#F59E0B]/30 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B]">
                      <Activity size={18} />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-[#F1F5F9]">Active App / Game</h3>
                      <span className="text-[10px] text-[#F59E0B]">Follows focused window</span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleBindAppColumn('active_window', 'Game', 'Activity', '#F59E0B', 3)
                    }
                    className="h-7 px-2 text-[10px] gap-1"
                    title="Assign to Keys 9 / 6 / 3 on Layer B"
                  >
                    <Plus size={11} />
                    <span>Keys 9/6/3</span>
                  </Button>
                </div>

                <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                  Automatically adjusts volume for whichever fullscreen game or window you are currently using.
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAdjust('active_window', 'volume_down', 0.05)}
                    className="flex-1 h-8"
                  >
                    -5%
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAdjust('active_window', 'volume_up', 0.05)}
                    className="flex-1 h-8"
                  >
                    +5%
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleAdjust('active_window', 'mute_toggle', 0.05)}
                    className="h-8 px-3"
                  >
                    Mute
                  </Button>
                </div>
              </div>
            )}

            {/* Live Windows Core Audio Sessions */}
            {showLive &&
              sessions.map((sess) => (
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
                        <h3 className="text-xs font-bold text-[#F1F5F9] truncate">
                          {sess.display_name}
                        </h3>
                        <span className="text-[10px] font-mono text-[#10B981] truncate block">
                          Live • {sess.exe_name}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-mono font-extrabold px-2 py-0.5 rounded inline-flex items-center ${
                        sess.is_muted
                          ? 'bg-[#EF4444]/15 text-[#F87171]'
                          : 'bg-[#3B82F6]/15 text-[#60A5FA]'
                      }`}
                    >
                      {sess.is_muted ? 'MUTED' : `${sess.volume}%`}
                    </span>
                  </div>

                  <SpringSlider
                    compact
                    label="Channel Volume"
                    value={sess.volume}
                    min={0}
                    max={100}
                    accentColor={sess.is_muted ? '#EF4444' : '#397BFF'}
                    onChange={(val) => handleAdjust(sess.id, 'set_volume', val / 100)}
                  />

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleAdjust(sess.id, 'volume_down', 0.05)}
                      className="flex-1 h-8"
                    >
                      -5%
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleAdjust(sess.id, 'volume_up', 0.05)}
                      className="flex-1 h-8"
                    >
                      +5%
                    </Button>
                    <Button
                      variant={sess.is_muted ? 'destructive' : 'outline'}
                      size="sm"
                      onClick={() => handleAdjust(sess.id, 'mute_toggle', 0.05)}
                      className="h-8 px-3 gap-1"
                    >
                      {sess.id === 'mic' ? (
                        sess.is_muted ? <MicOff size={12} /> : <Mic size={12} />
                      ) : sess.is_muted ? (
                        <VolumeX size={12} />
                      ) : (
                        <Volume2 size={12} />
                      )}
                      <span>{sess.is_muted ? 'Unmute' : 'Mute'}</span>
                    </Button>
                  </div>
                </div>
              ))}

            {/* Preloaded Popular App Presets (Always available to bind before app launch) */}
            {showPresets &&
              standbyPresets.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-xl bg-[#10141D] border border-[#1E2534] hover:border-[#2B3A54] transition-colors flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#182030] border border-[#28364E] flex items-center justify-center shrink-0">
                        <IconRenderer name={app.icon} size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-[#F1F5F9] truncate">
                          {app.display_name}
                        </h3>
                        <span className="text-[10px] text-[#64748B] truncate block">
                          {app.category} • Preloaded Preset
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#182030] text-[#94A3B8] border border-[#252C39]">
                      Ready
                    </span>
                  </div>

                  <p className="text-[11px] text-[#94A3B8]">{app.hint}</p>

                  {/* 1-Click Column Bind Buttons to Layer B */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-semibold text-[#64748B] block">
                      Quick-bind Up / Down / Mute to Layer B:
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleBindAppColumn(
                            app.target,
                            app.display_name.split(' ')[0],
                            app.icon,
                            app.color,
                            1
                          )
                        }
                        className="h-7 px-1.5 text-[10px]"
                      >
                        Keys 7/4/1
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleBindAppColumn(
                            app.target,
                            app.display_name.split(' ')[0],
                            app.icon,
                            app.color,
                            2
                          )
                        }
                        className="h-7 px-1.5 text-[10px]"
                      >
                        Keys 8/5/2
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleBindAppColumn(
                            app.target,
                            app.display_name.split(' ')[0],
                            app.icon,
                            app.color,
                            3
                          )
                        }
                        className="h-7 px-1.5 text-[10px]"
                      >
                        Keys 9/6/3
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
};
