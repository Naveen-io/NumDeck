import React from 'react';
import { NUMPAD_KEYS_LAYOUT, KeyAssignment } from '../types';
import { IconRenderer } from './IconRenderer';
import { Plus } from 'lucide-react';

interface NumpadDeckProps {
  assignments: Record<string, KeyAssignment>;
  selectedKeyId: string | null;
  onSelectKey: (keyId: string) => void;
  activeTriggeredKeyId: string | null;
  isDeckMode: boolean;
  profileName: string;
  activeLayer?: number;
  onSwitchLayer?: (layer: number) => void;
}

export const NumpadDeck: React.FC<NumpadDeckProps> = ({
  assignments,
  selectedKeyId,
  onSelectKey,
  activeTriggeredKeyId,
  isDeckMode,
  profileName,
  activeLayer = 0,
  onSwitchLayer,
}) => {
  const configuredCount = Object.values(assignments).filter((a) => !!a.action).length;

  return (
    <div className="flex-1 flex items-center justify-center p-4 bg-[#08090C] overflow-hidden select-none">
      {/* Deck Chassis */}
      <div
        className={`p-4 rounded-2xl bg-[#0D1017] border ${
          activeLayer === 1 ? 'border-[#8B5CF6]/30' : 'border-[#1F2532]'
        } flex flex-col items-center max-w-full transition-colors`}
      >
        {/* Clean Chassis Header: Single Layer A/B Switcher */}
        <div className="w-full flex items-center justify-between pb-2.5 mb-3 border-b border-[#1A202C] px-1 gap-4">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isDeckMode ? (activeLayer === 1 ? 'bg-[#8B5CF6]' : 'bg-[#3B82F6]') : 'bg-[#475569]'
              }`}
            />
            <span className="text-xs font-bold text-[#F1F5F9]">{profileName}</span>
            <span className="text-xs text-[#475569]">•</span>
            <span className="text-[11px] text-[#94A3B8]">
              {configuredCount} of 17 Keys
            </span>
          </div>

          {onSwitchLayer && (
            <div className="flex items-center p-0.5 bg-[#080A0E] border border-[#202736] rounded-lg">
              <button
                type="button"
                onClick={() => onSwitchLayer(0)}
                className={`px-2.5 py-0.5 text-[11px] font-bold rounded cursor-pointer transition-all ${
                  activeLayer === 0
                    ? 'bg-[#3B82F6] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#94A3B8]'
                }`}
              >
                Layer A
              </button>
              <button
                type="button"
                onClick={() => onSwitchLayer(1)}
                className={`px-2.5 py-0.5 text-[11px] font-bold rounded cursor-pointer transition-all ${
                  activeLayer === 1
                    ? 'bg-[#8B5CF6] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#94A3B8]'
                }`}
              >
                Layer B
              </button>
            </div>
          )}
        </div>

        {/* Numpad Switch Plate */}
        <div
          className={`p-2.5 rounded-xl bg-[#080A0E] border ${
            activeLayer === 1 ? 'border-[#8B5CF6]/20' : 'border-[#1A202C]'
          }`}
        >
          <div className="custom-grid-numpad">
            {NUMPAD_KEYS_LAYOUT.map((keyDef) => {
              const assignment = assignments[keyDef.id];
              const isSelected = selectedKeyId === keyDef.id;
              const isTriggered = activeTriggeredKeyId === keyDef.id;
              const hasAction = !!assignment && !!assignment.action;

              const gridStyle: React.CSSProperties = {
                gridColumn: `${keyDef.col} / span ${keyDef.colSpan || 1}`,
                gridRow: `${keyDef.row} / span ${keyDef.rowSpan || 1}`,
              };

              return (
                <button
                  key={keyDef.id}
                  tabIndex={-1}
                  style={gridStyle}
                  onClick={(e) => {
                    onSelectKey(keyDef.id);
                    e.currentTarget.blur();
                  }}
                  className={`
                    relative group flex flex-col items-center justify-center p-1.5 rounded-xl border transition-all cursor-pointer select-none
                    ${
                      isTriggered
                        ? activeLayer === 1
                          ? 'bg-[#2A1D4E] border-[#8B5CF6] scale-95 shadow-lg shadow-purple-500/20'
                          : 'bg-[#1D4ED8] border-[#60A5FA] scale-95 shadow-lg shadow-blue-500/20'
                        : isSelected
                        ? activeLayer === 1
                          ? 'bg-[#1D1731] border-[#8B5CF6] ring-1 ring-[#8B5CF6]/40'
                          : 'bg-[#162033] border-[#3B82F6] ring-1 ring-[#3B82F6]/40'
                        : hasAction
                        ? 'bg-[#131722] hover:bg-[#191F2E] border-[#232B3B] hover:border-[#34425E]'
                        : 'bg-[#0F1219] hover:bg-[#141822] border-[#1A202C] border-dashed hover:border-[#2C364B]'
                    }
                  `}
                >
                  {/* Top Left Physical Hardware Key Number */}
                  <span
                    className={`absolute top-1 left-1.5 text-[9px] font-mono leading-none ${
                      isTriggered
                        ? 'text-white'
                        : isSelected
                        ? activeLayer === 1
                          ? 'text-[#C4B5FD]'
                          : 'text-[#60A5FA]'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {keyDef.defaultLabel}
                  </span>

                  {/* Top Right Custom Status Dot */}
                  {hasAction && (
                    <span
                      className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: assignment.color || '#3B82F6' }}
                    />
                  )}

                  {/* Center Visual Display: Brand/Icon + Readable Label */}
                  <div className="flex flex-col items-center justify-center mt-1.5 w-full px-1">
                    {hasAction ? (
                      <div className="flex items-center justify-center mb-1">
                        <IconRenderer
                          name={assignment.icon}
                          size={keyDef.rowSpan === 2 ? 22 : 19}
                          color={isTriggered ? '#FFFFFF' : assignment.color}
                        />
                      </div>
                    ) : (
                      <div className="mb-1 text-[#334155] group-hover:text-[#64748B]">
                        <Plus size={14} strokeWidth={2.2} />
                      </div>
                    )}

                    <span
                      className={`text-[9.5px] font-semibold tracking-tight leading-tight text-center w-full truncate ${
                        isTriggered
                          ? 'text-white'
                          : hasAction
                          ? 'text-[#E2E8F0]'
                          : 'text-[#475569] group-hover:text-[#94A3B8]'
                      }`}
                    >
                      {hasAction ? assignment.label : 'Empty'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
