import { describe, expect, it } from "vitest";
import { availabilityProjection, buildCapacityReport, CAPACITY_MODEL_VERSION, CapacityInputError, estimateWait, interpret, occupancyRate, operationalCapacity, simulateScenario, theoreticalCapacity, type EngineTable } from "@/lib/operations/capacity";

const free = (capacity: number): EngineTable => ({ capacity, status: "disponivel", occupiedMinutes: null });
const busy = (capacity: number, minutes: number | null): EngineTable => ({ capacity, status: "ocupada", occupiedMinutes: minutes });

describe("capacity engine", () => {
  it("occupancy is occupied over total", () => {
    expect(occupancyRate({ occupied: 13, total: 20 }).rate).toBeCloseTo(0.65);
    expect(() => occupancyRate({ occupied: 21, total: 20 })).toThrow(CapacityInputError);
  });
  it("theoretical capacity: 20 tables at 60 min = 20 groups/h; at 75 min = 16", () => {
    expect(theoreticalCapacity({ tables: 20, stayMinutes: 60 }).groupsPerHour).toBe(20);
    expect(theoreticalCapacity({ tables: 20, stayMinutes: 75 }).groupsPerHour).toBe(16);
    expect(() => theoreticalCapacity({ tables: 20, stayMinutes: 2 })).toThrow(CapacityInputError);
  });
  it("operational capacity adds cleaning per turn: 18 tables, 50+10 min = 18 groups/h", () => {
    expect(operationalCapacity({ usableTables: 18, stayMinutes: 50, cleaningMinutes: 10 }).groupsPerHour).toBe(18);
  });
  it("utilization is not capped and excess is shown in groups/hour", () => {
    const r = simulateScenario({ totalTables: 20, usableTables: 20, demandPerHour: 25, stayMinutes: 60, cleaningMinutes: 0 });
    expect(r.utilizationPercent).toBe(125);
    expect(r.projectedOccupancyPercent).toBe(100);
    expect(r.excessPerHour).toBe(5);
    expect(r.groupsServedPerHour).toBe(20);
    expect(r.status).toBe("demanda_superior");
  });
  it("reports v3 occupancy from groups served, without changing utilization", () => {
    const r = simulateScenario({
      totalTables: 20,
      usableTables: 20,
      demandPerHour: 25,
      stayMinutes: 60,
      cleaningMinutes: 10,
    });
    expect(CAPACITY_MODEL_VERSION).toBe("capacity-v3");
    expect(r.groupsServedPerHour).toBeCloseTo(17.14, 2);
    expect(r.projectedOccupancyPercent).toBe(85.7);
    expect(r.utilizationPercent).toBe(145.8);
  });
  it("classifies capacity bands", () => {
    expect(interpret(0.5)).toBe("suficiente");
    expect(interpret(0.8)).toBe("proxima_do_limite");
    expect(interpret(1)).toBe("proxima_do_limite");
    expect(interpret(1.01)).toBe("demanda_superior");
  });
  it("projects releases at 30/60/120 min", () => {
    const tables: EngineTable[] = [free(2), busy(4, 60), busy(4, 10), { capacity: 4, status: "limpeza", occupiedMinutes: null }, { capacity: 6, status: "reservada", occupiedMinutes: null }, busy(2, null)];
    const p = availabilityProjection({ tables, stayMinutes: 75, cleaningMinutes: 10 });
    // free now (0), cleaning (10), busy 60 min → 25, busy 10 min → 75
    expect(p.horizons.map((h) => h.tables)).toEqual([3, 3, 4]);
    expect(p.tablesWithoutEstimate).toBe(2);
  });
  it("waits for the first compatible table, respecting the queue order", () => {
    const tables = [busy(2, 70), busy(6, 45)]; // release in 15 and 40 min
    expect(estimateWait({ tables, groupsAhead: [], partySize: 2, stayMinutes: 75, cleaningMinutes: 10 }).minutes).toBe(15);
    expect(estimateWait({ tables, groupsAhead: [], partySize: 5, stayMinutes: 75, cleaningMinutes: 10 }).minutes).toBe(40);
    expect(estimateWait({ tables, groupsAhead: [2], partySize: 2, stayMinutes: 75, cleaningMinutes: 10 }).minutes).toBe(40);
  });
  it("returns no reliable estimate when no compatible table can be predicted", () => {
    const r = estimateWait({ tables: [busy(4, null), free(2)], groupsAhead: [], partySize: 4, stayMinutes: 75, cleaningMinutes: 10 });
    expect(r.minutes).toBeNull();
    expect(r.reason).toBe("Sem estimativa confiável");
  });
  it("builds the four scenarios", () => {
    const tables = Array.from({ length: 20 }, () => free(4));
    const report = buildCapacityReport({ demandPerHour: 15, stayMinutes: 75, cleaningMinutes: 0, partySize: 2, demandIncreasePercent: 20, addedTables: 5, stayReductionMinutes: 15 }, tables, []);
    expect(report.model_version).toBe("capacity-v3");
    expect(report.scenarios.map((s) => s.operationalCapacity)).toEqual([16, 16, 20, 20]);
    expect(report.scenarios.map((s) => s.demandPerHour)).toEqual([15, 18, 15, 15]);
    expect(report.scenarios[1]?.excessPerHour).toBe(2);
    expect(() => buildCapacityReport({ demandPerHour: 15, stayMinutes: 20, cleaningMinutes: 0, partySize: 2, demandIncreasePercent: 0, addedTables: 0, stayReductionMinutes: 10 }, tables, [])).toThrow(CapacityInputError);
  });
  it("rejects invalid numeric inputs and fractional group sizes", () => {
    expect(() => theoreticalCapacity({ tables: 1, stayMinutes: NaN })).toThrow(CapacityInputError);
    expect(() => occupancyRate({ occupied: 1.5, total: 2 })).toThrow(CapacityInputError);
    expect(() => estimateWait({ tables: [free(4)], groupsAhead: [], partySize: 1.5, stayMinutes: 75, cleaningMinutes: 10 })).toThrow(CapacityInputError);
  });
  it("does not seat a later group before the group ahead in strict FIFO", () => {
    expect(estimateWait({ tables: [free(2), busy(6, 45)], groupsAhead: [5], partySize: 2, stayMinutes: 75, cleaningMinutes: 10 }).minutes).toBe(40);
  });
  it("shows no reliable estimate beyond the 120 minute horizon", () => {
    const r = estimateWait({ tables: [busy(4, 0)], groupsAhead: [], partySize: 4, stayMinutes: 150, cleaningMinutes: 10 });
    expect(r.minutes).toBeNull();
    expect(r.reason).toBe("Sem estimativa confiável");
  });
  it("distinguishes physical occupancy and utilization", () => {
    const r = simulateScenario({ totalTables: 20, usableTables: 18, demandPerHour: 10, stayMinutes: 60, cleaningMinutes: 0 });
    expect(r.projectedOccupancyPercent).toBe(50);
    expect(r.utilizationPercent).toBe(55.6);
  });
});
