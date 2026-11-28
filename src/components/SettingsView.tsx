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
import { WeightWave } from './motion/WeightWave';
import { LoadingSuccessButton } from './motion/LoadingSuccessButton';
import { Button } from './ui/button';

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

type SettingsSection = 'general' | 'input' | 'appearance' | 'about';
type ThemeFilter = 'all' | 'dark' | 'dark-pastel' | 'pastel';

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
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [recordingHotkey, setRecordingHotkey] = useState(false);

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

  const navItems: Array<{
    id: SettingsSection;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
  }> = [
    { id: 'general', label: 'General', icon: Sliders },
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
                          Play a subtle click sound whenever you trigger a key.
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings.sound_feedback}
                      onChange={(enabled) => updateSetting('sound_feedback', enabled)}
                      ariaLabel="Key Press Click Sound"
                      accentColor="#65C991"
                    />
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
                        <h3 className="text-base font-bold text-[#F8FAFC]">NumDeck 3.1.1</h3>
                        <span className="text-xs text-[#3B82F6] font-semibold">
                          Studio UI Overhaul • Themes, Smart HUD, Phone Link &amp; GoXLR Mixer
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
                          `NumDeck v3.1.1 | Theme: ${activeThemeId} | Keyboards: ${connectedKeyboards.length}`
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
