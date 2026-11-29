import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Sliders,
  Keyboard,
  Palette,
  Info,
  RotateCcw,
  Check,
  RefreshCw,
  Crosshair,
  Radio,
  Usb,
  Laptop,
  Command,
  Zap,
  ShieldAlert,
  Volume2,
  VolumeX,
  Headphones,
  Download,
  Trash2,
  Play,
  Globe,
  Monitor,
} from 'lucide-react';
import {
  AppSettings,
  CalibrationProfile,
  KeyboardDeviceInfo,
  GlobalHotkeyConfig,
} from '../types';
import { APP_THEMES } from '../themes';
import { ToggleSwitch } from './motion/ToggleSwitch';
import { SegmentedControl } from './motion/SegmentedControl';
import { SpringSlider } from './motion/SpringSlider';
import { WeightWave } from './motion/WeightWave';
import { LoadingSuccessButton } from './motion/LoadingSuccessButton';
import { Button } from './ui/button';
import {
  BUILTIN_SFX_PACKS,
  ONLINE_SFX_CATALOG,
  getCachedOnlinePacks,
  downloadOnlinePack,
  importCustomOnlinePack,
  removeCachedOnlinePack,
  playKeySfx,
  preloadActivePack,
  type CachedOnlinePack,
  type OnlineSfxCatalogItem,
} from '../lib/keyboardSfx';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  calibration: CalibrationProfile;
  numLockOn: boolean;
  onOpenCalibration: () => void;
  onResetCalibration: () => void;
  connectedKeyboards?: KeyboardDeviceInfo[];
  onRefreshKeyboards?: () => void;
  isDetectingKeyboard?: boolean;
  onStartDetectingKeyboard?: () => void;
  onStopDetectingKeyboard?: () => void;
  onTestEmergencyDisarm?: () => void;
  isTargetConnected?: boolean;
}

type SettingsSection = 'general' | 'sfx' | 'input' | 'appearance' | 'about';
type ThemeFilter = 'all' | 'dark' | 'dark-pastel' | 'pastel';
type SfxCategoryFilter = 'all' | 'Thocky' | 'Clicky' | 'Tactile' | 'Linear' | 'downloaded';

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  calibration,
  numLockOn,
  onOpenCalibration,
  onResetCalibration,
  connectedKeyboards = [],
  onRefreshKeyboards,
  isDetectingKeyboard = false,
  onStartDetectingKeyboard,
  onStopDetectingKeyboard,
  onTestEmergencyDisarm,
  isTargetConnected = true,
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [sfxFilter, setSfxFilter] = useState<SfxCategoryFilter>('all');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [recordingHotkey, setRecordingHotkey] = useState(false);

  const [cachedPacks, setCachedPacks] = useState<CachedOnlinePack[]>(() => getCachedOnlinePacks());
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [sfxError, setSfxError] = useState<string | null>(null);
  const [customPackUrl, setCustomPackUrl] = useState('');
  const [importingCustom, setImportingCustom] = useState(false);
  const [pressedTestKey, setPressedTestKey] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setSaveNotice(msg);
    window.setTimeout(() => setSaveNotice(null), 2400);
  };

  const updateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    const updated = { ...settings, [key]: value };
    onUpdateSettings(updated);
    showNotice('Saved');
  };

  useEffect(() => {
    if (!recordingHotkey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        return;
      }

      const mods: string[] = [];
      if (e.ctrlKey) mods.push('ctrl');
      if (e.altKey) mods.push('alt');
      if (e.shiftKey) mods.push('shift');
      if (e.metaKey) mods.push('win');

      let keyName = e.key.toUpperCase();
      if (keyName === ' ') keyName = 'SPACE';
      else if (keyName === 'ESCAPE') keyName = 'ESC';

      if (mods.length === 0) {
        showNotice('Hold Ctrl, Alt, or Shift along with another key');
        return;
      }

      const newHotkey: GlobalHotkeyConfig = {
        enabled: true,
        modifiers: mods,
        key: keyName,
      };

      updateSetting('global_hotkey', newHotkey);
      setRecordingHotkey(false);
      showNotice(
        `Shortcut set to ${[...mods.map((m) => m.toUpperCase()), keyName].join(' + ')}`
      );
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [recordingHotkey]);

  const isCalibratedCustom = calibration?.is_completed && !!calibration.calibrated_at;
  const currentHotkey = settings.global_hotkey || {
    enabled: true,
    modifiers: ['ctrl', 'shift'],
    key: 'D',
  };
  const hotkeyKeys = [...currentHotkey.modifiers.map((m) => m.toUpperCase()), currentHotkey.key];

  const selectedDeviceId = settings.target_keyboard_device || 'all';
  const activeDevice = connectedKeyboards.find((k) => k.id === selectedDeviceId);
  const activeThemeId = settings.theme_id || 'midnight';
  const keypadDensity = settings.keypad_density || 'cozy';

  const activeSfxPack = settings.sfx_pack || 'thocky';
  const sfxVolume = settings.sfx_volume ?? 45;
  const sfxPitch = settings.sfx_pitch ?? 0;
  const sfxUiClicks = settings.sfx_ui_clicks ?? true;
  const isSfxAudible = settings.sound_feedback !== false && activeSfxPack !== 'none' && sfxVolume > 0;

  const activePackLabel = !isSfxAudible
    ? 'No Sound (Muted)'
    : BUILTIN_SFX_PACKS.find((p) => p.id === activeSfxPack)?.name ||
      cachedPacks.find((p) => p.id === activeSfxPack)?.name ||
      'Thocky (Milky Yellow)';

  const applySfxPatch = (patch: Partial<AppSettings>, previewKey?: string) => {
    const updated: AppSettings = { ...settings, ...patch };
    onUpdateSettings(updated);
    showNotice('Saved');
    void preloadActivePack(updated);
    if (previewKey) {
      playKeySfx(updated, previewKey);
    }
  };

  const triggerTestPadKey = (keyId: string) => {
    setPressedTestKey(keyId);
    window.setTimeout(() => setPressedTestKey((curr) => (curr === keyId ? null : curr)), 130);
    playKeySfx(settings, keyId);
  };

  const playTestBurst = () => {
    const burst = ['numpad_7', 'numpad_8', 'numpad_5', 'numpad_enter'];
    burst.forEach((kId, idx) => {
      window.setTimeout(() => triggerTestPadKey(kId), idx * 115);
    });
  };

  const handleSelectBuiltinPack = (packId: string) => {
    if (packId === 'none') {
      applySfxPatch({ sfx_pack: 'none', sound_feedback: false });
      return;
    }
    const nextVol = sfxVolume === 0 ? 35 : sfxVolume;
    applySfxPatch(
      { sfx_pack: packId, sound_feedback: true, sfx_volume: nextVol },
      'numpad_5'
    );
  };

  const handleGrabOnlinePack = async (item: OnlineSfxCatalogItem) => {
    if (downloadingPackId) return;
    setSfxError(null);
    setDownloadingPackId(item.id);
    setDownloadProgress(5);
    try {
      const installed = await downloadOnlinePack(item, (pct) => setDownloadProgress(pct));
      setCachedPacks(getCachedOnlinePacks());
      const nextVol = sfxVolume === 0 ? 45 : sfxVolume;
      const updated: AppSettings = {
        ...settings,
        sfx_pack: installed.id,
        sound_feedback: true,
        sfx_volume: nextVol,
      };
      onUpdateSettings(updated);
      showNotice(`Downloaded ${installed.name}`);
      playKeySfx(updated, 'numpad_5');
    } catch (err) {
      setSfxError(err instanceof Error ? err.message : 'Download failed. Check your connection.');
    } finally {
      setDownloadingPackId(null);
      setDownloadProgress(0);
    }
  };

  const handleImportCustomUrl = async () => {
    const raw = customPackUrl.trim();
    if (!raw || importingCustom || downloadingPackId) return;
    setSfxError(null);
    setImportingCustom(true);
    setDownloadProgress(10);
    try {
      const installed = await importCustomOnlinePack(raw, (pct) => setDownloadProgress(pct));
      setCachedPacks(getCachedOnlinePacks());
      setCustomPackUrl('');
      const nextVol = sfxVolume === 0 ? 45 : sfxVolume;
      const updated: AppSettings = {
        ...settings,
        sfx_pack: installed.id,
        sound_feedback: true,
        sfx_volume: nextVol,
      };
      onUpdateSettings(updated);
      showNotice(`Grabbed ${installed.name}`);
      playKeySfx(updated, 'numpad_5');
    } catch (err) {
      setSfxError(err instanceof Error ? err.message : 'Could not import sound pack URL.');
    } finally {
      setImportingCustom(false);
      setDownloadProgress(0);
    }
  };

  const handleRemoveCachedPack = async (packId: string) => {
    await removeCachedOnlinePack(packId);
    setCachedPacks(getCachedOnlinePacks());
    if (activeSfxPack === packId) {
      applySfxPatch({ sfx_pack: 'thocky' });
    }
  };

  const cachedIds = new Set(cachedPacks.map((p) => p.id));
  const customOnlineItems: OnlineSfxCatalogItem[] = cachedPacks
    .filter((p) => p.custom)
    .map((p) => ({
      id: p.id,
      name: p.name,
      category: 'Thocky',
      description: `Custom downloaded pack • ${p.baseUrl}`,
      sizeLabel: 'Cached',
      folderUrl: p.baseUrl,
      accent: '#38BDF8',
    }));
  const allOnlineItems = [...customOnlineItems, ...ONLINE_SFX_CATALOG];
  const visibleOnlinePacks = allOnlineItems.filter((item) => {
    if (sfxFilter === 'all') return true;
    if (sfxFilter === 'downloaded') return cachedIds.has(item.id);
    return item.category === sfxFilter;
  });

  const navItems: Array<{
    id: SettingsSection;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
  }> = [
    { id: 'general', label: 'General', icon: Sliders },
    { id: 'sfx', label: 'Key Sounds', icon: Headphones },
    { id: 'input', label: 'Numpad & Keys', icon: Keyboard },
    { id: 'appearance', label: 'Themes & Look', icon: Palette },
    { id: 'about', label: 'About', icon: Info },
  ];

  const visibleThemes =
    themeFilter === 'all'
      ? APP_THEMES
      : APP_THEMES.filter((t) => t.category === themeFilter);

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#08090C] text-[#F4F6FA] select-none">
      {/* Header */}
      <header className="h-12 px-6 border-b border-[#1F2532] bg-[#0B0D12] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <WeightWave text="Settings" className="text-sm text-[#F4F6FA]" />
          <span className="text-[11px] text-[#64748B] hidden sm:inline">
            Shortcuts, USB numpad setup &amp; workspace themes
          </span>
        </div>

        {saveNotice && (
          <span className="flex items-center gap-1.5 text-xs text-[#10B981] font-medium bg-[#10B981]/10 px-2.5 py-1 rounded-md border border-[#10B981]/30">
            <Check size={12} />
            <span>{saveNotice}</span>
          </span>
        )}
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Animated Sub-Navigation Sidebar */}
        <aside className="w-52 border-r border-[#1F2532] bg-[#0B0D12] p-3 space-y-1 shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer z-10 transition-colors ${
                  isActive
                    ? 'text-[#3B82F6]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="settings-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#182030] border border-[#2B3A54] -z-10"
                  />
                )}
                <Icon size={15} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Settings Content Pane */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-3xl space-y-6">
            {/* ── GENERAL SETTINGS ───────────────────────────────────── */}
            {activeSection === 'general' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-bold text-[#F8FAFC]">General Settings</h2>
                  <p className="text-xs text-[#94A3B8]">
                    Control shortcuts, automatic switching, and startup behavior.
                  </p>
                </div>

                {/* Group 1: Shortcuts & Modes */}
                <div className="rounded-2xl bg-[#111520] border border-[#202736] divide-y divide-[#1E2535] overflow-hidden">
                  {/* Global Deck Shortcut */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#3B82F6] shrink-0 mt-0.5">
                          <Command size={15} />
                        </div>
                        <div>
                          <h3 className="text-xs font-bold text-[#F1F5F9]">
                            Deck Mode Shortcut
                          </h3>
                          <p className="text-[11px] text-[#94A3B8]">
                            Turn Deck Mode on or off from anywhere in Windows.
                          </p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={currentHotkey.enabled}
                        onChange={(enabled) =>
                          updateSetting('global_hotkey', { ...currentHotkey, enabled })
                        }
                        ariaLabel="Enable Global Shortcut"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 pl-11">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {hotkeyKeys.map((k, idx) => (
                          <React.Fragment key={`${k}-${idx}`}>
                            <kbd className="px-2 py-1 rounded-md bg-[#0C0F17] border border-[#252C39] text-[11px] font-mono font-bold text-[#3B82F6]">
                              {k}
                            </kbd>
                            {idx < hotkeyKeys.length - 1 && (
                              <span className="text-[10px] text-[#64748B]">+</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>

                      {recordingHotkey ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setRecordingHotkey(false)}
                          className="animate-pulse"
                        >
                          Press shortcut... (Cancel)
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={!currentHotkey.enabled}
                          onClick={() => setRecordingHotkey(true)}
                        >
                          Change Shortcut
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Auto Switch by App */}
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#EAB308] shrink-0 mt-0.5">
                        <Zap size={15} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[#F1F5F9]">
                          Switch Profiles Automatically
                        </h3>
                        <p className="text-[11px] text-[#94A3B8]">
                          Automatically load matching keys when you open apps like OBS, VS Code, or Excel.
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings.auto_profile_switching ?? true}
                      onChange={(enabled) =>
                        updateSetting('auto_profile_switching', enabled)
                      }
                      ariaLabel="Switch Profiles Automatically"
                    />
                  </div>

                  {/* Emergency Off */}
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#EF4444] shrink-0 mt-0.5">
                        <ShieldAlert size={15} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[#F1F5F9]">
                          Quick Safety Reset (Esc × 3)
                        </h3>
                        <p className="text-[11px] text-[#94A3B8]">
                          Press Escape 3 times quickly anytime to switch back to normal numbers.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {onTestEmergencyDisarm && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={onTestEmergencyDisarm}
                        >
                          Test Reset
                        </Button>
                      )}
                      <ToggleSwitch
                        checked={settings.emergency_shortcut_enabled}
                        onChange={(enabled) =>
                          updateSetting('emergency_shortcut_enabled', enabled)
                        }
                        ariaLabel="Enable Emergency Reset"
                        accentColor="#65C991"
                      />
                    </div>
                  </div>
                </div>

                {/* Group 2: App & Audio */}
                <div className="rounded-2xl bg-[#111520] border border-[#202736] divide-y divide-[#1E2535] overflow-hidden">
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#60A5FA] shrink-0">
                        <Monitor size={15} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[#F1F5F9]">Open When PC Starts</h3>
                        <p className="text-[11px] text-[#94A3B8]">
                          Start NumDeck quietly in the background on Windows sign-in.
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings.run_at_startup}
                      onChange={(enabled) => updateSetting('run_at_startup', enabled)}
                      ariaLabel="Open When PC Starts"
                    />
                  </div>

                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#94A3B8] shrink-0">
                        <Sliders size={15} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[#F1F5F9]">
                          Keep Running in System Tray
                        </h3>
                        <p className="text-[11px] text-[#94A3B8]">
                          Closing this window hides NumDeck to the taskbar tray instead of quitting.
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings.minimize_to_tray}
                      onChange={(enabled) => updateSetting('minimize_to_tray', enabled)}
                      ariaLabel="Keep Running in System Tray"
                    />
                  </div>

                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#10B981] shrink-0">
                        <Volume2 size={15} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[#F1F5F9]">
                          Key Press Click Sound
                        </h3>
                        <p className="text-[11px] text-[#94A3B8]">
                          Active switch: <span className="text-[#E2E8F0] font-semibold">{activePackLabel}</span> ({sfxVolume}%)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveSection('sfx')}
                      >
                        Customize Sounds
                      </Button>
                      <ToggleSwitch
                        checked={isSfxAudible}
                        onChange={(enabled) =>
                          applySfxPatch(
                            {
                              sound_feedback: enabled,
                              sfx_pack: enabled && activeSfxPack === 'none' ? 'thocky' : activeSfxPack,
                              sfx_volume: enabled && sfxVolume === 0 ? 35 : sfxVolume,
                            },
                            enabled ? 'numpad_5' : undefined
                          )
                        }
                        ariaLabel="Key Press Click Sound"
                        accentColor="#65C991"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── KEY SOUNDS & MECHANICAL SFX ──────────────────────── */}
            {activeSection === 'sfx' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#F8FAFC]">
                      Key Sounds &amp; Mechanical SFX
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Choose Thocky, Cherry MX switches, mute completely, adjust low volume, or grab real studio packs online.
                    </p>
                  </div>

                  <div
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold shrink-0 ${
                      isSfxAudible
                        ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]'
                        : 'bg-[#182030] border-[#252C39] text-[#94A3B8]'
                    }`}
                  >
                    {isSfxAudible ? <Volume2 size={13} /> : <VolumeX size={13} />}
                    <span>{activePackLabel}</span>
                  </div>
                </div>

                {/* Sound Mixer & Fine Volume Controls */}
                <div className="rounded-2xl bg-[#111520] border border-[#202736] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#1E2535]">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#3B82F6] shrink-0 mt-0.5">
                        {isSfxAudible ? <Volume2 size={15} /> : <VolumeX size={15} />}
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[#F1F5F9]">
                          Mechanical Key Sound Output
                        </h3>
                        <p className="text-[11px] text-[#94A3B8]">
                          Turn off for silent mode, or keep on with soft subtle low-volume feedback.
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={isSfxAudible}
                      onChange={(enabled) =>
                        applySfxPatch(
                          {
                            sound_feedback: enabled,
                            sfx_pack: enabled && activeSfxPack === 'none' ? 'thocky' : activeSfxPack,
                            sfx_volume: enabled && sfxVolume === 0 ? 35 : sfxVolume,
                          },
                          enabled ? 'numpad_5' : undefined
                        )
                      }
                      ariaLabel="Enable Mechanical Key Sound Output"
                      accentColor="#10B981"
                    />
                  </div>

                  {/* Quick Low-to-High Volume Presets */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Quick Volume Levels
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {[
                          { label: 'No Sound (0%)', val: 0 },
                          { label: 'Whisper (12%)', val: 12 },
                          { label: 'Low (25%)', val: 25 },
                          { label: 'Subtle (45%)', val: 45 },
                          { label: 'Crisp (75%)', val: 75 },
                        ].map((preset) => {
                          const isCurrent =
                            preset.val === 0
                              ? !isSfxAudible
                              : isSfxAudible && sfxVolume === preset.val;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                if (preset.val === 0) {
                                  applySfxPatch({ sound_feedback: false, sfx_volume: 0 });
                                } else {
                                  applySfxPatch(
                                    {
                                      sound_feedback: true,
                                      sfx_pack: activeSfxPack === 'none' ? 'thocky' : activeSfxPack,
                                      sfx_volume: preset.val,
                                    },
                                    'numpad_5'
                                  );
                                }
                              }}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#1D4ED8]/20 border-[#3B82F6]/60 text-[#3B82F6]'
                                  : 'bg-[#0C0F17] border-[#252C39] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#334155]'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div
                        onPointerUp={() => {
                          if (isSfxAudible) playKeySfx(settings, 'numpad_5');
                        }}
                      >
                        <SpringSlider
                          label="SFX Volume"
                          value={settings.sound_feedback === false ? 0 : sfxVolume}
                          min={0}
                          max={100}
                          step={1}
                          suffix="%"
                          accentColor="#3B82F6"
                          onChange={(val) =>
                            applySfxPatch({
                              sfx_volume: val,
                              sound_feedback: val > 0,
                              sfx_pack: val > 0 && activeSfxPack === 'none' ? 'thocky' : activeSfxPack,
                            })
                          }
                        />
                      </div>

                      <div
                        onPointerUp={() => {
                          if (isSfxAudible) playKeySfx(settings, 'numpad_8');
                        }}
                      >
                        <SpringSlider
                          label="Switch Pitch / Tone"
                          value={sfxPitch}
                          min={-6}
                          max={6}
                          step={1}
                          suffix={'\u00A0st'}
                          accentColor="#A855F7"
                          onChange={(val) => applySfxPatch({ sfx_pitch: val })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Click Behavior & Interactive Test Strip */}
                  <div className="pt-2 border-t border-[#1E2535] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-xs font-bold text-[#F1F5F9]">
                        Click Feedback in App Key Grid
                      </h4>
                      <p className="text-[11px] text-[#94A3B8]">
                        Play switch acoustics when clicking keys in My Deck in addition to physical numpad triggers.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={sfxUiClicks}
                      onChange={(enabled) =>
                        applySfxPatch({ sfx_ui_clicks: enabled }, enabled ? 'numpad_4' : undefined)
                      }
                      ariaLabel="Play SFX on App Key Clicks"
                    />
                  </div>
                </div>

                {/* Live Mechanical Test Pad */}
                <div className="rounded-2xl bg-[#111520] border border-[#202736] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-[#F1F5F9]">
                      Live Sound Check Pad
                    </h3>
                    <p className="text-[11px] text-[#94A3B8]">
                      Tap any keycap or run a typing burst to preview your active switch &amp; volume.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
                    {[
                      { id: 'numpad_7', label: '7' },
                      { id: 'numpad_8', label: '8' },
                      { id: 'numpad_9', label: '9' },
                      { id: 'numpad_0', label: '0' },
                      { id: 'numpad_enter', label: 'Enter' },
                    ].map((k) => {
                      const pressed = pressedTestKey === k.id;
                      return (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => triggerTestPadKey(k.id)}
                          className={`min-w-9 h-9 px-2.5 rounded-lg border text-xs font-mono font-bold transition-all cursor-pointer select-none ${
                            pressed
                              ? 'translate-y-0.5 scale-[0.96] bg-[#1D4ED8]/30 border-[#3B82F6] text-[#F8FAFC] shadow-inner'
                              : 'bg-[#0C0F17] border-[#252C39] border-b-[3px] text-[#E2E8F0] hover:border-[#3B82F6]/60 active:translate-y-0.5'
                          }`}
                        >
                          {k.label}
                        </button>
                      );
                    })}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={playTestBurst}
                      className="gap-1.5 h-9 border-[#2B3A54] bg-[#182030] text-[#E2E8F0] hover:border-[#3B82F6] hover:text-white shrink-0"
                    >
                      <Play size={12} />
                      <span>Test Burst</span>
                    </Button>
                  </div>
                </div>

                {/* Built-in Offline Switch Profiles */}
                <div className="space-y-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                      Built-In Mechanical Switches (Instant • Offline)
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Click any switch card to select it and hear an instant live preview — includes Silent No-Sound mode.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {BUILTIN_SFX_PACKS.map((pack) => {
                      const isSelected =
                        pack.id === 'none'
                          ? !isSfxAudible
                          : isSfxAudible && activeSfxPack === pack.id;
                      return (
                        <button
                          key={pack.id}
                          type="button"
                          onClick={() => handleSelectBuiltinPack(pack.id)}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                            isSelected
                              ? 'bg-[#182030] border-[#3B82F6] shadow-[0_0_0_1px_rgba(59,130,246,0.3)]'
                              : 'bg-[#111520] border-[#202736] hover:border-[#334155]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-6 h-6 rounded-lg flex items-center justify-center border border-white/10 shrink-0"
                                style={{
                                  backgroundColor: `${pack.accent}22`,
                                  color: pack.accent,
                                }}
                              >
                                {pack.id === 'none' ? (
                                  <VolumeX size={13} />
                                ) : (
                                  <span
                                    className="w-2.5 h-2.5 rounded-sm"
                                    style={{ backgroundColor: pack.accent }}
                                  />
                                )}
                              </span>
                              <div>
                                <span className="text-xs font-bold text-[#F1F5F9] block leading-tight">
                                  {pack.name}
                                </span>
                                <span className="text-[10px] text-[#64748B] font-medium">
                                  {pack.feel}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                isSelected
                                  ? 'bg-[#3B82F6] text-white'
                                  : 'bg-[#0C0F17] text-[#94A3B8] border border-[#252C39]'
                              }`}
                            >
                              {isSelected ? 'Active' : pack.badge}
                            </span>
                          </div>

                          <p className="text-[11px] text-[#94A3B8] leading-snug">
                            {pack.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Grab Real Sound Packs from the Internet */}
                <div className="rounded-2xl bg-[#111520] border border-[#202736] p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#38BDF8] shrink-0 mt-0.5">
                        <Globe size={15} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[#F1F5F9]">
                          Grab Online Switch Packs (Real Audio Recordings)
                        </h3>
                        <p className="text-[11px] text-[#94A3B8]">
                          Download authentic mechanical keyboard recordings once &amp; cache locally ({cachedPacks.length} downloaded).
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Category Filters */}
                  <SegmentedControl<SfxCategoryFilter>
                    size="sm"
                    ariaLabel="Filter online sound packs"
                    value={sfxFilter}
                    onChange={setSfxFilter}
                    options={[
                      { value: 'all', label: 'All Packs' },
                      { value: 'Thocky', label: 'Thocky' },
                      { value: 'Clicky', label: 'Clicky' },
                      { value: 'Tactile', label: 'Tactile' },
                      { value: 'Linear', label: 'Linear' },
                      { value: 'downloaded', label: `Downloaded (${cachedPacks.length})` },
                    ]}
                  />

                  {sfxError && (
                    <div className="p-2.5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-[11px] text-[#FCA5A5]">
                      {sfxError}
                    </div>
                  )}

                  {/* Online Sound Pack Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {visibleOnlinePacks.map((item) => {
                      const isCached = cachedIds.has(item.id);
                      const isDownloading = downloadingPackId === item.id;
                      const isSelected = isSfxAudible && activeSfxPack === item.id;

                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            if (isCached) {
                              const nextVol = sfxVolume === 0 ? 45 : sfxVolume;
                              applySfxPatch(
                                {
                                  sfx_pack: item.id,
                                  sound_feedback: true,
                                  sfx_volume: nextVol,
                                },
                                'numpad_5'
                              );
                            }
                          }}
                          className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                            isCached ? 'cursor-pointer' : ''
                          } ${
                            isSelected
                              ? 'bg-[#182030] border-[#3B82F6] shadow-[0_0_0_1px_rgba(59,130,246,0.3)]'
                              : 'bg-[#0C0F17] border-[#202736] hover:border-[#334155]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: item.accent }}
                              />
                              <span className="text-xs font-bold text-[#F1F5F9] truncate">
                                {item.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#182030] text-[#94A3B8] border border-[#252C39]">
                                {item.category}
                              </span>
                              <span className="text-[10px] font-mono text-[#64748B]">
                                {item.sizeLabel}
                              </span>
                            </div>
                          </div>

                          <p className="text-[11px] text-[#94A3B8] leading-snug">
                            {item.description}
                          </p>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            {isCached ? (
                              <>
                                <span
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                    isSelected ? 'text-[#3B82F6]' : 'text-[#10B981]'
                                  }`}
                                >
                                  <Check size={12} />
                                  <span>{isSelected ? 'Active (Click card to test)' : 'Downloaded • Click to Use'}</span>
                                </span>

                                <div
                                  className="flex items-center gap-1"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-[#94A3B8] hover:text-[#EF4444]"
                                    title="Remove cached sound pack"
                                    onClick={() => void handleRemoveCachedPack(item.id)}
                                  >
                                    <Trash2 size={13} />
                                  </Button>
                                </div>
                              </>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={Boolean(downloadingPackId) || importingCustom}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleGrabOnlinePack(item);
                                }}
                                className="w-full gap-1.5 h-8 text-xs border-[#2B3A54] bg-[#182030] text-[#E2E8F0] hover:border-[#3B82F6] hover:bg-[#1D4ED8]/20 hover:text-white"
                              >
                                <Download size={12} />
                                <span>
                                  {isDownloading
                                    ? `Downloading ${downloadProgress}%...`
                                    : 'Grab Pack'}
                                </span>
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {visibleOnlinePacks.length === 0 && (
                      <div className="col-span-full py-6 text-center text-xs text-[#64748B]">
                        No downloaded packs yet — click Grab Pack on any switch above to cache it locally.
                      </div>
                    )}
                  </div>

                  {/* Custom Mechvibes / GitHub Pack URL Importer */}
                  <div className="pt-3 border-t border-[#1E2535] space-y-2">
                    <label className="text-[11px] font-bold text-[#CBD5E1] block">
                      Grab Custom Mechvibes / Wayvibes Pack URL
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={customPackUrl}
                        onChange={(e) => setCustomPackUrl(e.target.value)}
                        placeholder="https://github.com/.../soundpacks/my-pack or .../config.json"
                        className="flex-1 h-9 px-3 rounded-lg bg-[#0C0F17] border border-[#252C39] text-xs text-[#F1F5F9] placeholder-[#475569] focus:outline-none focus:border-[#3B82F6]"
                      />
                      <Button
                        size="sm"
                        disabled={!customPackUrl.trim() || importingCustom || Boolean(downloadingPackId)}
                        onClick={() => void handleImportCustomUrl()}
                        className="h-9 px-4 gap-1.5 shrink-0"
                      >
                        <Download size={13} />
                        <span>
                          {importingCustom ? `Importing ${downloadProgress}%...` : 'Grab URL'}
                        </span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── NUMPAD & KEYS SETTINGS (Clean, Plain English, Zero Clutter) ── */}
            {activeSection === 'input' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-bold text-[#F8FAFC]">Numpad &amp; Keys</h2>
                  <p className="text-xs text-[#94A3B8]">
                    Pick which USB numpad NumDeck listens to and check key setup.
                  </p>
                </div>

                {/* Simple 2-Tile Status Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-[#111520] border border-[#202736] flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Active Numpad</span>
                      <span className="text-xs font-bold text-[#F1F5F9] block mt-0.5">
                        {selectedDeviceId === 'all'
                          ? 'Any Connected Keypad'
                          : activeDevice?.name || 'Selected USB Keypad'}
                      </span>
                    </div>
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        selectedDeviceId !== 'all' && !isTargetConnected
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#10B981]'
                      }`}
                    />
                  </div>

                  <div className="p-4 rounded-xl bg-[#111520] border border-[#202736] flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-[#64748B] block">NumLock Key</span>
                      <span className="text-xs font-bold text-[#F1F5F9] block mt-0.5">
                        {numLockOn ? 'Turned On' : 'Turned Off'}
                      </span>
                    </div>
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        numLockOn ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                      }`}
                    />
                  </div>
                </div>

                {/* Clean Numpad Selector List (Zero dropdown + chip duplication) */}
                <div className="p-5 rounded-2xl bg-[#111520] border border-[#202736] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-bold text-[#F1F5F9]">
                        Choose Which Numpad to Use
                      </h3>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5">
                        Pick your separate USB numpad so your laptop keyboard always types normal numbers.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {onRefreshKeyboards && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={onRefreshKeyboards}
                          title="Refresh connected keypads"
                        >
                          <RefreshCw size={14} />
                        </Button>
                      )}

                      {isDetectingKeyboard ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={onStopDetectingKeyboard}
                          className="animate-pulse gap-1.5"
                        >
                          <Radio size={13} className="animate-spin" />
                          <span>Press any key on numpad...</span>
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={onStartDetectingKeyboard}
                          className="gap-1.5"
                        >
                          <Crosshair size={13} />
                          <span>Detect Keypad</span>
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Radio Device Rows */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => updateSetting('target_keyboard_device', undefined)}
                      className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-colors cursor-pointer ${
                        selectedDeviceId === 'all'
                          ? 'bg-[#182030] border-[#3B82F6] text-[#F8FAFC]'
                          : 'bg-[#0C0F17] border-[#1E2535] text-[#CBD5E1] hover:border-[#2B3A54]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Keyboard size={15} className="text-[#3B82F6]" />
                        <div>
                          <span className="text-xs font-bold block">All Keyboards</span>
                          <span className="text-[11px] text-[#64748B] block">
                            Works with any built-in or external numpad automatically
                          </span>
                        </div>
                      </div>
                      {selectedDeviceId === 'all' && <Check size={15} className="text-[#3B82F6]" />}
                    </button>

                    {connectedKeyboards.map((kb) => {
                      const active = selectedDeviceId === kb.id;
                      return (
                        <button
                          key={kb.id}
                          type="button"
                          onClick={() => updateSetting('target_keyboard_device', kb.id)}
                          className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#182030] border-[#3B82F6] text-[#F8FAFC]'
                              : 'bg-[#0C0F17] border-[#1E2535] text-[#CBD5E1] hover:border-[#2B3A54]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {kb.is_internal ? (
                              <Laptop size={15} className="text-[#94A3B8] shrink-0" />
                            ) : (
                              <Usb size={15} className="text-[#10B981] shrink-0" />
                            )}
                            <div className="min-w-0">
                              <span className="text-xs font-bold block truncate">{kb.name}</span>
                              <span className="text-[11px] text-[#64748B] block">
                                {kb.is_internal ? 'Built-in Laptop Keyboard' : 'External USB Keypad'}
                              </span>
                            </div>
                          </div>
                          {active && <Check size={15} className="text-[#3B82F6] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Simple Key Calibration Card */}
                <div className="p-5 rounded-2xl bg-[#111520] border border-[#202736] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xs font-bold text-[#F1F5F9]">
                      Key Position Setup {isCalibratedCustom ? '(Custom Saved)' : ''}
                    </h3>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5 max-w-md">
                      Only needed if pressing a button triggers the wrong key. Standard USB keypads work out of the box.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button size="sm" onClick={onOpenCalibration}>
                      Start Setup
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onResetCalibration}
                      className="gap-1.5"
                    >
                      <RotateCcw size={12} />
                      <span>Reset</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* ── APPEARANCE & THEMES (Dark Modes + Pastels) ────────── */}
            {activeSection === 'appearance' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#F8FAFC]">Themes &amp; Look</h2>
                    <p className="text-xs text-[#94A3B8]">
                      Choose between deep dark themes, dark pastels, and soft light pastels.
                    </p>
                  </div>

                  <div className="w-full sm:w-80">
                    <SegmentedControl<ThemeFilter>
                      size="sm"
                      ariaLabel="Filter themes"
                      value={themeFilter}
                      onChange={setThemeFilter}
                      options={[
                        { value: 'all', label: 'All' },
                        { value: 'dark', label: 'Dark' },
                        { value: 'dark-pastel', label: 'Dark Pastel' },
                        { value: 'pastel', label: 'Soft Pastel' },
                      ]}
                    />
                  </div>
                </div>

                {/* Live Theme Gallery */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {visibleThemes.map((theme) => {
                    const selected = activeThemeId === theme.id;
                    const categoryLabel =
                      theme.category === 'dark'
                        ? 'Dark'
                        : theme.category === 'dark-pastel'
                        ? 'Dark Pastel'
                        : 'Soft Pastel';
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => updateSetting('theme_id', theme.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer space-y-2.5 ${
                          selected
                            ? 'bg-[#182030] border-[#3B82F6] ring-1 ring-[#3B82F6]/40'
                            : 'bg-[#111520] border-[#202736] hover:border-[#34425E]'
                        }`}
                      >
                        {/* Live Mini Workspace Preview */}
                        <div
                          className="h-16 rounded-xl p-1.5 flex gap-1.5 border overflow-hidden"
                          style={{
                            backgroundColor: theme.vars.bg,
                            borderColor: theme.vars.borderStrong,
                          }}
                        >
                          <div
                            className="w-7 rounded-lg p-1 flex flex-col justify-between"
                            style={{ backgroundColor: theme.vars.sidebar }}
                          >
                            <div className="space-y-1">
                              <span
                                className="block h-1.5 w-full rounded-sm"
                                style={{ backgroundColor: theme.vars.accent }}
                              />
                              <span
                                className="block h-1 w-4/5 rounded-sm opacity-45"
                                style={{ backgroundColor: theme.vars.textMuted }}
                              />
                            </div>
                            <span
                              className="block h-2 w-full rounded"
                              style={{ backgroundColor: theme.vars.accent }}
                            />
                          </div>

                          <div
                            className="flex-1 rounded-lg p-1.5 grid grid-cols-4 gap-1"
                            style={{ backgroundColor: theme.vars.surface }}
                          >
                            {Array.from({ length: 8 }).map((_, idx) => (
                              <span
                                key={idx}
                                className="rounded"
                                style={{
                                  backgroundColor:
                                    idx === 0 ? theme.vars.accent : theme.vars.keycap,
                                  border: `1px solid ${theme.vars.keycapBorder}`,
                                }}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-[#F1F5F9] truncate">
                                {theme.name}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#64748B] block">
                              {categoryLabel}
                            </span>
                          </div>

                          {selected ? (
                            <span className="w-5 h-5 rounded-full bg-[#3B82F6] text-white flex items-center justify-center shrink-0">
                              <Check size={12} />
                            </span>
                          ) : (
                            <div className="flex items-center -space-x-1 pt-0.5 shrink-0">
                              {theme.swatches.map((hex, i) => (
                                <span
                                  key={i}
                                  className="w-3 h-3 rounded-full border border-black/30"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Key Tile Sizing Control */}
                <div className="p-4 rounded-2xl bg-[#111520] border border-[#202736] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xs font-bold text-[#F1F5F9]">Keypad Button Size</h3>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      Choose Comfortable spacing or Compact keys to save extra space.
                    </p>
                  </div>

                  <div className="w-full sm:w-56 shrink-0">
                    <SegmentedControl<'cozy' | 'compact'>
                      size="sm"
                      ariaLabel="Keypad Button Size"
                      value={keypadDensity}
                      onChange={(density) => updateSetting('keypad_density', density)}
                      options={[
                        { value: 'cozy', label: 'Comfortable' },
                        { value: 'compact', label: 'Compact' },
                      ]}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── ABOUT ─────────────────────────────────────────────── */}
            {activeSection === 'about' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-bold text-[#F8FAFC]">About NumDeck</h2>
                  <p className="text-xs text-[#94A3B8]">
                    Version info, architecture, and credits.
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-[#111520] border border-[#202736] space-y-4">
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#1E2535]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#182030] border border-[#2B3A54] flex items-center justify-center text-[#3B82F6]">
                        <Keyboard size={21} strokeWidth={2.5} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#F8FAFC]">NumDeck 3.2.0</h3>
                        <span className="text-xs text-[#3B82F6] font-semibold">
                          Mechanical Key Sounds SFX • Themes, Smart HUD, Phone Link &amp; GoXLR Mixer
                        </span>
                      </div>
                    </div>

                    <LoadingSuccessButton
                      idleLabel="Copy Info"
                      successLabel="Copied"
                      idleWidth={102}
                      successWidth={94}
                      onAction={async () => {
                        await navigator.clipboard.writeText(
                          `NumDeck v3.2.0 | Theme: ${activeThemeId} | Keyboards: ${connectedKeyboards.length}`
                        );
                      }}
                    />
                  </div>

                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    NumDeck turns any standard numeric keypad into a fast Stream Deck-style macro controller with Smart HUD overlay, per-app GoXLR audio controls, two key layers, USB device separation, and Phone Link display over Wi-Fi.
                  </p>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div className="p-3 rounded-lg bg-[#0C0F17] border border-[#1E2535]">
                      <span className="text-[#64748B] block text-[11px] mb-0.5">Engine</span>
                      <span className="font-bold text-[#F1F5F9]">Native Windows &amp; Linux Hooks</span>
                    </div>
                    <div className="p-3 rounded-lg bg-[#0C0F17] border border-[#1E2535]">
                      <span className="text-[#64748B] block text-[11px] mb-0.5">Creator</span>
                      <span className="font-bold text-[#10B981]">Made by Naveen</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
