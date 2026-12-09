import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { TableEvent } from "@/modules/shared/types";

import { StatusBadge } from "./status-badge";

export function EventsLog({ events }: { events: TableEvent[] }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Horário</TableHead>
            <TableHead>Mesa</TableHead>
            <TableHead>De</TableHead>
            <TableHead>Para</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell className="font-medium tabular-nums">{event.time}</TableCell>
              <TableCell>Mesa {String(event.tableNumber).padStart(2, "0")}</TableCell>
              <TableCell>
                {event.from ? (
                  <StatusBadge status={event.from} />
                ) : (
                  <span className="text-sm text-muted-foreground">Cadastro</span>
                )}
              </TableCell>
              <TableCell>
                <StatusBadge status={event.to} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
