// Deterministic capacity engine. Pure TypeScript, no AI, no I/O: every result is an estimate
// derived only from the structured inputs and the assumptions listed with it.
import type { TableStatus } from "@/modules/shared/types";

export const CAPACITY_MODEL_VERSION = "capacity-v3";
export const NEAR_LIMIT_UTILIZATION = 0.8;
export const DEFAULT_HORIZONS = [30, 60, 120] as const;
export const NO_RELIABLE_ESTIMATE = "Sem estimativa confiável";

export class CapacityInputError extends Error {}

function check(condition: boolean, message: string): void {
  if (!condition) throw new CapacityInputError(message);
}
function finite(value: number, name: string, min: number, max: number): void {
  check(Number.isFinite(value) && value >= min && value <= max, `${name} deve estar entre ${min} e ${max}.`);
}
function integer(value: number, name: string, min: number, max: number): void {
  finite(value, name, min, max);
  check(Number.isInteger(value), `${name} deve ser inteiro.`);
}
const round = (value: number, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

export interface EngineTable {
  capacity: number;
  status: TableStatus;
  /** Minutes the current group has been seated; null when unknown or not occupied. */
  occupiedMinutes: number | null;
}

/** 1. Occupied tables over total tables. */
export function occupancyRate(input: { occupied: number; total: number }) {
  integer(input.total, "Total de mesas", 0, 10000);
  integer(input.occupied, "Mesas ocupadas", 0, input.total);
  return { rate: input.total === 0 ? 0 : input.occupied / input.total, assumptions: ["Ocupação = mesas ocupadas ÷ total de mesas; não considera lugares vazios dentro da mesa."] };
}

/** 2a. Theoretical capacity: every table turns continuously, with no cleaning or blocking. */
export function theoreticalCapacity(input: { tables: number; stayMinutes: number }) {
  integer(input.tables, "Quantidade de mesas", 0, 10000);
  finite(input.stayMinutes, "Tempo médio de permanência", 15, 480);
  return { groupsPerHour: (input.tables * 60) / input.stayMinutes, turnsPerTablePerHour: 60 / input.stayMinutes, assumptions: ["Capacidade teórica = mesas × 60 ÷ permanência média; um grupo por mesa, giro contínuo, sem limpeza nem bloqueios."] };
}

/** 2b. Operational capacity: only tables in use for walk-ins, each turn adds the cleaning time. */
export function operationalCapacity(input: { usableTables: number; stayMinutes: number; cleaningMinutes: number }) {
  integer(input.usableTables, "Mesas utilizáveis", 0, 10000);
  finite(input.stayMinutes, "Tempo médio de permanência", 15, 480);
  finite(input.cleaningMinutes, "Tempo de limpeza", 0, 120);
  return { groupsPerHour: (input.usableTables * 60) / (input.stayMinutes + input.cleaningMinutes), assumptions: ["Capacidade operacional estimada = mesas utilizáveis × 60 ÷ (permanência + limpeza); mesas reservadas ficam fora."] };
}

function validateTables(tables: EngineTable[]): void {
  for (const t of tables) {
    integer(t.capacity, "Capacidade da mesa", 1, 20);
    check(["disponivel", "ocupada", "reservada", "limpeza"].includes(t.status), "Status de mesa inválido.");
    if (t.occupiedMinutes !== null) finite(t.occupiedMinutes, "Minutos ocupada", 0, 1440);
  }
}

/** Minutes until the table can receive a new group; null when it cannot be estimated. */
function releaseIn(table: EngineTable, stay: number, cleaning: number): number | null {
  if (table.status === "disponivel") return 0;
  if (table.status === "limpeza") return cleaning;
  if (table.status === "ocupada") return table.occupiedMinutes === null ? null : Math.max(0, stay - table.occupiedMinutes) + cleaning;
  return null; // reservada: held for a booking, not offered to new groups
}

/** 3. Tables expected to be free within each horizon. */
export function availabilityProjection(input: { tables: EngineTable[]; stayMinutes: number; cleaningMinutes: number; horizons?: readonly number[] }) {
  finite(input.stayMinutes, "Tempo médio de permanência", 15, 480);
  finite(input.cleaningMinutes, "Tempo de limpeza", 0, 120);
  validateTables(input.tables);
  const horizons = input.horizons ?? DEFAULT_HORIZONS;
  horizons.forEach((h) => finite(h, "Horizonte", 1, 720));
  const releases = input.tables.map((t) => releaseIn(t, input.stayMinutes, input.cleaningMinutes));
  const unknown = releases.filter((r) => r === null).length;
  return {
    horizons: horizons.map((minutes) => {
      const free = input.tables.filter((_, i) => { const r = releases[i]; return r !== null && r !== undefined && r <= minutes; });
      return { minutes, tables: free.length, seats: free.reduce((s, t) => s + t.capacity, 0) };
    }),
    tablesWithoutEstimate: unknown,
    assumptions: ["Mesa ocupada libera após permanência média + limpeza, contadas desde a ocupação.", "Mesa em limpeza libera após o tempo de limpeza.", "Mesas reservadas e mesas sem horário de ocupação não entram na projeção."],
  };
}

/** 4. Wait for a new group: groups ahead take, in order, the first compatible table to free up. */
export function estimateWait(input: { tables: EngineTable[]; groupsAhead: number[]; partySize: number; stayMinutes: number; cleaningMinutes: number; horizonMinutes?: number }) {
  finite(input.stayMinutes, "Tempo médio de permanência", 15, 480);
  finite(input.cleaningMinutes, "Tempo de limpeza", 0, 120);
  integer(input.partySize, "Tamanho do grupo", 1, 20);
  input.groupsAhead.forEach((g) => integer(g, "Tamanho dos grupos na fila", 1, 20));
  validateTables(input.tables);
  const horizon = input.horizonMinutes ?? 120;
  finite(horizon, "Horizonte", 1, 720);
  const slots = input.tables.flatMap((t) => { const r = releaseIn(t, input.stayMinutes, input.cleaningMinutes); return r === null ? [] : [{ capacity: t.capacity, freeAt: r }]; });
  const assumptions = ["Fila atendida por ordem de chegada; cada grupo ocupa a primeira mesa compatível (capacidade ≥ grupo) a liberar.", "Não junta mesas nem considera reservas futuras ou desistências."];
  let minutes: number | null = null;
  let previousSeating = 0;
  for (const size of [...input.groupsAhead, input.partySize]) {
    let best: { capacity: number; freeAt: number } | undefined;
    for (const slot of slots) if (slot.capacity >= size && (!best || slot.freeAt < best.freeAt || (slot.freeAt === best.freeAt && slot.capacity < best.capacity))) best = slot;
    if (!best || best.freeAt > horizon) return { minutes: null, reason: NO_RELIABLE_ESTIMATE, assumptions };
    minutes = Math.max(best.freeAt, previousSeating);
    if (minutes > horizon) return { minutes: null, reason: NO_RELIABLE_ESTIMATE, assumptions };
    previousSeating = minutes;
    best.freeAt = minutes + input.stayMinutes + input.cleaningMinutes;
  }
  return { minutes, reason: null, assumptions };
}

export type CapacityStatus = "suficiente" | "proxima_do_limite" | "demanda_superior";
export function interpret(utilization: number): CapacityStatus {
  if (utilization > 1) return "demanda_superior";
  return utilization >= NEAR_LIMIT_UTILIZATION ? "proxima_do_limite" : "suficiente";
}

/** 5. One scenario of demand and stay time. Utilization is never capped at 100%. */
export function simulateScenario(input: { totalTables: number; usableTables: number; demandPerHour: number; stayMinutes: number; cleaningMinutes: number }) {
  finite(input.demandPerHour, "Demanda de grupos por hora", 0, 2000);
  check(input.usableTables <= input.totalTables, "Mesas utilizáveis não podem exceder o total.");
  check(input.totalTables > 0, "Cadastre ao menos uma mesa.");
  const theoretical = theoreticalCapacity({ tables: input.totalTables, stayMinutes: input.stayMinutes }).groupsPerHour;
  const operational = operationalCapacity(input).groupsPerHour;
  const utilization = operational === 0 ? (input.demandPerHour === 0 ? 0 : Infinity) : input.demandPerHour / operational;
  const balance = operational - input.demandPerHour;
  const groupsServed = Math.min(input.demandPerHour, operational);
  return {
    demandPerHour: round(input.demandPerHour),
    projectedTables: input.totalTables,
    usableTables: input.usableTables,
    theoreticalCapacity: round(theoretical),
    operationalCapacity: round(operational),
    utilizationPercent: Number.isFinite(utilization) ? round(utilization * 100, 1) : null,
    projectedOccupancyPercent: round(Math.min(1, groupsServed * input.stayMinutes / (input.totalTables * 60)) * 100, 1),
    slackPerHour: round(Math.max(balance, 0)),
    excessPerHour: round(Math.max(-balance, 0)),
    groupsServedPerHour: round(groupsServed),
    status: interpret(utilization),
  };
}

export const ENGINE_LIMITATIONS = [
  "Resultados são estimativas, não garantias: utilização abaixo de 100% não impede filas em picos de chegada.",
  "Chegadas são tratadas como uniformes ao longo da hora; concentração em poucos minutos gera espera maior que a estimada.",
  "Limpeza usa um tempo fixo por giro; atrasos reais reduzem a capacidade operacional.",
  "Mesas reservadas ou indisponíveis ficam fora da capacidade operacional.",
  "Grupos maiores que a mesa não são acomodados juntando mesas; grupos pequenos em mesas grandes desperdiçam lugares.",
];

export interface CapacityParameters {
  demandPerHour: number;
  stayMinutes: number;
  cleaningMinutes: number;
  partySize: number;
  demandIncreasePercent: number;
  addedTables: number;
  stayReductionMinutes: number;
}

/** Current scenario plus three alternatives, each changing a single lever. */
export function buildCapacityReport(params: CapacityParameters, tables: EngineTable[], groupsAhead: number[]) {
  finite(params.demandIncreasePercent, "Aumento de demanda", 0, 300);
  integer(params.addedTables, "Mesas adicionais", 0, 100);
  finite(params.stayReductionMinutes, "Redução da permanência", 0, 465);
  check(params.stayMinutes - params.stayReductionMinutes >= 15, "A permanência reduzida deve ser de pelo menos 15 min.");
  const total = tables.length;
  const usable = tables.filter((t) => t.status !== "reservada").length;
  const base = { totalTables: total, usableTables: usable, demandPerHour: params.demandPerHour, stayMinutes: params.stayMinutes, cleaningMinutes: params.cleaningMinutes };
  const wait = (stay: number) => estimateWait({ tables, groupsAhead, partySize: params.partySize, stayMinutes: stay, cleaningMinutes: params.cleaningMinutes });
  const shorter = params.stayMinutes - params.stayReductionMinutes;
  const scenarios = [
    { key: "atual", label: "Cenário atual", ...simulateScenario(base), wait: wait(params.stayMinutes) },
    { key: "maior_demanda", label: `Demanda +${params.demandIncreasePercent}%`, ...simulateScenario({ ...base, demandPerHour: params.demandPerHour * (1 + params.demandIncreasePercent / 100) }), wait: wait(params.stayMinutes) },
    { key: "mais_mesas", label: `+${params.addedTables} mesas`, ...simulateScenario({ ...base, totalTables: total + params.addedTables, usableTables: usable + params.addedTables }), wait: { minutes: null, reason: NO_RELIABLE_ESTIMATE, assumptions: ["Capacidade e horário de liberação das mesas adicionais são desconhecidos."] } },
    { key: "menor_permanencia", label: `Permanência ${shorter} min`, ...simulateScenario({ ...base, stayMinutes: shorter }), wait: wait(shorter) },
  ];
  return {
    model_version: CAPACITY_MODEL_VERSION,
    scenarios,
    availability: availabilityProjection({ tables, stayMinutes: params.stayMinutes, cleaningMinutes: params.cleaningMinutes }),
    observed: { tables: total, reserved: total - usable, occupied: tables.filter((t) => t.status === "ocupada").length, groups_waiting: groupsAhead.length, occupancy_rate: round(occupancyRate({ occupied: tables.filter((t) => t.status === "ocupada").length, total }).rate * 100, 1) },
    assumptions: [`Permanência média de ${params.stayMinutes} min informada como premissa, não medida.`, `Limpeza de ${params.cleaningMinutes} min por giro.`, `Faixa "próxima do limite" a partir de ${NEAR_LIMIT_UTILIZATION * 100}% de utilização.`],
    limitations: ENGINE_LIMITATIONS,
  };
}
export type CapacityReport = ReturnType<typeof buildCapacityReport>;
