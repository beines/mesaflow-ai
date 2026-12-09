import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarCheck,
  CircleCheck,
  Hourglass,
  LayoutGrid,
  Timer,
  Users,
  UtensilsCrossed,
} from "lucide-react";

import { KpiCard } from "@/components/kpi-card";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { computeDashboardMetrics, countByStatus, toPercent } from "@/lib/operations/metrics";
import { minutesSince, toMinutes } from "@/lib/operations/time";
import { RESERVATION_STATUS_LABEL } from "@/modules/shared/labels";
import { useRestaurant } from "@/modules/shared/restaurant-provider";

import { OccupancyChart } from "./occupancy-chart";
import { StatusBreakdown } from "./status-breakdown";

export function DashboardPage() {
  const { state } = useRestaurant();
  const metrics = computeDashboardMetrics(state);
  const occupancy = toPercent(metrics.occupancyRate);
  const counts = countByStatus(state.tables);

  const points = [...state.occupancyHistory, { time: state.now, rate: occupancy }];
  const upcoming = state.reservations
    .filter((r) => r.status === "confirmada" || r.status === "pendente")
    .sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
  const waiting = state.queue.filter((entry) => entry.status === "aguardando");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Dashboard"
        title="Visão da operação"
        description={`Situação do salão às ${state.now}, dados do restaurante no Lovable Cloud.`}
        actions={
          <Button asChild variant="outline">
            <Link to="/mesas" search={(prev) => ({ restaurant: prev.restaurant })}>
              Gerenciar mesas
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="col-span-2 rounded-xl bg-sidebar p-5 text-sidebar-foreground shadow-xs">
          <p className="text-sm font-medium text-sidebar-foreground/70">Taxa de ocupação</p>
          <p
            data-testid="kpi-ocupacao"
            className="mt-2 font-display text-5xl font-semibold tracking-tight tabular-nums"
          >
            {occupancy}
            <span className="ml-1 text-2xl text-sidebar-foreground/60">%</span>
          </p>
          <div
            className="mt-4 h-2 overflow-hidden rounded-full bg-sidebar-accent"
            role="progressbar"
            aria-label="Taxa de ocupação"
            aria-valuenow={occupancy}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${occupancy}%` }} />
          </div>
          <p className="mt-3 text-xs text-sidebar-foreground/60">
            {metrics.occupiedTables} de {metrics.totalTables} mesas ocupadas · {metrics.seatedGuests}{" "}
            de {metrics.totalSeats} lugares
          </p>
        </div>

        <KpiCard
          label="Total de mesas"
          value={String(metrics.totalTables)}
          hint={`${metrics.totalSeats} lugares no salão`}
          icon={LayoutGrid}
        />
        <KpiCard
          label="Mesas ocupadas"
          value={String(metrics.occupiedTables)}
          hint={`${metrics.reservedTables} reservadas · ${metrics.cleaningTables} em limpeza`}
          icon={UtensilsCrossed}
        />
        <KpiCard
          label="Mesas disponíveis"
          value={String(metrics.availableTables)}
          hint="Prontas para receber clientes"
          icon={CircleCheck}
        />
        <KpiCard
          label="Pessoas aguardando"
          value={String(metrics.peopleWaiting)}
          hint={`${metrics.groupsWaiting} grupos na fila`}
          icon={Users}
        />
        <KpiCard
          label="Tempo médio de espera"
          value={String(Math.round(metrics.averageWaitMinutes))}
          unit="min"
          hint="Média dos grupos que ainda aguardam"
          icon={Timer}
        />
        <KpiCard
          label="Reservas confirmadas"
          value={String(metrics.confirmedReservations)}
          hint="Para o serviço de hoje"
          icon={CalendarCheck}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Evolução da ocupação"
          description="Percentual de mesas ocupadas ao longo do dia. O último ponto é o momento atual."
          className="lg:col-span-2"
        >
          <OccupancyChart points={points} />
        </Panel>
        <Panel title="Mesas por status" description="Distribuição agora.">
          <StatusBreakdown counts={counts} total={metrics.totalTables} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Próximas reservas"
          description="Confirmadas e pendentes para hoje."
          action={
            <Link to="/reservas" search={(prev) => ({ restaurant: prev.restaurant })} className="text-sm font-medium text-primary hover:underline">
              Ver reservas
            </Link>
          }
        >
          <ul className="divide-y">
            {upcoming.map((reservation) => (
              <li
                key={reservation.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <span className="font-display text-sm font-semibold tabular-nums">
                  {reservation.time}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{reservation.guestName}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {reservation.partySize} pessoas ·{" "}
                    {reservation.tableNumber ? `Mesa ${reservation.tableNumber}` : "Mesa a definir"}
                  </span>
                </span>
                <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {RESERVATION_STATUS_LABEL[reservation.status]}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Fila agora"
          description="Grupos aguardando mesa, por ordem de chegada."
          action={
            <Link
              to="/reservas"
              search={(prev) => ({ restaurant: prev.restaurant, aba: "fila" })}
              className="text-sm font-medium text-primary hover:underline"
            >
              Ver fila
            </Link>
          }
        >
          {waiting.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ninguém na fila.</p>
          ) : (
            <ul className="divide-y">
              {waiting.map((entry, index) => (
                <li
                  key={entry.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{entry.guestName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {entry.partySize} pessoas · chegou às {entry.joinedAt}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-sm font-medium tabular-nums">
                    <Hourglass className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    {Math.round(entry.waitMinutes ?? minutesSince(entry.joinedAt, state.now))} min
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
