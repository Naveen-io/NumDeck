import { KeyAssignment } from '../types';

export interface MixerPresetTemplate {
  id: string;
  name: string;
  tagline: string;
  summary: string;
  apps: Array<{ icon: string; label: string; keys: string }>;
  buildKeys: () => Record<string, KeyAssignment>;
}

export interface PreloadedAudioApp {
  id: string;
  target: string;
  exe_name: string;
  display_name: string;
  icon: string;
  color: string;
  category: 'Music' | 'Voice' | 'Browser' | 'Stream' | 'Game';
  hint: string;
}

export const PRELOADED_AUDIO_APPS: PreloadedAudioApp[] = [
  {
    id: 'preset-spotify',
    target: 'spotify.exe',
    exe_name: 'spotify.exe',
    display_name: 'Spotify',
    icon: 'spotify',
    color: '#1ED760',
    category: 'Music',
    hint: 'Music player volume & mute',
  },
  {
    id: 'preset-discord',
    target: 'discord.exe',
    exe_name: 'discord.exe',
    display_name: 'Discord',
    icon: 'discord',
    color: '#5865F2',
    category: 'Voice',
    hint: 'Voice chat & call volume',
  },
  {
    id: 'preset-chrome',
    target: 'chrome.exe',
    exe_name: 'chrome.exe',
    display_name: 'Google Chrome',
    icon: 'chrome',
    color: '#4285F4',
    category: 'Browser',
    hint: 'Browser tabs & videos',
  },
  {
    id: 'preset-edge',
    target: 'msedge.exe',
    exe_name: 'msedge.exe',
    display_name: 'Microsoft Edge',
    icon: 'edge',
    color: '#0EA5E9',
    category: 'Browser',
    hint: 'Web streams & tabs',
  },
  {
    id: 'preset-obs',
    target: 'obs64.exe',
    exe_name: 'obs64.exe',
    display_name: 'OBS Studio',
    icon: 'obs',
    color: '#94A3B8',
    category: 'Stream',
    hint: 'Stream recording audio',
  },
  {
    id: 'preset-vlc',
    target: 'vlc.exe',
    exe_name: 'vlc.exe',
    display_name: 'VLC Media Player',
    icon: 'vlc',
    color: '#FF8800',
    category: 'Music',
    hint: 'Local video & media playback',
  },
  {
    id: 'preset-firefox',
    target: 'firefox.exe',
    exe_name: 'firefox.exe',
    display_name: 'Firefox',
    icon: 'firefox',
    color: '#FF7139',
    category: 'Browser',
    hint: 'Browser media volume',
  },
  {
    id: 'preset-teams',
    target: 'ms-teams.exe',
    exe_name: 'ms-teams.exe',
    display_name: 'Microsoft Teams',
    icon: 'teams',
    color: '#6264A7',
    category: 'Voice',
    hint: 'Work meetings & calls',
  },
];

const volKey = (
  key_id: string,
  label: string,
  icon: string,
  color: string,
  target: string,
  operation: 'volume_up' | 'volume_down' | 'mute_toggle',
  amount = 0.05
): KeyAssignment => ({
  key_id,
  label,
  icon,
  color,
  action: { type: 'AppVolume', payload: { target, operation, amount } },
});

export const MIXER_PRESET_TEMPLATES: MixerPresetTemplate[] = [
  {
    id: 'streamer-classic',
    name: 'Streamer & Gamer',
    tagline: 'Spotify • Discord • Active Game • Master & Mic',
    summary: 'Classic 3-column Virtual GoXLR desk: Music on col 1, Discord on col 2, Active Game on col 3.',
    apps: [
      { icon: 'spotify', label: 'Spotify', keys: '7 / 4 / 1' },
      { icon: 'discord', label: 'Discord', keys: '8 / 5 / 2' },
      { icon: 'Activity', label: 'Active Game', keys: '9 / 6 / 3' },
      { icon: 'MicOff', label: 'Mic Mute', keys: '0' },
    ],
    buildKeys: () => ({
      numpad_numlock: { key_id: 'numpad_numlock', label: 'Deck Toggle', icon: 'Power', color: '#397BFF', action: { type: 'ToggleDeckMode' } },
      numpad_divide: { key_id: 'numpad_divide', label: 'Play/Pause', icon: 'PlayPause', color: '#10B981', action: { type: 'SystemMedia', payload: { command: 'play_pause' } } },
      numpad_multiply: { key_id: 'numpad_multiply', label: 'Next Track', icon: 'SkipForward', color: '#1DB954', action: { type: 'SystemMedia', payload: { command: 'next_track' } } },
      numpad_subtract: volKey('numpad_subtract', 'Master -', 'Volume1', '#94A3B8', 'master', 'volume_down'),
      numpad_add: volKey('numpad_add', 'Master +', 'Volume2', '#3B82F6', 'master', 'volume_up'),
      numpad_7: volKey('numpad_7', 'Spotify +', 'spotify', '#1DB954', 'spotify.exe', 'volume_up'),
      numpad_4: volKey('numpad_4', 'Spotify -', 'spotify', '#15803D', 'spotify.exe', 'volume_down'),
      numpad_1: volKey('numpad_1', 'Spotify Mute', 'VolumeX', '#1DB954', 'spotify.exe', 'mute_toggle'),
      numpad_8: volKey('numpad_8', 'Discord +', 'discord', '#5865F2', 'discord.exe', 'volume_up'),
      numpad_5: volKey('numpad_5', 'Discord -', 'discord', '#4338CA', 'discord.exe', 'volume_down'),
      numpad_2: volKey('numpad_2', 'Discord Mute', 'VolumeX', '#5865F2', 'discord.exe', 'mute_toggle'),
      numpad_9: volKey('numpad_9', 'Game +', 'Activity', '#F59E0B', 'active_window', 'volume_up'),
      numpad_6: volKey('numpad_6', 'Game -', 'Activity', '#D97706', 'active_window', 'volume_down'),
      numpad_3: volKey('numpad_3', 'Game Mute', 'VolumeX', '#F59E0B', 'active_window', 'mute_toggle'),
      numpad_0: volKey('numpad_0', 'Mic Mute', 'MicOff', '#EF4444', 'mic', 'mute_toggle'),
      numpad_decimal: volKey('numpad_decimal', 'Master Mute', 'VolumeX', '#EF4444', 'master', 'mute_toggle'),
      numpad_enter: { key_id: 'numpad_enter', label: 'Layer A/B', icon: 'Layers', color: '#8B5CF6', action: { type: 'ToggleLayer' } },
    }),
  },
  {
    id: 'creator-studio',
    name: 'Creator & OBS Studio',
    tagline: 'OBS Studio • Discord • Chrome • Master & Mic',
    summary: 'Built for streaming & recording: separate faders for OBS, voice chat, and browser sound.',
    apps: [
      { icon: 'obs', label: 'OBS Studio', keys: '7 / 4 / 1' },
      { icon: 'discord', label: 'Discord', keys: '8 / 5 / 2' },
      { icon: 'chrome', label: 'Chrome', keys: '9 / 6 / 3' },
      { icon: 'MicOff', label: 'Mic Mute', keys: '0' },
    ],
    buildKeys: () => ({
      numpad_numlock: { key_id: 'numpad_numlock', label: 'Deck Toggle', icon: 'Power', color: '#397BFF', action: { type: 'ToggleDeckMode' } },
      numpad_divide: { key_id: 'numpad_divide', label: 'Play/Pause', icon: 'PlayPause', color: '#10B981', action: { type: 'SystemMedia', payload: { command: 'play_pause' } } },
      numpad_multiply: { key_id: 'numpad_multiply', label: 'Next Track', icon: 'SkipForward', color: '#1DB954', action: { type: 'SystemMedia', payload: { command: 'next_track' } } },
      numpad_subtract: volKey('numpad_subtract', 'Master -', 'Volume1', '#94A3B8', 'master', 'volume_down'),
      numpad_add: volKey('numpad_add', 'Master +', 'Volume2', '#3B82F6', 'master', 'volume_up'),
      numpad_7: volKey('numpad_7', 'OBS +', 'obs', '#94A3B8', 'obs64.exe', 'volume_up'),
      numpad_4: volKey('numpad_4', 'OBS -', 'obs', '#64748B', 'obs64.exe', 'volume_down'),
      numpad_1: volKey('numpad_1', 'OBS Mute', 'VolumeX', '#94A3B8', 'obs64.exe', 'mute_toggle'),
      numpad_8: volKey('numpad_8', 'Discord +', 'discord', '#5865F2', 'discord.exe', 'volume_up'),
      numpad_5: volKey('numpad_5', 'Discord -', 'discord', '#4338CA', 'discord.exe', 'volume_down'),
      numpad_2: volKey('numpad_2', 'Discord Mute', 'VolumeX', '#5865F2', 'discord.exe', 'mute_toggle'),
      numpad_9: volKey('numpad_9', 'Chrome +', 'chrome', '#4285F4', 'chrome.exe', 'volume_up'),
      numpad_6: volKey('numpad_6', 'Chrome -', 'chrome', '#2563EB', 'chrome.exe', 'volume_down'),
      numpad_3: volKey('numpad_3', 'Chrome Mute', 'VolumeX', '#4285F4', 'chrome.exe', 'mute_toggle'),
      numpad_0: volKey('numpad_0', 'Mic Mute', 'MicOff', '#EF4444', 'mic', 'mute_toggle'),
      numpad_decimal: volKey('numpad_decimal', 'Master Mute', 'VolumeX', '#EF4444', 'master', 'mute_toggle'),
      numpad_enter: { key_id: 'numpad_enter', label: 'Layer A/B', icon: 'Layers', color: '#8B5CF6', action: { type: 'ToggleLayer' } },
    }),
  },
  {
    id: 'focus-music',
    name: 'Focus & Media',
    tagline: 'Spotify • Chrome • VLC Player • Playback Keys',
    summary: 'Balance background music, browser YouTube/tabs, and VLC media without leaving your app.',
    apps: [
      { icon: 'spotify', label: 'Spotify', keys: '7 / 4 / 1' },
      { icon: 'chrome', label: 'Chrome', keys: '8 / 5 / 2' },
      { icon: 'vlc', label: 'VLC Player', keys: '9 / 6 / 3' },
      { icon: 'PlayPause', label: 'Media Keys', keys: '/ • *' },
    ],
    buildKeys: () => ({
      numpad_numlock: { key_id: 'numpad_numlock', label: 'Deck Toggle', icon: 'Power', color: '#397BFF', action: { type: 'ToggleDeckMode' } },
      numpad_divide: { key_id: 'numpad_divide', label: 'Play/Pause', icon: 'PlayPause', color: '#10B981', action: { type: 'SystemMedia', payload: { command: 'play_pause' } } },
      numpad_multiply: { key_id: 'numpad_multiply', label: 'Next Track', icon: 'SkipForward', color: '#1DB954', action: { type: 'SystemMedia', payload: { command: 'next_track' } } },
      numpad_subtract: volKey('numpad_subtract', 'Master -', 'Volume1', '#94A3B8', 'master', 'volume_down'),
      numpad_add: volKey('numpad_add', 'Master +', 'Volume2', '#3B82F6', 'master', 'volume_up'),
      numpad_7: volKey('numpad_7', 'Spotify +', 'spotify', '#1DB954', 'spotify.exe', 'volume_up'),
      numpad_4: volKey('numpad_4', 'Spotify -', 'spotify', '#15803D', 'spotify.exe', 'volume_down'),
      numpad_1: volKey('numpad_1', 'Spotify Mute', 'VolumeX', '#1DB954', 'spotify.exe', 'mute_toggle'),
      numpad_8: volKey('numpad_8', 'Chrome +', 'chrome', '#4285F4', 'chrome.exe', 'volume_up'),
      numpad_5: volKey('numpad_5', 'Chrome -', 'chrome', '#2563EB', 'chrome.exe', 'volume_down'),
      numpad_2: volKey('numpad_2', 'Chrome Mute', 'VolumeX', '#4285F4', 'chrome.exe', 'mute_toggle'),
      numpad_9: volKey('numpad_9', 'VLC +', 'vlc', '#FF8800', 'vlc.exe', 'volume_up'),
      numpad_6: volKey('numpad_6', 'VLC -', 'vlc', '#EA580C', 'vlc.exe', 'volume_down'),
      numpad_3: volKey('numpad_3', 'VLC Mute', 'VolumeX', '#FF8800', 'vlc.exe', 'mute_toggle'),
      numpad_0: { key_id: 'numpad_0', label: 'Prev Track', icon: 'SkipBack', color: '#94A3B8', action: { type: 'SystemMedia', payload: { command: 'prev_track' } } },
      numpad_decimal: volKey('numpad_decimal', 'Master Mute', 'VolumeX', '#EF4444', 'master', 'mute_toggle'),
      numpad_enter: { key_id: 'numpad_enter', label: 'Layer A/B', icon: 'Layers', color: '#8B5CF6', action: { type: 'ToggleLayer' } },
    }),
  },
  {
    id: 'work-calls',
    name: 'Meetings & Calls',
    tagline: 'Microsoft Teams • Edge • Spotify • Mic Mute',
    summary: 'Keep Teams meetings, browser audio, background music, and instant mic mute one tap away.',
    apps: [
      { icon: 'teams', label: 'Teams', keys: '7 / 4 / 1' },
      { icon: 'edge', label: 'Edge', keys: '8 / 5 / 2' },
      { icon: 'spotify', label: 'Spotify', keys: '9 / 6 / 3' },
      { icon: 'MicOff', label: 'Mic Mute', keys: '0' },
    ],
    buildKeys: () => ({
      numpad_numlock: { key_id: 'numpad_numlock', label: 'Deck Toggle', icon: 'Power', color: '#397BFF', action: { type: 'ToggleDeckMode' } },
      numpad_divide: { key_id: 'numpad_divide', label: 'Play/Pause', icon: 'PlayPause', color: '#10B981', action: { type: 'SystemMedia', payload: { command: 'play_pause' } } },
      numpad_multiply: { key_id: 'numpad_multiply', label: 'Next Track', icon: 'SkipForward', color: '#1DB954', action: { type: 'SystemMedia', payload: { command: 'next_track' } } },
      numpad_subtract: volKey('numpad_subtract', 'Master -', 'Volume1', '#94A3B8', 'master', 'volume_down'),
      numpad_add: volKey('numpad_add', 'Master +', 'Volume2', '#3B82F6', 'master', 'volume_up'),
      numpad_7: volKey('numpad_7', 'Teams +', 'teams', '#6264A7', 'ms-teams.exe', 'volume_up'),
      numpad_4: volKey('numpad_4', 'Teams -', 'teams', '#4F46E5', 'ms-teams.exe', 'volume_down'),
      numpad_1: volKey('numpad_1', 'Teams Mute', 'VolumeX', '#6264A7', 'ms-teams.exe', 'mute_toggle'),
      numpad_8: volKey('numpad_8', 'Edge +', 'edge', '#0EA5E9', 'msedge.exe', 'volume_up'),
      numpad_5: volKey('numpad_5', 'Edge -', 'edge', '#0284C7', 'msedge.exe', 'volume_down'),
      numpad_2: volKey('numpad_2', 'Edge Mute', 'VolumeX', '#0EA5E9', 'msedge.exe', 'mute_toggle'),
      numpad_9: volKey('numpad_9', 'Spotify +', 'spotify', '#1DB954', 'spotify.exe', 'volume_up'),
      numpad_6: volKey('numpad_6', 'Spotify -', 'spotify', '#15803D', 'spotify.exe', 'volume_down'),
      numpad_3: volKey('numpad_3', 'Spotify Mute', 'VolumeX', '#1DB954', 'spotify.exe', 'mute_toggle'),
      numpad_0: volKey('numpad_0', 'Mic Mute', 'MicOff', '#EF4444', 'mic', 'mute_toggle'),
      numpad_decimal: volKey('numpad_decimal', 'Master Mute', 'VolumeX', '#EF4444', 'master', 'mute_toggle'),
      numpad_enter: { key_id: 'numpad_enter', label: 'Layer A/B', icon: 'Layers', color: '#8B5CF6', action: { type: 'ToggleLayer' } },
    }),
  },
];
