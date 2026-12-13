import { cn } from "@/lib/utils";

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      {/* Original geometric highway-telemetry emblem — independent brand, no official PRF insignia */}
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="7"
          className="fill-card stroke-primary/60"
          strokeWidth="1.5"
        />
        <path
          d="M9 24L13.5 8H18.5L23 24"
          className="stroke-foreground"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16 10.5V14.5M16 18V22"
          className="stroke-primary"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-sm font-bold tracking-wider text-foreground">
            PRF <span className="text-primary">TÁTICO</span>
          </span>
          <span className="font-tabular mt-0.5 text-[10px] tracking-[0.18em] text-muted-foreground">
            SISTEMA 2.0
          </span>
        </div>
      )}
    </div>
  );
}
