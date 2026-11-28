import { type ComponentPropsWithoutRef, type ReactNode } from "react";
import { ArrowRightIcon } from "@radix-ui/react-icons";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface BentoGridProps extends ComponentPropsWithoutRef<"div"> {
  children: ReactNode;
  className?: string;
}

interface BentoCardProps extends ComponentPropsWithoutRef<"div"> {
  name: string;
  className?: string;
  background?: ReactNode;
  Icon: React.ElementType;
  description: string;
  href?: string;
  onAction?: () => void;
  cta: string;
  badge?: ReactNode;
}

const BentoGrid = ({ children, className, ...props }: BentoGridProps) => {
  return (
    <div
      className={cn(
        "grid w-full auto-rows-[13rem] grid-cols-1 md:grid-cols-3 gap-4",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

const BentoCard = ({
  name,
  className,
  background,
  Icon,
  description,
  href,
  onAction,
  cta,
  badge,
  ...props
}: BentoCardProps) => (
  <div
    key={name}
    className={cn(
      "group relative col-span-1 flex flex-col justify-between overflow-hidden rounded-xl",
      "bg-[#10141D] border border-[#1E2534] transform-gpu [box-shadow:0_-20px_80px_-20px_rgba(57,123,255,0.08)_inset]",
      className
    )}
    {...props}
  >
    <div>{background}</div>
    {badge && (
      <div className="absolute right-4 top-4 z-10">{badge}</div>
    )}
    <div className="p-3.5 mt-auto">
      <div className="pointer-events-none z-10 flex transform-gpu flex-col gap-0.5 transition-all duration-300 lg:group-hover:-translate-y-6 motion-reduce:transition-none">
        <Icon className="h-5 w-5 origin-left transform-gpu text-[#397BFF] transition-all duration-300 ease-in-out group-hover:scale-90 motion-reduce:transition-none" />
        <h3 className="text-xs font-bold text-[#F4F6FA] mt-1">{name}</h3>
        <p className="max-w-lg text-[11px] text-[#929CAC] leading-snug line-clamp-1">
          {description}
        </p>
      </div>

      <div
        className={cn(
          "pointer-events-none flex w-full translate-y-0 transform-gpu flex-row items-center pt-2 transition-all duration-300 lg:hidden"
        )}
      >
        {onAction ? (
          <Button
            variant="link"
            size="sm"
            onClick={onAction}
            className="pointer-events-auto p-0 h-auto text-xs"
          >
            {cta}
            <ArrowRightIcon className="ms-1.5 h-3.5 w-3.5 rtl:rotate-180" />
          </Button>
        ) : (
          <Button variant="link" asChild size="sm" className="pointer-events-auto p-0 h-auto text-xs">
            <a href={href || "#"}>
              {cta}
              <ArrowRightIcon className="ms-1.5 h-3.5 w-3.5 rtl:rotate-180" />
            </a>
          </Button>
        )}
      </div>
    </div>

    <div
      className={cn(
        "pointer-events-none absolute bottom-0 hidden w-full translate-y-8 transform-gpu flex-row items-center p-4 pt-0 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 lg:flex"
      )}
    >
      {onAction ? (
        <Button
          variant="link"
          size="sm"
          onClick={onAction}
          className="pointer-events-auto p-0 h-auto text-xs"
        >
          {cta}
          <ArrowRightIcon className="ms-1.5 h-3.5 w-3.5 rtl:rotate-180" />
        </Button>
      ) : (
        <Button variant="link" asChild size="sm" className="pointer-events-auto p-0 h-auto text-xs">
          <a href={href || "#"}>
            {cta}
            <ArrowRightIcon className="ms-1.5 h-3.5 w-3.5 rtl:rotate-180" />
          </a>
        </Button>
      )}
    </div>

    <div className="pointer-events-none absolute inset-0 transform-gpu transition-all duration-300 group-hover:bg-[#397BFF]/[0.04]" />
  </div>
);

export { BentoCard, BentoGrid };
