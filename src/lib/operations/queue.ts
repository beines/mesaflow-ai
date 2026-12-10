import { serviceDate } from "@/lib/cloud/contracts";

export interface QueueTimestamp {
  arrival_time: string;
  closed_at?: string | null;
}

export function partitionQueueByServiceDay<T extends QueueTimestamp>(
  rows: T[],
  timeZone: string,
  now: Date,
): { currentDay: T[]; history: T[] } {
  const today = serviceDate(now.toISOString(), timeZone);
  return rows.reduce(
    (partition, row) => {
      (serviceDate(row.arrival_time, timeZone) === today
        ? partition.currentDay
        : partition.history
      ).push(row);
      return partition;
    },
    { currentDay: [] as T[], history: [] as T[] },
  );
}

export function elapsedMinutes(from: string, to: string): number {
  return Math.max(0, (Date.parse(to) - Date.parse(from)) / 60_000);
}

export function queueWaitMinutes<T extends QueueTimestamp>(
  row: T,
  now: Date,
  isHistorical: boolean,
): number | null {
  if (isHistorical && !row.closed_at) return null;
  return elapsedMinutes(row.arrival_time, row.closed_at ?? now.toISOString());
}
