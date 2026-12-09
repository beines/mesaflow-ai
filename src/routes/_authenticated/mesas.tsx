import { createFileRoute } from "@tanstack/react-router";

import { TablesPage } from "@/modules/tables/tables-page";
import { isTableStatus, type TableStatus } from "@/modules/shared/types";

const title = "Gestão de mesas — MesaFlow AI";
const description =
  "Cadastre mesas, informe a capacidade e acompanhe o status e os horários de ocupação e liberação.";

export const Route = createFileRoute("/_authenticated/mesas")({
  validateSearch: (search: Record<string, unknown>): { status?: TableStatus } => {
    const status = search["status"];
    return isTableStatus(status) ? { status } : {};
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
  component: MesasRoute,
});

function MesasRoute() {
  const { status } = Route.useSearch();
  return <TablesPage statusFilter={status} />;
}
