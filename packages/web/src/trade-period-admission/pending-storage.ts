import { periodCommandSchema } from "@erp/core/contracts/master-data";

export type Pending = ReturnType<typeof periodCommandSchema.parse>;

export function loadPending(key: string, company: string, month: string) {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw === null) return { pending: null, failed: false };
    const pending = periodCommandSchema.parse(JSON.parse(raw));
    if (pending.company !== company || pending.month !== month)
      throw new Error("Invalid saved period");
    return { pending, failed: false };
  } catch {
    return { pending: null, failed: true };
  }
}

export function writePending(key: string, body: Pending) {
  const serialized = JSON.stringify(body);
  sessionStorage.setItem(key, serialized);
  if (sessionStorage.getItem(key) !== serialized) throw new Error("Confirmation readback mismatch");
}

export function removePending(key: string) {
  sessionStorage.removeItem(key);
  if (sessionStorage.getItem(key) !== null) throw new Error("Confirmation cleanup mismatch");
}
