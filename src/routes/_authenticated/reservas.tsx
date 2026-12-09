import { createFileRoute } from "@tanstack/react-router";

import { ReservationsPage } from "@/modules/reservations/reservations-page";
import { isReservationsTab, type ReservationsTab } from "@/modules/reservations/tabs";

const title = "Reservas e filas — MesaFlow AI";
const description =
  "Crie reservas, registre grupos na fila de espera, atualize os atendimentos e consulte o histórico.";

export const Route = createFileRoute("/_authenticated/reservas")({
  validateSearch: (search: Record<string, unknown>): { aba?: ReservationsTab } => {
    const aba = search["aba"];
    return isReservationsTab(aba) ? { aba } : {};
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReservasRoute,
});

function ReservasRoute() {
  const { aba } = Route.useSearch();
  return <ReservationsPage tab={aba ?? "reservas"} />;
}
