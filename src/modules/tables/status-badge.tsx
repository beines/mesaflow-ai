import { cn } from "@/lib/utils";
import { TABLE_STATUS_LABEL, TABLE_STATUS_STYLE } from "@/modules/shared/labels";
import type { TableStatus } from "@/modules/shared/types";

export function StatusBadge({ status, className }: { status: TableStatus; className?: string }) {
  const style = TABLE_STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
        style.soft,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", style.dot)} aria-hidden="true" />
      {TABLE_STATUS_LABEL[status]}
    </span>
  );
}
