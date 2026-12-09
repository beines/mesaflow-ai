import { cn } from "@/lib/utils";
import { TABLE_STATUS_LABEL, TABLE_STATUS_STYLE } from "@/modules/shared/labels";
import { TABLE_STATUSES, type TableStatus } from "@/modules/shared/types";

export function StatusBreakdown({
  counts,
  total,
}: {
  counts: Record<TableStatus, number>;
  total: number;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex h-3 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
        {TABLE_STATUSES.map((status) => (
          <span
            key={status}
            className={TABLE_STATUS_STYLE[status].bar}
            style={{ width: total === 0 ? "0%" : `${(counts[status] / total) * 100}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-3">
        {TABLE_STATUSES.map((status) => (
          <li key={status} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={cn("size-2.5 shrink-0 rounded-full", TABLE_STATUS_STYLE[status].dot)}
                aria-hidden="true"
              />
              <span className="truncate">{TABLE_STATUS_LABEL[status]}</span>
            </span>
            <span className="font-medium tabular-nums">
              {counts[status]}
              <span className="ml-1.5 text-muted-foreground">
                {total === 0 ? 0 : Math.round((counts[status] / total) * 100)}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
