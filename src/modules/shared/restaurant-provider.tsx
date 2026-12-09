import { createContext, useContext, useMemo, useReducer, type ReactNode } from "react";

import { demoState } from "./demo-data";
import { restaurantReducer } from "./restaurant-state";
import type { QueueStatus, ReservationStatus, RestaurantState, TableStatus } from "./types";

interface RestaurantContextValue {
  state: RestaurantState;
  addTable: (input: { number: number; capacity: number; area: string }) => void;
  setTableStatus: (tableId: string, status: TableStatus) => void;
  addReservation: (input: {
    guestName: string;
    time: string;
    partySize: number;
    status: ReservationStatus;
  }) => void;
  setReservationStatus: (reservationId: string, status: ReservationStatus) => void;
  addQueueEntry: (input: { guestName: string; partySize: number }) => void;
  setQueueStatus: (entryId: string, status: QueueStatus) => void;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export function RestaurantProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(restaurantReducer, demoState);

  const value = useMemo<RestaurantContextValue>(
    () => ({
      state,
      addTable: (input) => dispatch({ type: "addTable", ...input }),
      setTableStatus: (tableId, status) => dispatch({ type: "setTableStatus", tableId, status }),
      addReservation: (input) => dispatch({ type: "addReservation", ...input }),
      setReservationStatus: (reservationId, status) =>
        dispatch({ type: "setReservationStatus", reservationId, status }),
      addQueueEntry: (input) => dispatch({ type: "addQueueEntry", ...input }),
      setQueueStatus: (entryId, status) => dispatch({ type: "setQueueStatus", entryId, status }),
    }),
    [state],
  );

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}

export function useRestaurant(): RestaurantContextValue {
  const value = useContext(RestaurantContext);
  if (!value) throw new Error("useRestaurant must be used inside RestaurantProvider");
  return value;
}
