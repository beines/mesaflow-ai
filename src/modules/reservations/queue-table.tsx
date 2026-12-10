import { RecordActions } from "@/components/record-actions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { minutesSince } from "@/lib/operations/time";
import { QUEUE_STATUS_LABEL } from "@/modules/shared/labels";
import {
  QUEUE_STATUSES,
  isQueueStatus,
  type QueueEntry,
  type QueueStatus,
} from "@/modules/shared/types";

export function QueueTable({
  entries,
  now,
  emptyMessage,
  onStatusChange,
}: {
  entries: QueueEntry[];
  now: string;
  emptyMessage: string;
  onStatusChange: (entry: QueueEntry, status: QueueStatus) => void;
}) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Cliente</TableHead>
            <TableHead>Pessoas</TableHead>
            <TableHead>Chegada</TableHead>
            <TableHead>Espera</TableHead>
            <TableHead className="w-48">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell className="font-medium">{entry.guestName}</TableCell>
              <TableCell className="tabular-nums">{entry.partySize}</TableCell>
              <TableCell className="tabular-nums">
                {entry.joinedAt}
                {entry.historicalDate ? (
                  <span className="block text-xs text-muted-foreground">
                    {entry.historicalDate}
                  </span>
                ) : null}
              </TableCell>
              <TableCell className="tabular-nums">
                {entry.waitMinutes === null
                  ? "—"
                  : `${Math.round(entry.waitMinutes ?? minutesSince(entry.joinedAt, entry.closedAt ?? now))} min`}
              </TableCell>
              <TableCell>
                {entry.previousDayOpen ? (
                  <span className="text-sm text-muted-foreground">
                    {QUEUE_STATUS_LABEL[entry.status]} · dia anterior
                  </span>
                ) : (
                  <>
                    <Select
                      value={entry.status}
                      onValueChange={(value) => {
                        if (isQueueStatus(value)) onStatusChange(entry, value);
                      }}
                    >
                      <SelectTrigger
                        className="w-44"
                        aria-label={`Status de ${entry.guestName} na fila`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {QUEUE_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {QUEUE_STATUS_LABEL[status]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <RecordActions entity="queue" id={entry.id} />
                  </>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
