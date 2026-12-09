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
import { RESERVATION_STATUS_LABEL } from "@/modules/shared/labels";
import {
  RESERVATION_STATUSES,
  isReservationStatus,
  type Reservation,
  type ReservationStatus,
} from "@/modules/shared/types";

export function ReservationsTable({
  reservations,
  emptyMessage,
  onStatusChange,
}: {
  reservations: Reservation[];
  emptyMessage: string;
  onStatusChange: (reservation: Reservation, status: ReservationStatus) => void;
}) {
  if (reservations.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Horário</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Pessoas</TableHead>
            <TableHead>Mesa</TableHead>
            <TableHead className="w-48">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reservations.map((reservation) => (
            <TableRow key={reservation.id}>
              <TableCell className="font-display font-semibold tabular-nums">
                {reservation.time}
              </TableCell>
              <TableCell className="font-medium">{reservation.guestName}</TableCell>
              <TableCell className="tabular-nums">{reservation.partySize}</TableCell>
              <TableCell className="text-muted-foreground">
                {reservation.tableNumber ? `Mesa ${reservation.tableNumber}` : "A definir"}
              </TableCell>
              <TableCell>
                <Select
                  value={reservation.status}
                  onValueChange={(value) => {
                    if (isReservationStatus(value)) onStatusChange(reservation, value);
                  }}
                >
                  <SelectTrigger
                    className="w-44"
                    aria-label={`Status da reserva de ${reservation.guestName}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESERVATION_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {RESERVATION_STATUS_LABEL[status]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <RecordActions entity="reservations" id={reservation.id}/>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
