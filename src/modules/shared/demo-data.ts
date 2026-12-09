import type {
  ClockTime,
  RestaurantState,
  RestaurantTable,
  TableStatus,
} from "./types";

// DEMONSTRAÇÃO: every value below is fictional. No real customer or partner data.

type TableRow = [
  number: number,
  capacity: number,
  area: string,
  status: TableStatus,
  partySize: number | null,
  occupiedAt: ClockTime | null,
  releasedAt: ClockTime | null,
];

const TABLE_ROWS: TableRow[] = [
  [1, 2, "Salão", "ocupada", 2, "19:40", null],
  [2, 2, "Salão", "ocupada", 2, "19:55", null],
  [3, 2, "Salão", "disponivel", null, null, null],
  [4, 2, "Varanda", "ocupada", 2, "20:00", null],
  [5, 2, "Varanda", "limpeza", null, "18:30", "20:05"],
  [6, 2, "Varanda", "ocupada", 1, "19:20", null],
  [7, 4, "Salão", "ocupada", 4, "19:10", null],
  [8, 4, "Salão", "ocupada", 3, "19:30", null],
  [9, 4, "Salão", "reservada", null, null, null],
  [10, 4, "Salão", "ocupada", 4, "19:45", null],
  [11, 4, "Salão", "disponivel", null, null, null],
  [12, 4, "Varanda", "ocupada", 4, "19:05", null],
  [13, 4, "Varanda", "ocupada", 3, "19:50", null],
  [14, 4, "Varanda", "limpeza", null, "18:45", "20:10"],
  [15, 6, "Salão", "ocupada", 6, "19:15", null],
  [16, 6, "Salão", "ocupada", 5, "19:35", null],
  [17, 6, "Mezanino", "reservada", null, null, null],
  [18, 6, "Mezanino", "ocupada", 6, "19:00", null],
  [19, 8, "Mezanino", "ocupada", 7, "19:25", null],
  [20, 8, "Mezanino", "disponivel", null, null, null],
];

const tables: RestaurantTable[] = TABLE_ROWS.map(
  ([number, capacity, area, status, partySize, occupiedAt, releasedAt]) => ({
    id: `mesa-${number}`,
    number,
    capacity,
    area,
    status,
    partySize,
    occupiedAt,
    releasedAt,
  }),
);

export const demoState: RestaurantState = {
  restaurantName: "Restaurante Modelo",
  now: "20:15",
  areas: ["Salão", "Varanda", "Mezanino"],
  tables,
  reservations: [
    { id: "res-1", guestName: "Marina S.", time: "19:00", partySize: 4, status: "concluida", tableNumber: 12 },
    { id: "res-2", guestName: "Rafael T.", time: "19:30", partySize: 3, status: "concluida", tableNumber: 8 },
    { id: "res-3", guestName: "André F.", time: "20:00", partySize: 2, status: "no_show", tableNumber: null },
    { id: "res-4", guestName: "Beatriz L.", time: "20:30", partySize: 4, status: "confirmada", tableNumber: 9 },
    { id: "res-5", guestName: "Grupo Oliveira", time: "20:45", partySize: 6, status: "confirmada", tableNumber: 17 },
    { id: "res-6", guestName: "Thiago M.", time: "21:00", partySize: 2, status: "confirmada", tableNumber: null },
    { id: "res-7", guestName: "Camila R.", time: "21:15", partySize: 5, status: "pendente", tableNumber: null },
    { id: "res-8", guestName: "Eduardo P.", time: "21:30", partySize: 8, status: "confirmada", tableNumber: null },
  ],
  queue: [
    { id: "fila-1", guestName: "Lucas V.", partySize: 2, joinedAt: "19:40", closedAt: "20:00", status: "atendido" },
    { id: "fila-2", guestName: "Juliana C.", partySize: 2, joinedAt: "19:55", closedAt: null, status: "aguardando" },
    { id: "fila-3", guestName: "Família Costa", partySize: 4, joinedAt: "20:00", closedAt: null, status: "aguardando" },
    { id: "fila-4", guestName: "Pedro H.", partySize: 3, joinedAt: "20:05", closedAt: null, status: "aguardando" },
  ],
  events: [
    { id: "mov-3", time: "20:10", tableNumber: 14, from: "ocupada", to: "limpeza" },
    { id: "mov-2", time: "20:05", tableNumber: 5, from: "ocupada", to: "limpeza" },
    { id: "mov-1", time: "20:00", tableNumber: 4, from: "disponivel", to: "ocupada" },
  ],
  occupancyHistory: [
    { time: "11:00", rate: 10 },
    { time: "12:00", rate: 45 },
    { time: "13:00", rate: 75 },
    { time: "14:00", rate: 55 },
    { time: "15:00", rate: 25 },
    { time: "16:00", rate: 15 },
    { time: "17:00", rate: 20 },
    { time: "18:00", rate: 40 },
    { time: "19:00", rate: 60 },
    { time: "20:00", rate: 70 },
  ],
};
