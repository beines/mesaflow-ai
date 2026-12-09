import { describe, expect, it } from "vitest";

import { computeDashboardMetrics } from "@/lib/operations/metrics";
import { demoState } from "@/modules/shared/demo-data";
import { restaurantReducer } from "@/modules/shared/restaurant-state";

describe("dashboard metrics", () => {
  const metrics = computeDashboardMetrics(demoState);

  it("counts tables by status", () => {
    expect(metrics.totalTables).toBe(20);
    expect(metrics.occupiedTables).toBe(13);
    expect(metrics.availableTables).toBe(3);
  });

  it("measures occupancy as occupied tables over total tables", () => {
    expect(metrics.occupancyRate).toBeCloseTo(0.65);
  });

  it("counts only the people still waiting in the queue", () => {
    expect(metrics.peopleWaiting).toBe(9);
  });

  it("averages the wait of the groups still waiting", () => {
    // joined 19:55, 20:00 and 20:05 with the clock at 20:15
    expect(metrics.averageWaitMinutes).toBe(15);
  });

  it("counts only confirmed reservations", () => {
    expect(metrics.confirmedReservations).toBe(4);
  });
});

describe("table status changes", () => {
  it("records the occupation time when a table becomes occupied", () => {
    const next = restaurantReducer(demoState, {
      type: "setTableStatus",
      tableId: "mesa-3",
      status: "ocupada",
    });
    const table = next.tables.find((t) => t.id === "mesa-3");
    expect(table?.occupiedAt).toBe("20:15");
    expect(table?.releasedAt).toBeNull();
  });

  it("records the release time when an occupied table is freed", () => {
    const next = restaurantReducer(demoState, {
      type: "setTableStatus",
      tableId: "mesa-7",
      status: "limpeza",
    });
    const table = next.tables.find((t) => t.id === "mesa-7");
    expect(table?.occupiedAt).toBe("19:10");
    expect(table?.releasedAt).toBe("20:15");
  });

  it("refuses a second table with the same number", () => {
    const next = restaurantReducer(demoState, {
      type: "addTable",
      number: 5,
      capacity: 4,
      area: "Salão",
    });
    expect(next.tables).toHaveLength(20);
  });
});

describe("reservations and queue", () => {
  it("puts a new group at the end of the queue, waiting, stamped with the clock", () => {
    const next = restaurantReducer(demoState, {
      type: "addQueueEntry",
      guestName: "Grupo Teste",
      partySize: 5,
    });
    const entry = next.queue.at(-1);
    expect(entry?.status).toBe("aguardando");
    expect(entry?.joinedAt).toBe("20:15");
    expect(computeDashboardMetrics(next).peopleWaiting).toBe(14);
  });

  it("takes a seated group out of the waiting count and records when it left the queue", () => {
    const next = restaurantReducer(demoState, {
      type: "setQueueStatus",
      entryId: "fila-3",
      status: "atendido",
    });
    expect(next.queue.find((e) => e.id === "fila-3")?.closedAt).toBe("20:15");
    expect(computeDashboardMetrics(next).peopleWaiting).toBe(5);
  });

  it("counts a new confirmed reservation and stops counting a cancelled one", () => {
    const added = restaurantReducer(demoState, {
      type: "addReservation",
      guestName: "Cliente Teste",
      time: "21:45",
      partySize: 2,
      status: "confirmada",
    });
    expect(computeDashboardMetrics(added).confirmedReservations).toBe(5);

    const cancelled = restaurantReducer(added, {
      type: "setReservationStatus",
      reservationId: "res-4",
      status: "cancelada",
    });
    expect(computeDashboardMetrics(cancelled).confirmedReservations).toBe(4);
  });
});
