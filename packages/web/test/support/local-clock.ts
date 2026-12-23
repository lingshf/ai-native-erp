import { vi } from "vitest";

/** Runs `run` in time zone `zone`; web tests share one process (isolate: false), so it is always put back. */
export async function inZone<T>(zone: string, run: () => T | Promise<T>): Promise<T> {
  const saved = process.env.TZ;
  process.env.TZ = zone;
  try {
    return await run();
  } finally {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  }
}

/**
 * Runs `run` in `zone` with `Date` stopped at `localTime`, a date-time without an offset and so
 * read as local time. Only `Date` is faked: timers keep running for the page under test.
 */
export function atLocalTime<T>(zone: string, localTime: string, run: () => T | Promise<T>) {
  return inZone(zone, async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date(localTime));
      return await run();
    } finally {
      vi.useRealTimers();
    }
  });
}
