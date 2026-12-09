import { RecordActions } from "@/components/record-actions";
import { Users } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { minutesSince } from "@/lib/operations/time";
import { cn } from "@/lib/utils";
import { TABLE_STATUS_LABEL, TABLE_STATUS_STYLE } from "@/modules/shared/labels";
import {
  TABLE_STATUSES,
  isTableStatus,
  type RestaurantTable,
  type TableStatus,
} from "@/modules/shared/types";

import { StatusBadge } from "./status-badge";

export function TableCard({
  table,
  now,
  onStatusChange,
}: {
  table: RestaurantTable;
  now: string;
  onStatusChange: (status: TableStatus) => void;
}) {
  const label = `Mesa ${String(table.number).padStart(2, "0")}`;

  return (
    <article
      data-testid={`mesa-${table.number}`}
      className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-xs"
    >
      <span
        className={cn("absolute inset-y-0 left-0 w-1", TABLE_STATUS_STYLE[table.status].bar)}
        aria-hidden="true"
      />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg font-semibold tracking-tight">{label}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Users className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {table.capacity} lugares · {table.area}
            </span>
          </p>
        </div>
        <StatusBadge status={table.status} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Ocupação</dt>
          <dd className="font-medium tabular-nums">{table.occupiedAt ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Liberação</dt>
          <dd className="font-medium tabular-nums">{table.releasedAt ?? "—"}</dd>
        </div>
      </dl>

      <p className="mt-2 min-h-5 text-xs text-muted-foreground">
        {table.status === "ocupada" && table.occupiedAt
          ? `Ocupada há ${minutesSince(table.occupiedAt, now)} min${
              table.partySize ? ` · ${table.partySize} pessoas` : ""
            }`
          : ""}
      </p>

      <div className="mt-2 flex justify-end"><RecordActions entity="tables" id={table.id}/></div>
      <Select
        value={table.status}
        onValueChange={(value) => {
          if (isTableStatus(value)) onStatusChange(value);
        }}
      >
        <SelectTrigger className="mt-2 w-full" aria-label={`Status da ${label}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TABLE_STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              {TABLE_STATUS_LABEL[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </article>
  );
}
