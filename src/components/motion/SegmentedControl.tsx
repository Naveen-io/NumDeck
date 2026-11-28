import React, { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
  size?: 'sm' | 'md';
}

/**
 * Spring-animated segmented selector using Motion shared layoutId pill.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = 'md',
}: SegmentedControlProps<T>) {
  const uid = useId();

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex w-full items-center gap-1 rounded-xl bg-[#0C0F17] border border-[#1E2535] p-1',
        className
      )}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            style={active ? { color: 'var(--nd-accent-fg, #FFFFFF)' } : undefined}
            className={cn(
              'relative flex-1 rounded-lg font-semibold transition-colors cursor-pointer z-10 flex items-center justify-center gap-1.5',
              size === 'sm' ? 'py-1.5 px-2.5 text-[11px]' : 'py-2 px-3 text-xs',
              active ? '' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-pill-${uid}`}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[#1D4ED8] border border-[#3B82F6]/60 shadow-sm -z-10"
              />
            )}
            {opt.icon && <span className="shrink-0">{opt.icon}</span>}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
