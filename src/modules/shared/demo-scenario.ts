import type { TableStatus } from "./types";

export const DEMO_RESTAURANT_ID = "11111111-1111-4111-8111-111111111111";
export const DEMO_RESTAURANT_NAME = "Restaurante Modelo";
export const DEMO_CLEANING_MINUTES = 5;
export const DEMO_RESERVATION_IDS = [
  "33333333-3333-4333-8333-000000000001",
  "33333333-3333-4333-8333-000000000002",
  "33333333-3333-4333-8333-000000000003",
] as const;
export const DEMO_QUEUE_IDS = [
  "44444444-4444-4444-8444-000000000001",
  "44444444-4444-4444-8444-000000000002",
  "44444444-4444-4444-8444-000000000003",
] as const;

export interface DemoTableSeed {
  number: number;
  capacity: number;
  area: string;
  status: TableStatus;
  partySize: number | null;
  occupiedAt: string | null;
  releasedAt: string | null;
}

export interface DemoReservationSeed {
  id: (typeof DEMO_RESERVATION_IDS)[number];
  guestName: string;
  partySize: number;
  reservationTime: string;
  tableNumber: number | null;
}

export interface DemoQueueSeed {
  id: (typeof DEMO_QUEUE_IDS)[number];
  guestName: string;
  partySize: number;
  arrivalTime: string;
}

export interface DemoScenario {
  restoredAt: string;
  tables: DemoTableSeed[];
  reservations: DemoReservationSeed[];
  queue: DemoQueueSeed[];
  /** Suggested simulator input; the database does not store a per-table cleaning deadline. */
  cleaningMinutes: number;
}

function offsetFrom(now: Date, minutes: number): string {
  return new Date(now.getTime() + minutes * 60_000).toISOString();
}

function localDate(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

function queueArrival(now: Date, minutesAgo: number, timeZone: string): string {
  const arrival = new Date(offsetFrom(now, -minutesAgo));
  return localDate(arrival, timeZone) === localDate(now, timeZone)
    ? arrival.toISOString()
    : now.toISOString();
}

export function createDemoScenario(now = new Date(), timeZone = "America/Sao_Paulo"): DemoScenario {
  const restoredAt = now.toISOString();
  const tableRows: Array<
    [number, number, string, TableStatus, number | null, number | null, number | null]
  > = [
    [1, 2, "Salão", "ocupada", 2, -45, null],
    [2, 2, "Salão", "ocupada", 2, -70, null],
    [3, 2, "Salão", "disponivel", null, null, null],
    [4, 2, "Varanda", "ocupada", 2, -32, null],
    [5, 2, "Varanda", "limpeza", null, null, 0],
    [6, 2, "Varanda", "disponivel", null, null, null],
    [7, 4, "Salão", "ocupada", 4, -55, null],
    [8, 4, "Salão", "ocupada", 3, -25, null],
    [9, 4, "Salão", "reservada", null, null, null],
    [10, 4, "Salão", "disponivel", null, null, null],
    [11, 4, "Salão", "disponivel", null, null, null],
    [12, 4, "Varanda", "ocupada", 4, -40, null],
    [13, 4, "Varanda", "disponivel", null, null, null],
    [14, 4, "Varanda", "limpeza", null, null, -3],
    [15, 6, "Salão", "ocupada", 5, -30, null],
    [16, 6, "Salão", "disponivel", null, null, null],
    [17, 6, "Mezanino", "reservada", null, null, null],
    [18, 6, "Mezanino", "disponivel", null, null, null],
    [19, 8, "Mezanino", "reservada", null, null, null],
    [20, 8, "Mezanino", "disponivel", null, null, null],
    // The current database has no "bloqueada" status; this seat is reserved as a safe fallback.
    [21, 4, "Mezanino", "reservada", null, null, null],
  ];

  return {
    restoredAt,
    tables: tableRows.map(([number, capacity, area, status, partySize, occupied, released]) => ({
      number,
      capacity,
      area,
      status,
      partySize,
      occupiedAt: occupied === null ? null : offsetFrom(now, occupied),
      releasedAt: released === null ? null : offsetFrom(now, released),
    })),
    reservations: [
      {
        id: DEMO_RESERVATION_IDS[0],
        guestName: "Cliente Demonstração 1",
        partySize: 2,
        reservationTime: offsetFrom(now, 15),
        tableNumber: 9,
      },
      {
        id: DEMO_RESERVATION_IDS[1],
        guestName: "Grupo Horizonte",
        partySize: 4,
        reservationTime: offsetFrom(now, 45),
        tableNumber: 17,
      },
      {
        id: DEMO_RESERVATION_IDS[2],
        guestName: "Grupo Aurora",
        partySize: 5,
        reservationTime: offsetFrom(now, 90),
        tableNumber: 19,
      },
    ],
    queue: [
      {
        id: DEMO_QUEUE_IDS[0],
        guestName: "Grupo Azul",
        partySize: 2,
        arrivalTime: queueArrival(now, 18, timeZone),
      },
      {
        id: DEMO_QUEUE_IDS[1],
        guestName: "Grupo Coral",
        partySize: 4,
        arrivalTime: queueArrival(now, 11, timeZone),
      },
      {
        id: DEMO_QUEUE_IDS[2],
        guestName: "Grupo Verde",
        partySize: 5,
        arrivalTime: queueArrival(now, 4, timeZone),
      },
    ],
    cleaningMinutes: DEMO_CLEANING_MINUTES,
  };
}
