import { createFileRoute } from "@tanstack/react-router";

import { DashboardPage } from "@/modules/dashboard/dashboard-page";

const title = "Dashboard — MesaFlow AI";
const description =
  "Ocupação das mesas, fila de espera e reservas do restaurante em um painel de indicadores.";

export const Route = createFileRoute("/_authenticated/")({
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
  component: DashboardPage,
});
