import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className,
      )}
    >
      <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true" fill="currentColor">
        <circle cx="16" cy="16" r="5" />
        <circle cx="16" cy="6.5" r="2" />
        <circle cx="16" cy="25.5" r="2" />
        <circle cx="6.5" cy="16" r="2" />
        <circle cx="25.5" cy="16" r="2" />
      </svg>
    </span>
  );
}
