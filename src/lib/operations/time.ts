/** Minutes since midnight for a "HH:mm" clock time. */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":");
  return Number(hours ?? 0) * 60 + Number(minutes ?? 0);
}

/** Minutes elapsed from `from` to `now` within the same service day, never negative. */
export function minutesSince(from: string, now: string): number {
  return Math.max(0, toMinutes(now) - toMinutes(from));
}
