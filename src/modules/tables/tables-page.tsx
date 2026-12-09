import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { chip, chipActive, chipIdle } from "@/components/chip-styles";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { countByStatus } from "@/lib/operations/metrics";
import { cn } from "@/lib/utils";
import { TABLE_STATUS_LABEL } from "@/modules/shared/labels";
import { useRestaurant } from "@/modules/shared/restaurant-provider";
import { TABLE_STATUSES, type TableStatus } from "@/modules/shared/types";

import { EventsLog } from "./events-log";
import { NewTableDialog } from "./new-table-dialog";
import { TableCard } from "./table-card";


export function TablesPage({ statusFilter }: { statusFilter: TableStatus | undefined }) {
  const { state, setTableStatus } = useRestaurant();
  const counts = countByStatus(state.tables);
  const visible = statusFilter
    ? state.tables.filter((table) => table.status === statusFilter)
    : state.tables;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Gestão de mesas"
        title="Mesas do salão"
        description="Cadastre mesas, acompanhe a capacidade e altere o status. Cada ocupação e liberação fica registrada com o horário."
        actions={<NewTableDialog />}
      />

      <nav aria-label="Filtrar por status" className="flex flex-wrap gap-2">
        <Link to="/mesas" search={(prev) => ({ restaurant: prev.restaurant })} className={cn(chip, statusFilter ? chipIdle : chipActive)}>
          Todas
          <span className="tabular-nums opacity-70">{state.tables.length}</span>
        </Link>
        {TABLE_STATUSES.map((status) => (
          <Link
            key={status}
            to="/mesas"
            search={(prev) => ({ restaurant: prev.restaurant, status })}
            className={cn(chip, statusFilter === status ? chipActive : chipIdle)}
          >
            {TABLE_STATUS_LABEL[status]}
            <span className="tabular-nums opacity-70">{counts[status]}</span>
          </Link>
        ))}
      </nav>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
          Nenhuma mesa com este status no momento.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              now={state.now}
              onStatusChange={async (status) => {
                if (!(await setTableStatus(table.id, status))) return;
                toast.success(`Mesa ${table.number}: ${TABLE_STATUS_LABEL[status].toLowerCase()}`);
              }}
            />
          ))}
        </div>
      )}

      <Panel
        title="Movimentações"
        description="Histórico de mudanças de status, da mais recente para a mais antiga."
      >
        <EventsLog events={state.events} />
      </Panel>
    </div>
  );
}
