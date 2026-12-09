import type {
  QueueEntry,
  Reservation,
  RestaurantTable,
  TableStatus,
} from "@/modules/shared/types";

import { minutesSince } from "./time";

// Operational math only. Nothing here calls or depends on an AI model.

export interface DashboardMetrics {
  totalTables: number;
  occupiedTables: number;
  availableTables: number;
  reservedTables: number;
  cleaningTables: number;
  /** Occupied tables over total tables, 0-1. */
  occupancyRate: number;
  totalSeats: number;
  seatedGuests: number;
  groupsWaiting: number;
  peopleWaiting: number;
  /** Mean time the groups still waiting have spent in the queue. */
  averageWaitMinutes: number;
  confirmedReservations: number;
}

export function countByStatus(tables: RestaurantTable[]): Record<TableStatus, number> {
  const counts: Record<TableStatus, number> = {
    disponivel: 0,
    ocupada: 0,
    reservada: 0,
    limpeza: 0,
  };
  for (const table of tables) counts[table.status] += 1;
  return counts;
}

export function computeDashboardMetrics(input: {
  tables: RestaurantTable[];
  queue: QueueEntry[];
  reservations: Reservation[];
  now: string;
}): DashboardMetrics {
  const counts = countByStatus(input.tables);
  const totalTables = input.tables.length;
  const waiting = input.queue.filter((entry) => entry.status === "aguardando");
  const totalWait = waiting.reduce((sum, entry) => sum + (entry.waitMinutes ?? minutesSince(entry.joinedAt, input.now)), 0);

  return {
    totalTables,
    occupiedTables: counts.ocupada,
    availableTables: counts.disponivel,
    reservedTables: counts.reservada,
    cleaningTables: counts.limpeza,
    occupancyRate: totalTables === 0 ? 0 : counts.ocupada / totalTables,
    totalSeats: input.tables.reduce((sum, table) => sum + table.capacity, 0),
    seatedGuests: input.tables.reduce((sum, table) => sum + (table.partySize ?? 0), 0),
    groupsWaiting: waiting.length,
    peopleWaiting: waiting.reduce((sum, entry) => sum + entry.partySize, 0),
    averageWaitMinutes: waiting.length === 0 ? 0 : totalWait / waiting.length,
    confirmedReservations: input.reservations.filter((r) => r.status === "confirmada").length,
  };
}

export function toPercent(rate: number): number {
  return Math.round(rate * 100);
}
