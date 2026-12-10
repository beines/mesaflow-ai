import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { chip, chipActive, chipIdle } from "@/components/chip-styles";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { toMinutes } from "@/lib/operations/time";
import { cn } from "@/lib/utils";
import { QUEUE_STATUS_LABEL, RESERVATION_STATUS_LABEL } from "@/modules/shared/labels";
import { useRestaurant } from "@/modules/shared/restaurant-provider";
import {
  isOpenQueueEntry,
  isOpenReservation,
  type QueueEntry,
  type QueueStatus,
  type Reservation,
  type ReservationStatus,
} from "@/modules/shared/types";

import { NewQueueDialog } from "./new-queue-dialog";
import { NewReservationDialog } from "./new-reservation-dialog";
import { QueueTable } from "./queue-table";
import { ReservationsTable } from "./reservations-table";
import type { ReservationsTab } from "./tabs";

export function ReservationsPage({ tab }: { tab: ReservationsTab }) {
  const { state, snapshot, setReservationStatus, setQueueStatus } = useRestaurant();

  const byTime = [...state.reservations].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
  const openReservations = byTime.filter((r) => isOpenReservation(r.status));
  const closedReservations = byTime.filter((r) => !isOpenReservation(r.status));
  const openQueue = state.queue.filter((entry) => isOpenQueueEntry(entry.status));
  const closedQueue = [
    ...state.queue.filter((entry) => !isOpenQueueEntry(entry.status)),
    ...snapshot.queueHistory,
  ];

  async function changeReservation(reservation: Reservation, status: ReservationStatus) {
    if (!(await setReservationStatus(reservation.id, status))) return;
    toast.success(`${reservation.guestName}: ${RESERVATION_STATUS_LABEL[status].toLowerCase()}`);
  }

  async function changeQueue(entry: QueueEntry, status: QueueStatus) {
    if (!(await setQueueStatus(entry.id, status))) return;
    toast.success(`${entry.guestName}: ${QUEUE_STATUS_LABEL[status].toLowerCase()}`);
  }

  const tabs: Array<{ id: ReservationsTab; label: string; count: number }> = [
    { id: "reservas", label: "Reservas", count: openReservations.length },
    { id: "fila", label: "Fila", count: openQueue.length },
    { id: "historico", label: "Histórico", count: closedReservations.length + closedQueue.length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Reservas e filas"
        title="Atendimentos de hoje"
        description="Crie reservas, registre grupos na fila e atualize o status de cada atendimento. Os encerrados ficam no histórico."
        actions={
          <>
            <NewQueueDialog />
            <NewReservationDialog />
          </>
        }
      />

      <nav aria-label="Seções" className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Link
            key={item.id}
            to="/reservas"
            search={(prev) => ({
              restaurant: prev.restaurant,
              ...(item.id === "reservas" ? {} : { aba: item.id }),
            })}
            className={cn(chip, tab === item.id ? chipActive : chipIdle)}
          >
            {item.label}
            <span className="tabular-nums opacity-70">{item.count}</span>
          </Link>
        ))}
      </nav>

      {tab === "reservas" ? (
        <Panel title="Reservas em aberto" description="Confirmadas e pendentes, por horário.">
          <ReservationsTable
            reservations={openReservations}
            emptyMessage="Nenhuma reserva em aberto."
            onStatusChange={changeReservation}
          />
        </Panel>
      ) : null}

      {tab === "fila" ? (
        <Panel
          title="Fila de espera"
          description="Grupos aguardando ou já chamados, por ordem de chegada."
        >
          <QueueTable
            entries={openQueue}
            now={state.now}
            emptyMessage="Ninguém na fila."
            onStatusChange={changeQueue}
          />
        </Panel>
      ) : null}

      {tab === "historico" ? (
        <>
          <Panel
            title="Reservas encerradas"
            description="Concluídas, canceladas e não comparecimentos."
          >
            <ReservationsTable
              reservations={closedReservations}
              emptyMessage="Nenhuma reserva encerrada."
              onStatusChange={changeReservation}
            />
          </Panel>
          <Panel
            title="Fila encerrada"
            description="Grupos atendidos ou que desistiram, com o tempo que esperaram."
          >
            <QueueTable
              entries={closedQueue}
              now={state.now}
              emptyMessage="Nenhum atendimento de fila encerrado."
              onStatusChange={changeQueue}
            />
          </Panel>
        </>
      ) : null}
    </div>
  );
}
