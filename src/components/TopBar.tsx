import React, { useMemo } from 'react';
import { Profile, KeyboardDeviceInfo, NUMPAD_KEYS_LAYOUT, KeyAssignment } from '../types';
import { Folder, ArrowLeft, AlertTriangle, BarChart3, Activity, Keyboard, CheckCircle2 } from 'lucide-react';
import { DynamicMenu } from './motion/DynamicMenu';
import CommandButton, { type CommandResult } from './motion/CommandButton';
import { RubberDock, type RubberDockTab } from './motion/RubberDock';

interface TriggerLogEntry {
  id: string;
  keyId: string;
  label: string;
  time: string;
}

interface TopBarProps {
  profiles: Profile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onManageProfiles?: () => void;
  activeFolderId?: string;
  onNavigateBack: () => void;
  targetKeyboardDevice?: string;
  connectedKeyboards?: KeyboardDeviceInfo[];
  isTargetConnected?: boolean;
  onJumpToKey?: (keyId: string, layer: number) => void;
  assignments?: Record<string, KeyAssignment>;
  layerAAssignments?: Record<string, KeyAssignment>;
  layerBAssignments?: Record<string, KeyAssignment>;
  recentTriggers?: TriggerLogEntry[];
  numLockOn?: boolean;
  isCalibrated?: boolean;
  onOpenCalibration?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onManageProfiles,
  activeFolderId,
  onNavigateBack,
  targetKeyboardDevice,
  connectedKeyboards,
  isTargetConnected = true,
  onJumpToKey,
  assignments = {},
  layerAAssignments = {},
  layerBAssignments = {},
  recentTriggers = [],
  numLockOn = true,
  isCalibrated = true,
  onOpenCalibration,
}) => {
  const currentProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const currentFolder =
    activeFolderId && currentProfile
      ? currentProfile.folders?.find((f) => f.id === activeFolderId)
      : undefined;

  const activeDevice = connectedKeyboards?.find((k) => k.id === targetKeyboardDevice);
  const activeDeviceName = activeDevice ? activeDevice.name : targetKeyboardDevice || '';
  const isDisconnectedWarning =
    Boolean(targetKeyboardDevice && targetKeyboardDevice !== 'all' && !isTargetConnected);

  const configuredCount = Object.values(assignments).filter((a) => !!a.action).length;
  const layerACount = Object.values(layerAAssignments).filter((a) => !!a.action).length;
  const layerBCount = Object.values(layerBAssignments).filter((a) => !!a.action).length;

  const dockTabs = useMemo<RubberDockTab[]>(() => {
    const rowCounts = [
      ['numpad_numlock', 'numpad_divide', 'numpad_multiply', 'numpad_subtract'],
      ['numpad_7', 'numpad_8', 'numpad_9', 'numpad_add'],
      ['numpad_4', 'numpad_5', 'numpad_6'],
      ['numpad_1', 'numpad_2', 'numpad_3', 'numpad_enter'],
      ['numpad_0', 'numpad_decimal'],
    ].map((ids) => {
      const filled = ids.filter((id) => !!assignments[id]?.action).length;
      return Math.round((filled / ids.length) * 100);
    });

    return [
      {
        id: 'coverage',
        label: 'Deck Coverage',
        icon: <BarChart3 size={15} />,
        content: (
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold text-[#F4F6FA]">
                {currentProfile?.name || 'General'} Coverage
              </span>
              <span className="text-[11px] text-[#929CAC] font-mono">
                {configuredCount}/17 active
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-[#191E28] p-2">
                <span className="text-[10px] text-[#929CAC] block">Layer A</span>
                <strong className="text-sm font-bold text-[#397BFF]">{layerACount}</strong>
              </div>
              <div className="rounded-lg bg-[#191E28] p-2">
                <span className="text-[10px] text-[#929CAC] block">Layer B</span>
                <strong className="text-sm font-bold text-[#8B5CF6]">{layerBCount}</strong>
              </div>
              <div className="rounded-lg bg-[#191E28] p-2">
                <span className="text-[10px] text-[#929CAC] block">Free Keys</span>
                <strong className="text-sm font-bold text-[#65C991]">{17 - configuredCount}</strong>
              </div>
            </div>
            <div className="h-14 rounded-lg bg-[#0D0F14] px-3 py-2 flex items-end gap-2">
              {rowCounts.map((pct, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div
                    className={`w-full rounded ${pct >= 75 ? 'bg-[#65C991]' : 'bg-[#397BFF]/70'}`}
                    style={{ height: `${Math.max(18, pct)}%` }}
                    title={`Row ${i + 1}: ${pct}% mapped`}
                  />
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        id: 'activity',
        label: 'Recent Key Triggers',
        icon: <Activity size={15} />,
        content: (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#F4F6FA]">Recent Key Presses</span>
              <span className="text-[10px] text-[#626D7E]">{recentTriggers.length} logged</span>
            </div>
            <div className="space-y-1.5 max-h-[132px] overflow-y-auto pr-1">
              {recentTriggers.length === 0 ? (
                <p className="text-[11px] text-[#626D7E] py-6 text-center">
                  Press any physical numpad key in Deck Mode to inspect live activity here.
                </p>
              ) : (
                recentTriggers.slice(0, 4).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onJumpToKey?.(ev.keyId, 0)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#191E28] hover:bg-[#222938] text-xs cursor-pointer"
                  >
                    <span className="font-medium text-[#F4F6FA] truncate">{ev.label}</span>
                    <span className="text-[10px] text-[#929CAC] tabular-nums">{ev.time}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        ),
      },
      {
        id: 'hardware',
        label: 'Keypad Hardware',
        icon: <Keyboard size={15} />,
        content: (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#F4F6FA]">Keypad Status</span>
              <span className={`text-[11px] font-bold ${numLockOn ? 'text-[#65C991]' : 'text-[#E9B86A]'}`}>
                NumLock {numLockOn ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="rounded-lg bg-[#191E28] p-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                <CheckCircle2 size={14} className={isCalibrated ? 'text-[#65C991]' : 'text-[#E9B86A]'} />
                <span>{isCalibrated ? 'Standard Key Map Active' : 'Setup Recommended'}</span>
              </div>
            </div>
            {onOpenCalibration && (
              <button
                type="button"
                onClick={onOpenCalibration}
                className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
              >
                Open Calibration Setup
              </button>
            )}
          </div>
        ),
      },
    ];
  }, [
    assignments,
    currentProfile?.name,
    configuredCount,
    layerACount,
    layerBCount,
    recentTriggers,
    numLockOn,
    isCalibrated,
    onJumpToKey,
    onOpenCalibration,
  ]);

  const getCommandResults = useMemo(() => {
    return (query: string): CommandResult[] => {
      const q = query.trim().toLowerCase();
      const out: CommandResult[] = [];

      if (currentProfile && onJumpToKey) {
        const layerEntries: Array<[number, typeof currentProfile.keys]> = [
          [0, currentProfile.keys || {}],
          [1, currentProfile.layer_b_keys || {}],
        ];
        for (const [layerIdx, map] of layerEntries) {
          for (const keyDef of NUMPAD_KEYS_LAYOUT) {
            const assign = map[keyDef.id];
            if (!assign?.action) continue;
            const hay = `${assign.label} ${keyDef.defaultLabel} ${assign.action.type}`.toLowerCase();
            if (!q || hay.includes(q)) {
              out.push({
                id: `key-${layerIdx}-${keyDef.id}`,
                label: assign.label,
                sublabel: `Numpad ${keyDef.defaultLabel} • ${assign.action.type}`,
                badge: layerIdx === 1 ? 'Layer B' : 'Layer A',
                onSelect: () => onJumpToKey(keyDef.id, layerIdx),
              });
            }
          }
        }
      }

      for (const p of profiles) {
        const hay = `${p.name} ${p.app_association || ''}`.toLowerCase();
        if (!q || hay.includes(q)) {
          out.push({
            id: `prof-${p.id}`,
            label: `Profile: ${p.name}`,
            sublabel: p.app_association ? `Auto: ${p.app_association}` : 'Switch workspace profile',
            badge: `${Object.keys(p.keys || {}).length} keys`,
            onSelect: () => onSelectProfile(p.id),
          });
        }
      }

      return out.slice(0, 8);
    };
  }, [currentProfile, profiles, onJumpToKey, onSelectProfile]);

  return (
    <header className="h-14 border-b border-[#1F2532] bg-[#0B0D12] px-5 flex items-center justify-between shrink-0 select-none gap-3 relative z-30">
      {/* Left: Dynamic Profile Menu & Optional Folder Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <DynamicMenu
          title={currentProfile?.name || 'General'}
          closedWidth={164}
          openWidth={256}
          items={profiles.map((p) => ({
            id: p.id,
            label: p.name,
            badge: `${Object.keys(p.keys || {}).length}`,
            active: p.id === activeProfileId,
            onSelect: () => onSelectProfile(p.id),
          }))}
          footerAction={
            onManageProfiles
              ? { label: 'Manage Profiles...', onSelect: onManageProfiles }
              : undefined
          }
        />

        {currentFolder && (
          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <span className="text-[#475569]">/</span>
            <button
              type="button"
              onClick={onNavigateBack}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-[#131722] hover:bg-[#181E2C] text-[#F1F5F9] rounded-md border border-[#202736] cursor-pointer font-semibold"
            >
              <ArrowLeft size={13} />
              <Folder size={13} className="text-[#3B82F6]" />
              <span>{currentFolder.name}</span>
            </button>
          </div>
        )}
      </div>

      {/* Center: Compact Downward-Expanding Rubber Dock (Zero Deck Canvas Overlap) */}
      <div className="hidden md:flex items-center justify-center">
        <RubberDock
          tabs={dockTabs}
          initialIndex={0}
          tabSize={34}
          expandDirection="down"
          expandedWidth={360}
          panelHeight={195}
        />
      </div>

      {/* Right: Optional Disconnected Hardware Alert + Quick Command Search */}
      <div className="flex items-center gap-3">
        {isDisconnectedWarning && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-[#F59E0B]"
            title={`Keypad "${activeDeviceName}" is disconnected`}
          >
            <AlertTriangle size={12} />
            <span>Keypad Unplugged</span>
          </div>
        )}

        <CommandButton
          shortcut="mod+k"
          placeholder="Search keys & profiles..."
          width={240}
          bounce={30}
          getResults={getCommandResults}
        >
          Search
        </CommandButton>
      </div>
    </header>
  );
};
