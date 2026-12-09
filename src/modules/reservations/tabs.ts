export const RESERVATION_TABS = ["reservas", "fila", "historico"] as const;
export type ReservationsTab = (typeof RESERVATION_TABS)[number];

export function isReservationsTab(value: unknown): value is ReservationsTab {
  return typeof value === "string" && (RESERVATION_TABS as readonly string[]).includes(value);
}
