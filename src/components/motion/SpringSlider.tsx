import React from 'react';
import { motion } from 'motion/react';
import { NumberTicker } from '../magicui/number-ticker';
import { cn } from '@/lib/utils';

interface SpringSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  accentColor?: string;
  onChange: (value: number) => void;
  className?: string;
  compact?: boolean;
}

/**
 * Tactile slider with spring-filled track and live NumberTicker readout.
 */
export const SpringSlider: React.FC<SpringSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '%',
  accentColor = '#397BFF',
  onChange,
  className,
  compact = false,
}) => {
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));

  return (
    <div
      className={cn(
        'rounded-xl bg-[#0C0F17] border border-[#1E2535] space-y-2',
        compact ? 'p-2.5' : 'p-3',
        className
      )}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#94A3B8] font-semibold">{label}</span>
        <span
          className="font-mono font-bold inline-flex items-center tabular-nums"
          style={{ color: accentColor }}
        >
          <NumberTicker value={Math.round(value)} />
          {suffix && <span>{suffix}</span>}
        </span>
      </div>

      <div className="relative h-5 flex items-center group">
        <div className="w-full h-1.5 rounded-full bg-[#191E28] border border-[#252C39] overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: accentColor }}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ type: 'spring', stiffness: 450, damping: 35 }}
          />
        </div>
        <motion.div
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md border-2"
          style={{ borderColor: accentColor }}
          initial={false}
          animate={{ left: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 450, damping: 35 }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
};
