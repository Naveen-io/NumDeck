import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
type ButtonSize = "default" | "sm" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default: "bg-[#1D4ED8] text-white hover:bg-[#2563EB] border border-[#3B82F6]",
  destructive: "bg-[#EF4444]/15 text-[#F87171] hover:bg-[#EF4444]/25 border border-[#EF4444]/35",
  outline: "bg-[#131722] text-[#E2E8F0] hover:bg-[#181E2C] border border-[#202736]",
  secondary: "bg-[#182030] text-[#E2E8F0] hover:bg-[#202B40] border border-[#2B3A54]",
  ghost: "bg-transparent text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#181E2C]",
  link: "bg-transparent text-[#397BFF] hover:text-[#5B91FF] underline-offset-4 hover:underline",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  default: "h-9 px-4 py-2 text-xs font-semibold rounded-lg",
  sm: "h-8 px-3 text-xs font-semibold rounded-lg",
  lg: "h-10 px-6 text-sm font-bold rounded-xl",
  icon: "h-9 w-9 rounded-lg",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", asChild = false, children, ...props }, ref) => {
    const classes = cn(
      "inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#397BFF] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
      VARIANT_CLASSES[variant],
      SIZE_CLASSES[size],
      className
    );

    if (asChild && React.isValidElement<{ className?: string }>(children)) {
      return React.cloneElement(children, {
        ...props,
        className: cn(classes, children.props.className),
      } as React.HTMLAttributes<HTMLElement>);
    }

    return (
      <button ref={ref} className={classes} {...props}>
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
