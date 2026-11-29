import React, { useState, useEffect, useRef } from 'react';
import { 
  AppData, 
  EngineMode, 
  KeyAssignment, 
  ActionConfig, 
  CalibrationProfile, 
  Profile, 
  domEventToNumpadKeyId, 
  NavTab,
  KeyboardDeviceInfo,
  HudSettings,
  LinkSettings,
  LinkStatus
} from './types';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

// Components
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { NumpadDeck } from './components/NumpadDeck';
import { KeyInspector } from './components/KeyInspector';
import { HomeView } from './components/HomeView';
import { AudioMixerView } from './components/AudioMixerView';
import { HudAndLinkView } from './components/HudAndLinkView';
import { SettingsView } from './components/SettingsView';
import { CalibrationWizard } from './components/CalibrationWizard';
import { ActionModal } from './components/ActionModal';
import { ProfilesModal } from './components/ProfilesModal';
import { OnboardingModal } from './components/OnboardingModal';
import NotificationStack, { type StackNotification } from './components/ui/notification-stack';
import { LoaderOne } from './components/ui/loader';
import { applyTheme } from './themes';
import { playKeySfx, preloadActivePack } from './lib/keyboardSfx';
import { ShieldAlert, Keyboard, CheckCircle2, Layers, Power } from 'lucide-react';

const DEFAULT_HUD_SETTINGS: HudSettings = {
  mode: 'Peek',
  orientation: 'portrait',
  dock_position: 'bottom_right',
  opacity: 0.92,
  scale: 1.0,
  peek_duration_ms: 2200,
  click_through: false,
  show_volume_osd: true,
};

const DEFAULT_LINK_SETTINGS: LinkSettings = {
  enabled: false,
  port: 3789,
  require_pin: true,
  pin: '4829',
  allow_touch_trigger: true,
  orientation: 'auto',
};

const MOCK_DATA: AppData = {
  version: 1,
  settings: {
    deck_mode: false,
    active_profile_id: 'general',
    emergency_shortcut_enabled: true,
    sound_feedback: true,
    sfx_pack: 'thocky',
    sfx_volume: 45,
    sfx_pitch: 0,
    sfx_ui_clicks: true,
    run_at_startup: false,
    minimize_to_tray: false,
    hud: DEFAULT_HUD_SETTINGS,
    link: DEFAULT_LINK_SETTINGS,
    theme_id: 'midnight',
    keypad_density: 'cozy',
  },
  calibration: {
    signatures: {
      numpad_7: [{ vk_code: 103, scan_code: 71, is_extended: false }],
      numpad_8: [{ vk_code: 104, scan_code: 72, is_extended: false }],
      numpad_9: [{ vk_code: 105, scan_code: 73, is_extended: false }],
      numpad_enter: [{ vk_code: 13, scan_code: 28, is_extended: true }],
    },
    is_completed: true,
  },
  profiles: [
    {
      id: 'general',
      name: 'General',
      icon: 'LayoutGrid',
      keys: {
        numpad_numlock: { key_id: 'numpad_numlock', label: 'Deck Toggle', icon: 'Power', color: '#397BFF', action: { type: 'ToggleDeckMode' } },
        numpad_divide: { key_id: 'numpad_divide', label: 'Mute Audio', icon: 'VolumeX', color: '#EF4444', action: { type: 'SystemMedia', payload: { command: 'mute' } } },
        numpad_multiply: { key_id: 'numpad_multiply', label: 'Play / Pause', icon: 'PlayPause', color: '#10B981', action: { type: 'SystemMedia', payload: { command: 'play_pause' } } },
        numpad_subtract: { key_id: 'numpad_subtract', label: 'Volume Down', icon: 'Volume1', color: '#94A3B8', action: { type: 'SystemMedia', payload: { command: 'volume_down' } } },
        numpad_add: { key_id: 'numpad_add', label: 'Volume Up', icon: 'Volume2', color: '#3B82F6', action: { type: 'SystemMedia', payload: { command: 'volume_up' } } },
        numpad_7: { key_id: 'numpad_7', label: 'Chrome', icon: 'chrome', color: '#4285F4', action: { type: 'OpenPath', payload: { path: 'https://www.google.com' } } },
        numpad_8: { key_id: 'numpad_8', label: 'Calculator', icon: 'Calculator', color: '#E9B86A', action: { type: 'LaunchApp', payload: { path: 'calc.exe' } } },
        numpad_9: { key_id: 'numpad_9', label: 'Notepad', icon: 'notepad', color: '#0078D7', action: { type: 'LaunchApp', payload: { path: 'notepad.exe' } } },
        numpad_4: { key_id: 'numpad_4', label: 'Prev Track', icon: 'SkipBack', color: '#94A3B8', action: { type: 'SystemMedia', payload: { command: 'prev_track' } } },
        numpad_5: { key_id: 'numpad_5', label: 'Explorer', icon: 'explorer', color: '#FFA000', action: { type: 'LaunchApp', payload: { path: 'explorer.exe' } } },
        numpad_6: { key_id: 'numpad_6', label: 'Next Track', icon: 'SkipForward', color: '#94A3B8', action: { type: 'SystemMedia', payload: { command: 'next_track' } } },
        numpad_1: { key_id: 'numpad_1', label: 'Screenshot', icon: 'Camera', color: '#3B82F6', action: { type: 'Hotkey', payload: { modifiers: ['win', 'shift'], key: 'S' } } },
        numpad_2: { key_id: 'numpad_2', label: 'Task Manager', icon: 'Activity', color: '#EF4444', action: { type: 'Hotkey', payload: { modifiers: ['ctrl', 'shift'], key: 'ESCAPE' } } },
        numpad_3: { key_id: 'numpad_3', label: 'Lock PC', icon: 'Lock', color: '#64748B', action: { type: 'Hotkey', payload: { modifiers: ['win'], key: 'L' } } },
        numpad_0: { key_id: 'numpad_0', label: 'Paste Template', icon: 'Clipboard', color: '#10B981', action: { type: 'TypeText', payload: { text: 'Support Template' } } },
        numpad_decimal: { key_id: 'numpad_decimal', label: 'Settings', icon: 'Settings', color: '#94A3B8', action: { type: 'Hotkey', payload: { modifiers: ['win'], key: 'I' } } },
        numpad_enter: { key_id: 'numpad_enter', label: 'Terminal', icon: 'terminal', color: '#4EC9B0', action: { type: 'LaunchApp', payload: { path: 'wt.exe' } } },
      },
      folders: [],
    },
    {
      id: 'gaming',
      name: 'Gaming',
      icon: 'Gamepad2',
      keys: {
        numpad_7: { key_id: 'numpad_7', label: 'Discord', icon: 'discord', color: '#5865F2', action: { type: 'OpenPath', payload: { path: 'discord://' } } },
        numpad_8: { key_id: 'numpad_8', label: 'Steam', icon: 'steam', color: '#1999D4', action: { type: 'OpenPath', payload: { path: 'steam://open/main' } } },
        numpad_9: { key_id: 'numpad_9', label: 'OBS Studio', icon: 'obs', color: '#94A3B8', action: { type: 'LaunchApp', payload: { path: 'obs64.exe' } } },
        numpad_4: { key_id: 'numpad_4', label: 'Spotify', icon: 'spotify', color: '#1DB954', action: { type: 'OpenPath', payload: { path: 'spotify:' } } },
      },
      folders: [],
    },
    {
      id: 'coding',
      name: 'Coding',
      icon: 'Code',
      keys: {
        numpad_7: { key_id: 'numpad_7', label: 'VS Code', icon: 'vscode', color: '#007ACC', action: { type: 'LaunchApp', payload: { path: 'code' } } },
        numpad_8: { key_id: 'numpad_8', label: 'Terminal', icon: 'terminal', color: '#4EC9B0', action: { type: 'LaunchApp', payload: { path: 'wt.exe' } } },
        numpad_9: { key_id: 'numpad_9', label: 'Visual Studio', icon: 'visualstudio', color: '#865FC5', action: { type: 'LaunchApp', payload: { path: 'devenv.exe' } } },
        numpad_5: { key_id: 'numpad_5', label: 'Firefox Dev', icon: 'firefox', color: '#FF7139', action: { type: 'OpenPath', payload: { path: 'https://localhost:3000' } } },
      },
      folders: [],
    },
    {
      id: 'editing',
      name: 'Editing',
      icon: 'Film',
      keys: {
        numpad_7: { key_id: 'numpad_7', label: 'Photoshop', icon: 'photoshop', color: '#31A8FF', action: { type: 'LaunchApp', payload: { path: 'Photoshop.exe' } } },
        numpad_8: { key_id: 'numpad_8', label: 'Premiere', icon: 'premiere', color: '#EA77FF', action: { type: 'LaunchApp', payload: { path: 'Adobe Premiere Pro.exe' } } },
        numpad_9: { key_id: 'numpad_9', label: 'Blender', icon: 'blender', color: '#EA7600', action: { type: 'LaunchApp', payload: { path: 'blender.exe' } } },
        numpad_5: { key_id: 'numpad_5', label: 'VLC Player', icon: 'vlc', color: '#FF7800', action: { type: 'LaunchApp', payload: { path: 'vlc.exe' } } },
      },
      folders: [],
    },
    {
      id: 'streaming',
      name: 'Streaming',
      icon: 'Tv',
      app_association: 'obs64.exe',
      keys: {
        numpad_7: { key_id: 'numpad_7', label: 'OBS Studio', icon: 'obs', color: '#94A3B8', action: { type: 'LaunchApp', payload: { path: 'obs64.exe' } } },
        numpad_8: { key_id: 'numpad_8', label: 'Discord', icon: 'discord', color: '#5865F2', action: { type: 'OpenPath', payload: { path: 'discord://' } } },
        numpad_9: { key_id: 'numpad_9', label: 'Spotify', icon: 'spotify', color: '#1DB954', action: { type: 'OpenPath', payload: { path: 'spotify:' } } },
      },
      folders: [],
    },
    {
      id: 'productivity',
      name: 'Productivity',
      icon: 'Briefcase',
      app_association: 'excel.exe',
      keys: {
        numpad_7: { key_id: 'numpad_7', label: 'Excel', icon: 'excel', color: '#107C41', action: { type: 'LaunchApp', payload: { path: 'excel.exe' } } },
        numpad_8: { key_id: 'numpad_8', label: 'Word', icon: 'word', color: '#185ABD', action: { type: 'LaunchApp', payload: { path: 'winword.exe' } } },
        numpad_9: { key_id: 'numpad_9', label: 'Teams', icon: 'teams', color: '#6264A7', action: { type: 'OpenPath', payload: { path: 'msteams:' } } },
        numpad_4: { key_id: 'numpad_4', label: 'Calculator', icon: 'Calculator', color: '#E9B86A', action: { type: 'LaunchApp', payload: { path: 'calc.exe' } } },
        numpad_5: { key_id: 'numpad_5', label: 'Paste Template', icon: 'Clipboard', color: '#10B981', action: { type: 'TypeText', payload: { text: 'Regards,\nNaveen' } } },
        numpad_6: { key_id: 'numpad_6', label: 'Mute Audio', icon: 'VolumeX', color: '#EF4444', action: { type: 'SystemMedia', payload: { command: 'mute' } } },
        numpad_1: { key_id: 'numpad_1', label: 'Screenshot', icon: 'Camera', color: '#3B82F6', action: { type: 'Hotkey', payload: { modifiers: ['win', 'shift'], key: 'S' } } },
        numpad_2: { key_id: 'numpad_2', label: 'Task Manager', icon: 'Activity', color: '#EF4444', action: { type: 'Hotkey', payload: { modifiers: ['ctrl', 'shift'], key: 'ESCAPE' } } },
        numpad_3: { key_id: 'numpad_3', label: 'Lock PC', icon: 'Lock', color: '#64748B', action: { type: 'Hotkey', payload: { modifiers: ['win'], key: 'L' } } },
      },
      folders: [],
    },
  ],
};

export const App: React.FC = () => {
  const [appData, setAppData] = useState<AppData | null>(null);
  const [isDeckMode, setIsDeckMode] = useState(false);
  const [numLockOn, setNumLockOn] = useState(true);
  const [currentTab, setCurrentTab] = useState<NavTab>('deck');
  const [selectedKeyId, setSelectedKeyId] = useState<string | null>('numpad_7');
  const [activeTriggeredKeyId, setActiveTriggeredKeyId] = useState<string | null>(null);
  const [connectedKeyboards, setConnectedKeyboards] = useState<KeyboardDeviceInfo[]>([]);
  const [isDetectingKeyboard, setIsDetectingKeyboard] = useState<boolean>(false);
  const [activeLayer, setActiveLayer] = useState<number>(0);
  const [isTargetDeviceConnected, setIsTargetDeviceConnected] = useState<boolean>(true);
  const [linkStatus, setLinkStatus] = useState<LinkStatus | null>(null);

  // Modals & Live Feeds
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isProfilesModalOpen, setIsProfilesModalOpen] = useState(false);
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [notifications, setNotifications] = useState<StackNotification[]>([]);
  const [recentTriggers, setRecentTriggers] = useState<Array<{ id: string; keyId: string; label: string; time: string }>>([]);
  const [copiedAssignment, setCopiedAssignment] = useState<Omit<KeyAssignment, 'key_id'> | null>(null);

  const pushNotification = (app: string, title: string, body: string, icon?: React.ReactNode) => {
    const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotifications((prev) => [
      {
        id,
        app,
        title,
        body,
        time,
        icon: icon || (
          <span className="flex size-7 items-center justify-center rounded-lg bg-[#182030] border border-[#2B3A54] text-[#397BFF]">
            <Power className="size-3.5" />
          </span>
        ),
      },
      ...prev.slice(0, 5),
    ]);
  };

  const refreshConnectedKeyboards = async () => {
    try {
      const kbs = await invoke<KeyboardDeviceInfo[]>('get_connected_keyboards');
      setConnectedKeyboards(kbs);
    } catch (err) {
      console.warn('Failed to get connected keyboards:', err);
    }
  };

  const handleStartDetectingKeyboard = async () => {
    setIsDetectingKeyboard(true);
    try {
      await invoke('start_detecting_keyboard');
    } catch (err) {
      console.error('Failed to start detecting keyboard:', err);
      setIsDetectingKeyboard(false);
    }
  };

  const handleStopDetectingKeyboard = async () => {
    setIsDetectingKeyboard(false);
    try {
      await invoke('stop_detecting_keyboard');
    } catch (err) {
      console.error('Failed to stop detecting keyboard:', err);
    }
  };

  // 1. Initial Load from Tauri Backend
  useEffect(() => {
    const init = async () => {
      try {
        const data = await invoke<AppData>('get_initial_data');
        setAppData(data);
        setIsDeckMode(data.settings.deck_mode);

        const nlState = await invoke<boolean>('get_numlock_state');
        setNumLockOn(nlState);

        const currentLayer = await invoke<number>('get_active_layer').catch(() => data.settings.active_layer || 0);
        setActiveLayer(currentLayer);

        invoke<LinkStatus>('get_link_status').then(setLinkStatus).catch(() => {});

        await refreshConnectedKeyboards();

        // Show onboarding only if never seen / completed
        if (!data.calibration?.is_completed) {
          setIsOnboardingOpen(true);
        }
      } catch (err) {
        console.warn('Tauri IPC not detected (Browser Preview mode): using fallback state', err);
        setAppData(MOCK_DATA);
        setIsDeckMode(false);
        setNumLockOn(true);
      }
    };

    init();
  }, []);

  // 2. Setup Tauri Backend Event Listeners
  useEffect(() => {
    let unlistenMode: (() => void) | undefined;
    let unlistenTriggered: (() => void) | undefined;
    let unlistenProfile: (() => void) | undefined;
    let unlistenRequestProfile: (() => void) | undefined;
    let unlistenFolder: (() => void) | undefined;
    let unlistenEmergency: (() => void) | undefined;
    let unlistenProfilesUpdated: (() => void) | undefined;
    let unlistenKeyboardDetected: (() => void) | undefined;
    let unlistenLayerChanged: (() => void) | undefined;
    let unlistenDevicesChanged: (() => void) | undefined;
    let unlistenTargetStatus: (() => void) | undefined;
    let unlistenHudChanged: (() => void) | undefined;
    let unlistenLinkStatus: (() => void) | undefined;

    const setupListeners = async () => {
      unlistenMode = await listen<boolean>('deck-mode-changed', (e) => {
        setIsDeckMode(e.payload);
        pushNotification(
          'Mode',
          e.payload ? 'Deck Mode Activated' : 'Normal Mode Restored',
          e.payload
            ? 'Numpad keys are now executing mapped actions.'
            : 'Physical numpad restored to standard number input.',
          <span className={`flex size-7 items-center justify-center rounded-lg border ${e.payload ? 'bg-[#397BFF]/20 border-[#397BFF]/40 text-[#397BFF]' : 'bg-[#191E28] border-[#252C39] text-[#929CAC]'}`}>
            <Power className="size-3.5" />
          </span>
        );
      });

      unlistenTriggered = await listen<string>('deck-key-triggered', (e) => {
        const keyId = e.payload;
        setActiveTriggeredKeyId(keyId);
        setTimeout(() => setActiveTriggeredKeyId(null), 250);

        setRecentTriggers((prev) => [
          {
            id: `trig_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            keyId,
            label: keyId.replace('numpad_', 'Numpad '),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          },
          ...prev.slice(0, 9),
        ]);

        // Sound feedback (reads live settingsRef so newly selected switch/volume applies immediately)
        playKeySfx(settingsRef.current, keyId);
      });

      unlistenProfile = await listen<string>('profile-switched', (e) => {
        if (appData) {
          const target = appData.profiles.find((p) => p.id === e.payload);
          setAppData({
            ...appData,
            settings: { ...appData.settings, active_profile_id: e.payload },
          });
          if (target) {
            pushNotification(
              'Profile',
              `Switched to ${target.name}`,
              target.app_association ? `Matched active app (${target.app_association})` : 'Active profile changed',
              <span className="flex size-7 items-center justify-center rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-[#8B5CF6]">
                <Layers className="size-3.5" />
              </span>
            );
          }
        }
      });

      unlistenRequestProfile = await listen<string>('request-switch-profile', (e) => {
        handleSelectProfile(e.payload);
      });

      unlistenLayerChanged = await listen<number>('layer-changed', (e) => {
        setActiveLayer(e.payload);
      });

      unlistenDevicesChanged = await listen<KeyboardDeviceInfo[]>('keyboard-devices-changed', (e) => {
        setConnectedKeyboards(e.payload);
      });

      unlistenTargetStatus = await listen<boolean>('target-device-status', (e) => {
        setIsTargetDeviceConnected(e.payload);
      });

      unlistenHudChanged = await listen<HudSettings>('hud-settings-changed', (e) => {
        setAppData((prev) =>
          prev ? { ...prev, settings: { ...prev.settings, hud: e.payload } } : prev
        );
      });

      unlistenLinkStatus = await listen<LinkStatus>('link-status-changed', (e) => {
        setLinkStatus(e.payload);
      });

      unlistenFolder = await listen<string | undefined>('folder-changed', (e) => {
        if (appData) {
          setAppData({
            ...appData,
            settings: { ...appData.settings, active_folder_id: e.payload },
          });
        }
      });

      unlistenEmergency = await listen('emergency-reset', () => {
        setIsDeckMode(false);
        pushNotification(
          'Safety',
          'Emergency Disarm Triggered',
          'Triple-Escape deactivated Deck Mode cleanly.',
          <span className="flex size-7 items-center justify-center rounded-lg bg-[#ED7777]/20 border border-[#ED7777]/40 text-[#ED7777]">
            <ShieldAlert className="size-3.5" />
          </span>
        );
      });

      unlistenProfilesUpdated = await listen<Profile[]>('profiles-updated', (e) => {
        if (appData) {
          setAppData({
            ...appData,
            profiles: e.payload,
          });
        }
      });

      unlistenKeyboardDetected = await listen<KeyboardDeviceInfo>('keyboard-device-detected', (e) => {
        const detected = e.payload;
        setIsDetectingKeyboard(false);
        setAppData((prev) => {
          if (!prev) return prev;
          const updated = {
            ...prev,
            settings: { ...prev.settings, target_keyboard_device: detected.id },
          };
          invoke('save_settings', { settings: updated.settings });
          return updated;
        });
        pushNotification(
          'Hardware',
          'Target Keypad Isolated',
          `Bound physical intercept to ${detected.name}`,
          <span className="flex size-7 items-center justify-center rounded-lg bg-[#65C991]/20 border border-[#65C991]/40 text-[#65C991]">
            <Keyboard className="size-3.5" />
          </span>
        );
      });
    };

    setupListeners();

    // Periodic NumLock check (every 1 second)
    const interval = setInterval(async () => {
      try {
        const nl = await invoke<boolean>('get_numlock_state');
        setNumLockOn(nl);
      } catch (_) {}
    }, 1000);

    return () => {
      if (unlistenMode) unlistenMode();
      if (unlistenTriggered) unlistenTriggered();
      if (unlistenProfile) unlistenProfile();
      if (unlistenRequestProfile) unlistenRequestProfile();
      if (unlistenLayerChanged) unlistenLayerChanged();
      if (unlistenDevicesChanged) unlistenDevicesChanged();
      if (unlistenTargetStatus) unlistenTargetStatus();
      if (unlistenHudChanged) unlistenHudChanged();
      if (unlistenLinkStatus) unlistenLinkStatus();
      if (unlistenFolder) unlistenFolder();
      if (unlistenEmergency) unlistenEmergency();
      if (unlistenProfilesUpdated) unlistenProfilesUpdated();
      if (unlistenKeyboardDetected) unlistenKeyboardDetected();
      clearInterval(interval);
    };
  }, [appData]);

  // Synchronized ref for capture-phase listener
  const isDeckModeRef = useRef(isDeckMode);
  useEffect(() => {
    isDeckModeRef.current = isDeckMode;
  }, [isDeckMode]);

  // Global capture-phase keyboard interceptor
  // Guarantees zero button focus movement and instant action execution when NUMPAD DECK is focused
  useEffect(() => {
    const handleKeyDownCapture = (e: KeyboardEvent) => {
      if (isDeckModeRef.current) {
        const keyId = domEventToNumpadKeyId(e);
        if (keyId) {
          // Strictly prevent browser spatial navigation / button focus jumping
          e.preventDefault();
          e.stopPropagation();

          // Defocus active element so focus never sticks
          if (document.activeElement && (document.activeElement as HTMLElement).blur) {
            (document.activeElement as HTMLElement).blur();
          }

          // Trigger action via backend
          invoke('trigger_deck_key', { keyId }).catch(console.error);
        }
      }
    };

    const handleKeyUpCapture = (e: KeyboardEvent) => {
      if (isDeckModeRef.current) {
        const keyId = domEventToNumpadKeyId(e);
        if (keyId) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDownCapture, { capture: true });
    window.addEventListener('keyup', handleKeyUpCapture, { capture: true });

    return () => {
      window.removeEventListener('keydown', handleKeyDownCapture, { capture: true });
      window.removeEventListener('keyup', handleKeyUpCapture, { capture: true });
    };
  }, []);

  // Keep live settings accessible inside mount-time event listeners & pre-warm cached SFX
  const settingsRef = useRef(appData?.settings);
  useEffect(() => {
    settingsRef.current = appData?.settings;
  }, [appData?.settings]);

  useEffect(() => {
    if (appData?.settings) {
      void preloadActivePack(appData.settings);
    }
  }, [appData?.settings?.sfx_pack]);

  // Deck Mode toggle
  const handleToggleDeckMode = async () => {
    const nextMode: EngineMode = isDeckMode ? 'Normal' : 'Deck';
    try {
      await invoke('set_engine_mode', { mode: nextMode });
      setIsDeckMode(!isDeckMode);
      if (appData) {
        const updated = {
          ...appData,
          settings: { ...appData.settings, deck_mode: !isDeckMode },
        };
        setAppData(updated);
        await invoke('save_settings', { settings: updated.settings });
      }
    } catch (err) {
      console.error('Failed to toggle deck mode:', err);
    }
  };

  // Select profile
  const handleSelectProfile = async (profileId: string) => {
    try {
      await invoke('set_active_profile', { profileId });
      if (appData) {
        setAppData({
          ...appData,
          settings: { ...appData.settings, active_profile_id: profileId, active_folder_id: undefined },
        });
      }
    } catch (err) {
      console.error('Failed to switch profile:', err);
    }
  };

  // Save updated profiles
  const handleSaveProfiles = async (newProfiles: Profile[]) => {
    if (!appData) return;
    try {
      await invoke('save_profiles', { profiles: newProfiles });
      setAppData({ ...appData, profiles: newProfiles });
    } catch (err) {
      console.error('Failed to save profiles:', err);
    }
  };

  // Switch active layer (Layer A = 0, Layer B = 1)
  const handleSwitchLayer = async (layer: number) => {
    setActiveLayer(layer);
    try {
      await invoke('set_active_layer', { layer });
    } catch (err) {
      console.warn('Failed to set active layer in backend:', err);
    }
  };

  // Save key assignment
  const handleSaveKeyAssignment = async (assignment: KeyAssignment) => {
    if (!appData) return;
    const activeProf = appData.profiles.find((p) => p.id === appData.settings.active_profile_id);
    if (!activeProf) return;

    let updatedProfiles: Profile[];
    if (activeLayer === 1) {
      const updatedLayerB = { ...(activeProf.layer_b_keys || {}), [assignment.key_id]: assignment };
      updatedProfiles = appData.profiles.map((p) =>
        p.id === activeProf.id ? { ...p, layer_b_keys: updatedLayerB } : p
      );
    } else {
      const updatedKeys = { ...activeProf.keys, [assignment.key_id]: assignment };
      updatedProfiles = appData.profiles.map((p) =>
        p.id === activeProf.id ? { ...p, keys: updatedKeys } : p
      );
    }

    await handleSaveProfiles(updatedProfiles);
    pushNotification('Deck', 'Key Saved', `Saved "${assignment.label}" on ${assignment.key_id.replace('numpad_', 'Numpad ')}`);
    window.setTimeout(() => setIsActionModalOpen(false), 650);
  };

  // Remove key assignment
  const handleRemoveKeyAssignment = async () => {
    if (!appData || !selectedKeyId) return;
    const activeProf = appData.profiles.find((p) => p.id === appData.settings.active_profile_id);
    if (!activeProf) return;

    let updatedProfiles: Profile[];
    if (activeLayer === 1) {
      const updatedLayerB = { ...(activeProf.layer_b_keys || {}) };
      delete updatedLayerB[selectedKeyId];
      updatedProfiles = appData.profiles.map((p) =>
        p.id === activeProf.id ? { ...p, layer_b_keys: updatedLayerB } : p
      );
    } else {
      const updatedKeys = { ...activeProf.keys };
      delete updatedKeys[selectedKeyId];
      updatedProfiles = appData.profiles.map((p) =>
        p.id === activeProf.id ? { ...p, keys: updatedKeys } : p
      );
    }

    await handleSaveProfiles(updatedProfiles);
  };

  // Test action immediately
  const handleTestAction = async (action: ActionConfig) => {
    try {
      await invoke('test_action', { action });
      pushNotification(
        'Action',
        'Action Executed',
        `Triggered ${action.type} cleanly`,
        <span className="flex size-7 items-center justify-center rounded-lg bg-[#65C991]/20 border border-[#65C991]/40 text-[#65C991]">
          <CheckCircle2 className="size-3.5" />
        </span>
      );
    } catch (err) {
      console.error('Action execution failed:', err);
      pushNotification(
        'Action',
        'Action Failed',
        String(err),
        <span className="flex size-7 items-center justify-center rounded-lg bg-[#ED7777]/20 border border-[#ED7777]/40 text-[#ED7777]">
          <ShieldAlert className="size-3.5" />
        </span>
      );
    }
  };

  // Save calibration
  const handleSaveCalibration = async (newCal: CalibrationProfile) => {
    if (!appData) return;
    try {
      await invoke('save_calibration', { calibration: newCal });
      setAppData({ ...appData, calibration: newCal });
      pushNotification(
        'Hardware',
        'Calibration Saved',
        'Physical key signatures updated.',
        <span className="flex size-7 items-center justify-center rounded-lg bg-[#65C991]/20 border border-[#65C991]/40 text-[#65C991]">
          <CheckCircle2 className="size-3.5" />
        </span>
      );
      window.setTimeout(() => setIsCalibrationOpen(false), 650);
    } catch (err) {
      console.error('Failed to save calibration:', err);
    }
  };

  // Reset calibration
  const handleResetCalibration = async () => {
    try {
      const def = await invoke<CalibrationProfile>('reset_calibration_to_default');
      if (appData) {
        setAppData({ ...appData, calibration: def });
      }
      setIsCalibrationOpen(false);
      pushNotification('Hardware', 'Calibration Reset', 'Restored factory default key signatures.');
    } catch (err) {
      console.error('Failed to reset calibration:', err);
    }
  };

  useEffect(() => {
    applyTheme(appData?.settings.theme_id, appData?.settings.keypad_density || 'cozy');
  }, [appData?.settings.theme_id, appData?.settings.keypad_density]);

  if (!appData) {
    return (
      <div className="h-screen w-screen bg-[#08090C] flex flex-col items-center justify-center text-[#F4F6FA] select-none gap-4">
        <LoaderOne />
        <span className="text-xs font-semibold text-[#94A3B8]">Loading NumDeck...</span>
      </div>
    );
  }

  const currentProfile =
    appData.profiles.find((p) => p.id === appData.settings.active_profile_id) || appData.profiles[0];
  const currentAssignments = activeLayer === 1
    ? (currentProfile?.layer_b_keys || {})
    : (currentProfile?.keys || {});
  const selectedAssignment = selectedKeyId ? currentAssignments[selectedKeyId] : undefined;

  const handleCopyAction = () => {
    if (selectedAssignment && selectedAssignment.action) {
      setCopiedAssignment({
        label: selectedAssignment.label,
        icon: selectedAssignment.icon,
        color: selectedAssignment.color,
        action: selectedAssignment.action,
      });
      pushNotification('Deck', 'Action Copied', `Copied "${selectedAssignment.label}" to clipboard`);
    }
  };

  const handlePasteAction = () => {
    if (copiedAssignment && selectedKeyId) {
      handleSaveKeyAssignment({
        key_id: selectedKeyId,
        ...copiedAssignment,
      });
      pushNotification('Deck', 'Action Pasted', `Applied "${copiedAssignment.label}" to selected key`);
    }
  };

  return (
    <div className="flex h-screen w-screen bg-[#08090C] text-[#F1F5F9] overflow-hidden select-none">
      {/* Stream Deck Navigation Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => setCurrentTab(tab)}
        isDeckMode={isDeckMode}
        onToggleDeckMode={handleToggleDeckMode}
        activeProfileName={currentProfile?.name || 'General'}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {currentTab === 'home' && (
          <HomeView
            isDeckMode={isDeckMode}
            numLockOn={numLockOn}
            activeProfile={currentProfile}
            profiles={appData.profiles}
            onSelectProfile={handleSelectProfile}
            onNavigateToDeck={() => setCurrentTab('deck')}
            onNavigateToSettings={() => setCurrentTab('settings')}
            onNavigateToMixer={() => setCurrentTab('mixer')}
            onNavigateToHud={() => setCurrentTab('hud')}
            onOpenCalibration={() => setIsCalibrationOpen(true)}
            connectedKeyboards={connectedKeyboards}
            hudMode={appData.settings.hud?.mode || 'Peek'}
            linkRunning={!!linkStatus?.running}
          />
        )}

        {currentTab === 'mixer' && (
          <AudioMixerView
            profiles={appData.profiles}
            activeProfileId={appData.settings.active_profile_id}
            onSaveProfiles={handleSaveProfiles}
            onSelectProfile={handleSelectProfile}
            onSwitchLayer={handleSwitchLayer}
          />
        )}

        {currentTab === 'hud' && (
          <HudAndLinkView
            hudSettings={appData.settings.hud || DEFAULT_HUD_SETTINGS}
            linkSettings={appData.settings.link || DEFAULT_LINK_SETTINGS}
            onUpdateHudSettings={async (hud) => {
              setAppData({ ...appData, settings: { ...appData.settings, hud } });
              await invoke('set_hud_settings', { hud });
            }}
            onUpdateLinkSettings={async (link) => {
              setAppData({ ...appData, settings: { ...appData.settings, link } });
              const status = await invoke<LinkStatus>('set_link_settings', { link });
              setLinkStatus(status);
              return status;
            }}
          />
        )}

        {currentTab === 'deck' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Top Bar for Deck Workspace */}
            <TopBar
              profiles={appData.profiles}
              activeProfileId={appData.settings.active_profile_id}
              onSelectProfile={handleSelectProfile}
              onManageProfiles={() => setIsProfilesModalOpen(true)}
              activeFolderId={appData.settings.active_folder_id}
              onNavigateBack={() => {
                setAppData({
                  ...appData,
                  settings: { ...appData.settings, active_folder_id: undefined },
                });
              }}
              targetKeyboardDevice={appData.settings.target_keyboard_device}
              connectedKeyboards={connectedKeyboards}
              isTargetConnected={isTargetDeviceConnected}
              onJumpToKey={(kId, layerIdx) => {
                setCurrentTab('deck');
                if (layerIdx !== activeLayer) void handleSwitchLayer(layerIdx);
                setSelectedKeyId(kId);
              }}
              assignments={currentAssignments}
              layerAAssignments={currentProfile?.keys || {}}
              layerBAssignments={currentProfile?.layer_b_keys || {}}
              recentTriggers={recentTriggers}
              numLockOn={numLockOn}
              isCalibrated={!!appData.calibration?.is_completed}
              onOpenCalibration={() => setIsCalibrationOpen(true)}
            />

            {/* Deck Surface & Property Inspector */}
            <div className="flex-1 flex h-[calc(100vh-3.5rem)] overflow-hidden">
              <NumpadDeck
                assignments={currentAssignments}
                selectedKeyId={selectedKeyId}
                onSelectKey={(kId) => {
                  setSelectedKeyId(kId);
                  if (appData.settings.sfx_ui_clicks ?? true) {
                    playKeySfx(appData.settings, kId);
                  }
                }}
                activeTriggeredKeyId={activeTriggeredKeyId}
                isDeckMode={isDeckMode}
                profileName={currentProfile?.name || 'General'}
                activeLayer={activeLayer}
                onSwitchLayer={handleSwitchLayer}
              />

              <KeyInspector
                selectedKeyId={selectedKeyId}
                assignment={selectedAssignment}
                copiedAssignment={copiedAssignment}
                onCopyAction={handleCopyAction}
                onPasteAction={handlePasteAction}
                onEditAction={() => setIsActionModalOpen(true)}
                onRemoveAction={handleRemoveKeyAssignment}
                onTestAction={handleTestAction}
                onQuickAssign={handleSaveKeyAssignment}
              />
            </div>
          </div>
        )}

        {currentTab === 'settings' && (
          <SettingsView
            settings={appData.settings}
            onUpdateSettings={async (updated) => {
              setAppData({ ...appData, settings: updated });
              try {
                await invoke('save_settings', { settings: updated });
              } catch (_) {}
            }}
            calibration={appData.calibration}
            numLockOn={numLockOn}
            onOpenCalibration={() => setIsCalibrationOpen(true)}
            onResetCalibration={handleResetCalibration}
            connectedKeyboards={connectedKeyboards}
            onRefreshKeyboards={refreshConnectedKeyboards}
            isDetectingKeyboard={isDetectingKeyboard}
            onStartDetectingKeyboard={handleStartDetectingKeyboard}
            onStopDetectingKeyboard={handleStopDetectingKeyboard}
            onTestEmergencyDisarm={async () => {
              try {
                await invoke('set_engine_mode', { mode: 'Normal' });
                setIsDeckMode(false);
                pushNotification(
                  'Safety',
                  'Test Disarm Triggered',
                  'Emergency reset verified cleanly.',
                  <span className="flex size-7 items-center justify-center rounded-lg bg-[#ED7777]/20 border border-[#ED7777]/40 text-[#ED7777]">
                    <ShieldAlert className="size-3.5" />
                  </span>
                );
              } catch (e) {
                console.error(e);
              }
            }}
            isTargetConnected={isTargetDeviceConnected}
          />
        )}
      </div>

      {/* Kokonut UI Notification Stack — Live App Event Feed */}
      {notifications.length > 0 && (
        <div className="fixed bottom-4 right-4 z-40">
          <NotificationStack
            notifications={notifications}
            onDismiss={(id) =>
              setNotifications((prev) => prev.filter((item) => item.id !== id))
            }
            onClearAll={() => setNotifications([])}
          />
        </div>
      )}

      {/* Action Configuration Modal */}
      {isActionModalOpen && selectedKeyId && (
        <ActionModal
          keyId={selectedKeyId}
          initialAssignment={selectedAssignment}
          profiles={appData.profiles}
          onSave={handleSaveKeyAssignment}
          onCancel={() => setIsActionModalOpen(false)}
          onTest={handleTestAction}
        />
      )}

      {/* Profiles Management Modal */}
      {isProfilesModalOpen && (
        <ProfilesModal
          profiles={appData.profiles}
          activeProfileId={appData.settings.active_profile_id}
          onSelectProfile={(pId) => {
            handleSelectProfile(pId);
            setIsProfilesModalOpen(false);
          }}
          onSaveProfiles={handleSaveProfiles}
          onClose={() => setIsProfilesModalOpen(false)}
        />
      )}

      {/* Calibration Wizard Modal */}
      {isCalibrationOpen && (
        <CalibrationWizard
          initialCalibration={appData.calibration}
          numLockOn={numLockOn}
          isDeckMode={isDeckMode}
          onSave={handleSaveCalibration}
          onCancel={() => setIsCalibrationOpen(false)}
          onResetDefaults={handleResetCalibration}
        />
      )}

      {/* Onboarding Flow */}
      {isOnboardingOpen && (
        <OnboardingModal
          onStartCalibration={() => {
            setIsOnboardingOpen(false);
            setIsCalibrationOpen(true);
          }}
          onDismiss={() => setIsOnboardingOpen(false)}
        />
      )}
    </div>
  );
};
