// Domain types. Field names mirror the rows a future Lovable Cloud table would hold,
// so swapping the demo source for a database needs no change in the screens.

export const TABLE_STATUSES = ["disponivel", "ocupada", "reservada", "limpeza"] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];

export function isTableStatus(value: unknown): value is TableStatus {
  return typeof value === "string" && (TABLE_STATUSES as readonly string[]).includes(value);
}

/** Clock time of the service day, "HH:mm". */
export type ClockTime = string;

export interface RestaurantTable {
  id: string;
  number: number;
  capacity: number;
  area: string;
  status: TableStatus;
  partySize: number | null;
  occupiedAt: ClockTime | null;
  releasedAt: ClockTime | null;
}

export const RESERVATION_STATUSES = [
  "confirmada",
  "pendente",
  "concluida",
  "cancelada",
  "no_show",
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export function isReservationStatus(value: unknown): value is ReservationStatus {
  return typeof value === "string" && (RESERVATION_STATUSES as readonly string[]).includes(value);
}

/** A reservation still to be honoured today. */
export function isOpenReservation(status: ReservationStatus): boolean {
  return status === "confirmada" || status === "pendente";
}

export interface Reservation {
  id: string;
  guestName: string;
  time: ClockTime;
  partySize: number;
  status: ReservationStatus;
  tableNumber: number | null;
}

export const QUEUE_STATUSES = ["aguardando", "chamado", "atendido", "desistiu"] as const;
export type QueueStatus = (typeof QUEUE_STATUSES)[number];

export function isQueueStatus(value: unknown): value is QueueStatus {
  return typeof value === "string" && (QUEUE_STATUSES as readonly string[]).includes(value);
}

/** A group still in the queue (waiting or already called to a table). */
export function isOpenQueueEntry(status: QueueStatus): boolean {
  return status === "aguardando" || status === "chamado";
}

export interface QueueEntry {
  id: string;
  guestName: string;
  partySize: number;
  joinedAt: ClockTime;
  waitMinutes?: number | null;
  historicalDate?: string;
  previousDayOpen?: boolean;
  /** When the group was seated or gave up; null while still in the queue. */
  closedAt: ClockTime | null;
  status: QueueStatus;
}

export interface TableEvent {
  id: string;
  time: ClockTime;
  tableNumber: number;
  from: TableStatus | null;
  to: TableStatus;
}

export interface OccupancyPoint {
  time: ClockTime;
  /** Occupancy in percent, 0-100. */
  rate: number;
}

export interface RestaurantState {
  restaurantName: string;
  /** Clock of the demonstration service; every action is stamped with it. */
  now: ClockTime;
  areas: string[];
  tables: RestaurantTable[];
  reservations: Reservation[];
  queue: QueueEntry[];
  events: TableEvent[];
  occupancyHistory: OccupancyPoint[];
}
