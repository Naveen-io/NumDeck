import React, { useState } from 'react';
import { motion } from 'motion/react';
import { NUMPAD_KEYS_LAYOUT, KeyAssignment, ActionConfig } from '../types';
import { IconRenderer } from './IconRenderer';
import {
  Play,
  Trash2,
  Edit3,
  Plus,
  Keyboard,
  Copy,
  ClipboardPaste,
} from 'lucide-react';

interface KeyInspectorProps {
  selectedKeyId: string | null;
  assignment?: KeyAssignment;
  copiedAssignment?: Omit<KeyAssignment, 'key_id'> | null;
  onCopyAction?: () => void;
  onPasteAction?: () => void;
  onEditAction: () => void;
  onRemoveAction: () => void;
  onTestAction: (action: ActionConfig) => void;
  onQuickAssign: (assignment: KeyAssignment) => void;
}

const COMMON_PRESETS: Array<{
  label: string;
  icon: string;
  color: string;
  action: ActionConfig;
}> = [
  { label: 'Default Key', icon: 'keyboard', color: '#64748B', action: { type: 'Passthrough' } },
  { label: 'Toggle Layer', icon: 'Layers', color: '#8B5CF6', action: { type: 'ToggleLayer' } },
  { label: 'Chrome', icon: 'chrome', color: '#4285F4', action: { type: 'OpenPath', payload: { path: 'https://www.google.com' } } },
  { label: 'VS Code', icon: 'vscode', color: '#007ACC', action: { type: 'LaunchApp', payload: { path: 'code' } } },
  { label: 'Terminal', icon: 'terminal', color: '#4EC9B0', action: { type: 'LaunchApp', payload: { path: 'wt.exe' } } },
  { label: 'Calculator', icon: 'Calculator', color: '#E9B86A', action: { type: 'LaunchApp', payload: { path: 'calc.exe' } } },
  { label: 'Screenshot', icon: 'Camera', color: '#3B82F6', action: { type: 'Hotkey', payload: { modifiers: ['win', 'shift'], key: 'S' } } },
  { label: 'Play / Pause', icon: 'PlayPause', color: '#10B981', action: { type: 'SystemMedia', payload: { command: 'play_pause' } } },
  { label: 'Explorer', icon: 'explorer', color: '#FFA000', action: { type: 'LaunchApp', payload: { path: 'explorer.exe' } } },
  { label: 'Lock PC', icon: 'Lock', color: '#64748B', action: { type: 'Hotkey', payload: { modifiers: ['win'], key: 'L' } } },
];

const MIXER_PRESETS: Array<{
  label: string;
  icon: string;
  color: string;
  action: ActionConfig;
}> = [
  { label: 'Spotify +', icon: 'spotify', color: '#1DB954', action: { type: 'AppVolume', payload: { target: 'spotify.exe', operation: 'volume_up', amount: 0.05 } } },
  { label: 'Spotify -', icon: 'spotify', color: '#15803D', action: { type: 'AppVolume', payload: { target: 'spotify.exe', operation: 'volume_down', amount: 0.05 } } },
  { label: 'Discord +', icon: 'discord', color: '#5865F2', action: { type: 'AppVolume', payload: { target: 'discord.exe', operation: 'volume_up', amount: 0.05 } } },
  { label: 'Discord -', icon: 'discord', color: '#4338CA', action: { type: 'AppVolume', payload: { target: 'discord.exe', operation: 'volume_down', amount: 0.05 } } },
  { label: 'Game Vol +', icon: 'Activity', color: '#F59E0B', action: { type: 'AppVolume', payload: { target: 'active_window', operation: 'volume_up', amount: 0.05 } } },
  { label: 'Game Vol -', icon: 'Activity', color: '#D97706', action: { type: 'AppVolume', payload: { target: 'active_window', operation: 'volume_down', amount: 0.05 } } },
  { label: 'Mic Mute', icon: 'MicOff', color: '#EF4444', action: { type: 'AppVolume', payload: { target: 'mic', operation: 'mute_toggle', amount: 0.05 } } },
  { label: 'Master Mute', icon: 'VolumeX', color: '#EF4444', action: { type: 'AppVolume', payload: { target: 'master', operation: 'mute_toggle', amount: 0.05 } } },
  { label: 'Chrome +', icon: 'chrome', color: '#4285F4', action: { type: 'AppVolume', payload: { target: 'chrome.exe', operation: 'volume_up', amount: 0.05 } } },
  { label: 'OBS Mute', icon: 'obs', color: '#94A3B8', action: { type: 'AppVolume', payload: { target: 'obs64.exe', operation: 'mute_toggle', amount: 0.05 } } },
];

export const KeyInspector: React.FC<KeyInspectorProps> = ({
  selectedKeyId,
  assignment,
  copiedAssignment,
  onCopyAction,
  onPasteAction,
  onEditAction,
  onRemoveAction,
  onTestAction,
  onQuickAssign,
}) => {
  const [presetGroup, setPresetGroup] = useState<'common' | 'mixer'>('common');

  if (!selectedKeyId) {
    return (
      <aside className="w-80 bg-[#0B0D12] border-l border-[#1F2532] p-6 flex flex-col items-center justify-center text-center select-none text-[#64748B] shrink-0">
        <Keyboard size={32} className="mb-3 text-[#334155]" />
        <h3 className="text-xs font-bold text-[#94A3B8] mb-1">No Key Selected</h3>
        <p className="text-[11px] max-w-[200px] leading-relaxed text-[#64748B]">
          Click any key on the numpad to edit its shortcut or pick a preset.
        </p>
      </aside>
    );
  }

  const keyDef = NUMPAD_KEYS_LAYOUT.find((k) => k.id === selectedKeyId);
  const hasAction = !!assignment && !!assignment.action;

  const getActionDetails = (act?: ActionConfig) => {
    if (!act) return { typeName: 'Unassigned', detail: 'No action' };
    switch (act.type) {
      case 'LaunchApp':
        return { typeName: 'Launch App', detail: act.payload?.path || 'App executable' };
      case 'OpenPath':
        return { typeName: 'Open Link / File', detail: act.payload?.path || 'Path' };
      case 'Hotkey': {
        const mods = act.payload?.modifiers || [];
        const k = act.payload?.key || '';
        return { typeName: 'Shortcut', detail: [...mods.map((m) => m.toUpperCase()), k].join(' + ') };
      }
      case 'TypeText':
        return { typeName: 'Type Text', detail: act.payload?.text || 'Text snippet' };
      case 'SystemMedia':
        return { typeName: 'Media Control', detail: act.payload?.command?.replace('_', ' ').toUpperCase() || 'Media' };
      case 'ToggleDeckMode':
        return { typeName: 'Mode Switch', detail: 'Toggle Normal / Deck Mode' };
      case 'ToggleLayer':
        return { typeName: 'Layer Toggle', detail: 'Switch Layer A / Layer B' };
      case 'SwitchLayer':
        return { typeName: 'Layer Switch', detail: `Switch to Layer ${act.payload?.layer === 1 ? 'B' : 'A'}` };
      case 'AppVolume': {
        const opLabel =
          act.payload.operation === 'volume_up'
            ? `+${Math.round(act.payload.amount * 100)}%`
            : act.payload.operation === 'volume_down'
            ? `-${Math.round(act.payload.amount * 100)}%`
            : act.payload.operation === 'mute_toggle'
            ? 'Mute'
            : `${Math.round(act.payload.amount * 100)}%`;
        return { typeName: 'Audio Mixer', detail: `${act.payload.target} (${opLabel})` };
      }
      case 'Passthrough':
        return { typeName: 'Normal Number', detail: 'Types regular key' };
      default:
        return { typeName: act.type, detail: 'Configured action' };
    }
  };

  const actionInfo = getActionDetails(assignment?.action);
  const activePresets = presetGroup === 'common' ? COMMON_PRESETS : MIXER_PRESETS;

  return (
    <aside className="w-[312px] bg-[#0B0D12] border-l border-[#1F2532] flex flex-col h-full overflow-hidden select-none shrink-0">
      {/* Compact Key Header */}
      <div className="px-4 py-3 border-b border-[#1F2532] bg-[#0E1117] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 bg-[#151923] border border-[#273042] rounded-md text-xs font-mono font-bold text-[#3B82F6]">
            {keyDef?.defaultLabel}
          </span>
          <span className="text-xs font-bold text-[#F1F5F9]">
            Key {keyDef?.defaultLabel}
          </span>
        </div>

        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
            hasAction
              ? 'bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30'
              : 'bg-[#1E2433] text-[#64748B] border-[#252E40]'
          }`}
        >
          {hasAction ? 'Assigned' : 'Empty'}
        </span>
      </div>

      {/* Main Inspector Body (Fits cleanly inside viewport height without scroll) */}
      <div className="p-3.5 flex-1 flex flex-col justify-between min-h-0 gap-3">
        {hasAction ? (
          <div className="p-3 rounded-xl bg-[#131722] border border-[#222B3B] space-y-2.5 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#182030] border border-[#2B3A54] flex items-center justify-center shrink-0">
                <IconRenderer name={assignment.icon} size={20} color={assignment.color} />
              </div>

              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-[#F1F5F9] truncate">{assignment.label}</h4>
                <span className="text-[10px] font-semibold text-[#3B82F6] block">
                  {actionInfo.typeName}
                </span>
              </div>
            </div>

            <div className="bg-[#0B0D12] px-2.5 py-1.5 rounded-lg border border-[#1A202C]">
              <span className="text-[11px] font-mono text-[#CBD5E1] truncate block">
                {actionInfo.detail}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                tabIndex={-1}
                onClick={(e) => {
                  if (assignment.action) onTestAction(assignment.action);
                  e.currentTarget.blur();
                }}
                className="w-full py-1.5 px-3 rounded-lg text-xs font-bold bg-[#1D4ED8] hover:bg-[#2563EB] text-white flex items-center justify-center gap-1.5 cursor-pointer border border-[#3B82F6]"
              >
                <Play size={12} fill="currentColor" />
                <span>Test Key</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  tabIndex={-1}
                  onClick={(e) => {
                    onEditAction();
                    e.currentTarget.blur();
                  }}
                  className="flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-[#181E2C] hover:bg-[#222B3E] text-[#E2E8F0] border border-[#2A354C] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Edit3 size={12} />
                  <span>Edit</span>
                </button>

                {onCopyAction && (
                  <button
                    tabIndex={-1}
                    onClick={(e) => {
                      onCopyAction();
                      e.currentTarget.blur();
                    }}
                    className="py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-[#181E2C] hover:bg-[#222B3E] text-[#94A3B8] hover:text-[#F1F5F9] border border-[#2A354C] flex items-center justify-center cursor-pointer"
                    title="Copy Action"
                  >
                    <Copy size={12} />
                  </button>
                )}

                {copiedAssignment && onPasteAction && (
                  <button
                    tabIndex={-1}
                    onClick={(e) => {
                      onPasteAction();
                      e.currentTarget.blur();
                    }}
                    className="py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-[#181E2C] hover:bg-[#222B3E] text-[#10B981] border border-[#10B981]/40 flex items-center justify-center cursor-pointer"
                    title={`Paste "${copiedAssignment.label}"`}
                  >
                    <ClipboardPaste size={12} />
                  </button>
                )}

                <button
                  tabIndex={-1}
                  onClick={(e) => {
                    onRemoveAction();
                    e.currentTarget.blur();
                  }}
                  className="py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-[#181E2C] hover:bg-[#2F1D20] text-[#94A3B8] hover:text-[#EF4444] border border-[#2A354C] hover:border-[#EF4444]/40 flex items-center justify-center cursor-pointer"
                  title="Clear Key"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-[#131722] border border-[#222B3B] text-center space-y-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#182030] border border-[#273349] flex items-center justify-center mx-auto text-[#64748B]">
              <Plus size={15} strokeWidth={2.5} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-[#F1F5F9]">Empty Key</h4>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Choose an action or tap a quick preset below.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                tabIndex={-1}
                onClick={(e) => {
                  onEditAction();
                  e.currentTarget.blur();
                }}
                className="w-full py-1.5 px-3 rounded-lg text-xs font-bold bg-[#1D4ED8] hover:bg-[#2563EB] text-white flex items-center justify-center gap-1.5 cursor-pointer border border-[#3B82F6]"
              >
                <Plus size={12} strokeWidth={2.5} />
                <span>Assign Action</span>
              </button>
              {copiedAssignment && onPasteAction && (
                <button
                  tabIndex={-1}
                  onClick={(e) => {
                    onPasteAction();
                    e.currentTarget.blur();
                  }}
                  className="w-full py-1.5 px-3 rounded-lg text-xs font-bold bg-[#10B981]/15 hover:bg-[#10B981]/25 text-[#10B981] flex items-center justify-center gap-1.5 cursor-pointer border border-[#10B981]/40"
                >
                  <ClipboardPaste size={12} />
                  <span>Paste "{copiedAssignment.label}"</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Quick Action Presets (Segmented 2-Group Switcher so everything fits in 1 screen) */}
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-between mb-2 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
              Quick Presets
            </span>
            <div className="flex items-center p-0.5 rounded-lg bg-[#080A0E] border border-[#202736] relative">
              {(['common', 'mixer'] as const).map((group) => {
                const active = presetGroup === group;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setPresetGroup(group)}
                    style={active ? { color: 'var(--nd-accent-fg, #FFFFFF)' } : undefined}
                    className={`relative px-2 py-0.5 text-[10px] font-bold rounded cursor-pointer z-10 transition-colors ${
                      active ? '' : 'text-[#64748B] hover:text-[#94A3B8]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="inspector-preset-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded bg-[#3B82F6] -z-10"
                      />
                    )}
                    {group === 'common' ? 'Apps & Web' : 'Audio Mixer'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {activePresets.map((preset) => (
              <button
                key={preset.label}
                tabIndex={-1}
                onClick={(e) => {
                  onQuickAssign({
                    key_id: selectedKeyId,
                    label: preset.label,
                    icon: preset.icon,
                    color: preset.color,
                    action: preset.action,
                  });
                  e.currentTarget.blur();
                }}
                className="flex items-center gap-1.5 p-1.5 rounded-lg bg-[#0E1118] hover:bg-[#161B26] border border-[#1A202C] hover:border-[#2B384F] text-left cursor-pointer group"
              >
                <div className="w-6 h-6 rounded bg-[#151923] border border-[#222B3B] flex items-center justify-center shrink-0">
                  <IconRenderer name={preset.icon} size={13} color={preset.color} />
                </div>
                <span className="text-[11px] font-semibold text-[#94A3B8] group-hover:text-[#F1F5F9] truncate">
                  {preset.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
