import {
  isOpenQueueEntry,
  type QueueStatus,
  type ReservationStatus,
  type RestaurantState,
  type RestaurantTable,
  type TableEvent,
  type TableStatus,
} from "./types";

export type RestaurantAction =
  | { type: "addTable"; number: number; capacity: number; area: string }
  | { type: "setTableStatus"; tableId: string; status: TableStatus }
  | {
      type: "addReservation";
      guestName: string;
      time: string;
      partySize: number;
      status: ReservationStatus;
    }
  | { type: "setReservationStatus"; reservationId: string; status: ReservationStatus }
  | { type: "addQueueEntry"; guestName: string; partySize: number }
  | { type: "setQueueStatus"; entryId: string; status: QueueStatus };

function nextEvent(
  state: RestaurantState,
  tableNumber: number,
  from: TableStatus | null,
  to: TableStatus,
): TableEvent {
  return { id: `mov-${state.events.length + 1}`, time: state.now, tableNumber, from, to };
}

/** Pure state transitions: no clock reads, no random ids, so it runs the same anywhere. */
export function restaurantReducer(
  state: RestaurantState,
  action: RestaurantAction,
): RestaurantState {
  switch (action.type) {
    case "addTable": {
      if (state.tables.some((table) => table.number === action.number)) return state;
      const table: RestaurantTable = {
        id: `mesa-${action.number}`,
        number: action.number,
        capacity: action.capacity,
        area: action.area,
        status: "disponivel",
        partySize: null,
        occupiedAt: null,
        releasedAt: null,
      };
      return {
        ...state,
        tables: [...state.tables, table].sort((a, b) => a.number - b.number),
        events: [nextEvent(state, table.number, null, "disponivel"), ...state.events],
      };
    }
    case "setTableStatus": {
      const current = state.tables.find((table) => table.id === action.tableId);
      if (!current || current.status === action.status) return state;
      const updated: RestaurantTable = { ...current, status: action.status };
      if (action.status === "ocupada") {
        // A new sitting starts: stamp the occupation and clear the previous release.
        updated.occupiedAt = state.now;
        updated.releasedAt = null;
      } else if (current.status === "ocupada") {
        updated.releasedAt = state.now;
        updated.partySize = null;
      }
      return {
        ...state,
        tables: state.tables.map((table) => (table.id === current.id ? updated : table)),
        events: [nextEvent(state, current.number, current.status, action.status), ...state.events],
      };
    }
    case "addReservation":
      return {
        ...state,
        reservations: [
          ...state.reservations,
          {
            id: `res-${state.reservations.length + 1}`,
            guestName: action.guestName,
            time: action.time,
            partySize: action.partySize,
            status: action.status,
            tableNumber: null,
          },
        ],
      };
    case "setReservationStatus":
      return {
        ...state,
        reservations: state.reservations.map((reservation) =>
          reservation.id === action.reservationId
            ? { ...reservation, status: action.status }
            : reservation,
        ),
      };
    case "addQueueEntry":
      // A group always joins at the end of the queue, stamped with the current clock.
      return {
        ...state,
        queue: [
          ...state.queue,
          {
            id: `fila-${state.queue.length + 1}`,
            guestName: action.guestName,
            partySize: action.partySize,
            joinedAt: state.now,
            closedAt: null,
            status: "aguardando",
          },
        ],
      };
    case "setQueueStatus":
      return {
        ...state,
        queue: state.queue.map((entry) =>
          entry.id === action.entryId
            ? {
                ...entry,
                status: action.status,
                closedAt: isOpenQueueEntry(action.status) ? null : state.now,
              }
            : entry,
        ),
      };
  }
}
