import type { PeriodDto } from "@erp/core/contracts/master-data";

export const ADMISSION_MODULES = ["trade", "tax"] as const;

export function sameModules(a: readonly string[], b: readonly string[]) {
  return [...a].sort().join() === [...b].sort().join();
}

export type AdmissionModules = PeriodDto["modules"];
