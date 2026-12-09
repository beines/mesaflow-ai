import { cn } from "@/lib/utils";

/** Marks fictional data. Every screen that shows demo data carries it. */
export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-foreground px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.14em] text-background uppercase",
        className,
      )}
    >
      Demonstração
    </span>
  );
}
