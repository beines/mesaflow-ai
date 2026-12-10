import { describe, expect, it } from "vitest";
import { computeDashboardMetrics } from "@/lib/operations/metrics";
import { createDemoScenario, DEMO_RESTAURANT_ID } from "@/modules/shared/demo-scenario";

describe("restaurable demonstration scenario", () => {
  const now = new Date("2026-12-10T18:00:00.000Z");
  const scenario = createDemoScenario(now);

  it("targets the fixed demo restaurant and restores 21 tables with 88 seats", () => {
    expect(DEMO_RESTAURANT_ID).toBe("11111111-1111-4111-8111-111111111111");
    expect(scenario.tables).toHaveLength(21);
    expect(scenario.tables.reduce((total, table) => total + table.capacity, 0)).toBe(88);
    expect(scenario.tables.map((table) => table.number)).toEqual(
      Array.from({ length: 21 }, (_, index) => index + 1),
    );
  });

  it("uses only database-supported statuses with the required distribution", () => {
    const counts = scenario.tables.reduce<Record<string, number>>((result, table) => {
      result[table.status] = (result[table.status] ?? 0) + 1;
      return result;
    }, {});
    expect(counts["disponivel"]).toBe(8);
    expect(counts["ocupada"]).toBe(7);
    expect(counts["reservada"]).toBe(4);
    expect(counts["limpeza"]).toBe(2);
  });

  it("calculates occupation and reservation times relative to the supplied instant", () => {
    const byNumber = new Map(scenario.tables.map((table) => [table.number, table]));
    expect((now.getTime() - Date.parse(byNumber.get(1)!.occupiedAt!)) / 60_000).toBe(45);
    expect((now.getTime() - Date.parse(byNumber.get(2)!.occupiedAt!)) / 60_000).toBe(70);
    expect((Date.parse(byNumber.get(5)!.releasedAt!) - now.getTime()) / 60_000).toBe(0);
    expect(scenario.cleaningMinutes).toBe(5);
    expect(
      scenario.reservations.map(
        (reservation) => (Date.parse(reservation.reservationTime) - now.getTime()) / 60_000,
      ),
    ).toEqual([15, 45, 90]);
    expect(createDemoScenario(new Date(now.getTime() + 1_000)).restoredAt).not.toBe(
      scenario.restoredAt,
    );
  });

  it("creates three compatible future reservations with synthetic names", () => {
    expect(scenario.reservations).toHaveLength(3);
    const capacities = new Map(scenario.tables.map((table) => [table.number, table.capacity]));
    for (const reservation of scenario.reservations) {
      expect(capacities.get(reservation.tableNumber!)).toBeGreaterThanOrEqual(
        reservation.partySize,
      );
      expect(
        reservation.guestName.includes("Demonstração") || reservation.guestName.startsWith("Grupo"),
      ).toBe(true);
    }
  });

  it("creates three waiting groups totaling eleven people", () => {
    expect(scenario.queue.map((entry) => entry.partySize)).toEqual([2, 4, 5]);
    expect(scenario.queue.reduce((total, entry) => total + entry.partySize, 0)).toBe(11);
    const repeated = createDemoScenario(new Date(now.getTime() + 60_000));
    expect(repeated.reservations.map((entry) => entry.id)).toEqual(
      scenario.reservations.map((entry) => entry.id),
    );
    expect(repeated.queue.map((entry) => entry.id)).toEqual(
      scenario.queue.map((entry) => entry.id),
    );
  });

  it("keeps freshly restored queue groups on the restaurant-local service day near midnight", () => {
    const nearMidnight = new Date("2026-12-10T03:05:00.000Z");
    const localScenario = createDemoScenario(nearMidnight, "America/Sao_Paulo");
    const serviceDay = (instant: string) =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(instant));
    expect(
      localScenario.queue.every(
        (entry) => serviceDay(entry.arrivalTime) === serviceDay(nearMidnight.toISOString()),
      ),
    ).toBe(true);
  });

  it("feeds the restored table, queue, and reservation counts to dashboard metrics", () => {
    const metrics = computeDashboardMetrics({
      now: "12:00",
      tables: scenario.tables.map((table) => ({
        id: `table-${table.number}`,
        number: table.number,
        capacity: table.capacity,
        area: table.area,
        status: table.status,
        partySize: table.partySize,
        occupiedAt: null,
        releasedAt: null,
      })),
      queue: scenario.queue.map((entry) => ({
        id: entry.id,
        guestName: entry.guestName,
        partySize: entry.partySize,
        joinedAt: "11:50",
        closedAt: null,
        status: "aguardando" as const,
        waitMinutes: 10,
      })),
      reservations: scenario.reservations.map((entry) => ({
        id: entry.id,
        guestName: entry.guestName,
        time: "12:15",
        partySize: entry.partySize,
        status: "confirmada" as const,
        tableNumber: entry.tableNumber,
      })),
    });

    expect(metrics.totalTables).toBe(21);
    expect(metrics.totalSeats).toBe(88);
    expect([
      metrics.availableTables,
      metrics.occupiedTables,
      metrics.reservedTables,
      metrics.cleaningTables,
    ]).toEqual([8, 7, 4, 2]);
    expect(metrics.groupsWaiting).toBe(3);
    expect(metrics.peopleWaiting).toBe(11);
    expect(metrics.confirmedReservations).toBe(3);
  });
});
