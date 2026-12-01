import type { RefObject } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { periodCommandSchema, periodSchema, type PeriodDto } from "@erp/core/contracts/master-data";
import { masterRequest, MasterDataFailure } from "../master-data-client.ts";
import { type AdmissionModules, sameModules } from "./admission-modules.ts";
import { type Pending, removePending, writePending } from "./pending-storage.ts";

export type AdmissionError = "master.error" | "trpt.storage" | "trpt.unknown";

export type AdmissionState = {
  running: RefObject<boolean>;
  pending: Pending | null;
  reason: string;
  dirty: boolean;
  modules: AdmissionModules;
  period: PeriodDto;
  company: string;
  key: string;
  client: QueryClient;
  onSaved: () => void;
};

export type AdmissionSetters = {
  setPending: (pending: Pending | null) => void;
  setBusy: (busy: boolean) => void;
  setError: (error: AdmissionError | null) => void;
  setReason: (reason: string) => void;
  setModules: (modules: AdmissionModules) => void;
};

function clearPending(key: string, setError: AdmissionSetters["setError"]): boolean {
  try {
    removePending(key);
    return true;
  } catch {
    setError("trpt.storage");
    return false;
  }
}

export async function saveAdmission(state: AdmissionState, setters: AdmissionSetters) {
  const { running, pending, reason, dirty, modules, period, company, key, client, onSaved } = state;
  const { setPending, setBusy, setError, setReason, setModules } = setters;
  if (running.current || (!pending && (!reason.trim() || !dirty))) return;
  let body: Pending;
  try {
    body =
      pending ??
      periodCommandSchema.parse({
        company,
        month: period.month,
        revision: period.revision,
        status: period.status,
        reason,
        confirmed: true,
        modules,
      });
    writePending(key, body);
  } catch {
    setError("trpt.storage");
    return;
  }
  running.current = true;
  setPending(body);
  setBusy(true);
  setError(null);
  try {
    const result = await masterRequest("/api/v1/periods", periodSchema, { method: "PUT", body });
    if (
      result.month !== body.month ||
      result.status !== body.status ||
      result.revision !== body.revision + 1 ||
      !sameModules(result.modules, body.modules)
    )
      throw new MasterDataFailure("invalid");
    if (!clearPending(key, setError)) return;
    setPending(null);
    setReason("");
    // The receipt may predate a revocation; current query state owns the form.
    setModules(period.modules);
    await client.invalidateQueries({ queryKey: ["close-periods", company] });
    onSaved();
  } catch (failure) {
    if (
      failure instanceof MasterDataFailure &&
      failure.kind === "http" &&
      (failure.status ?? 500) < 500
    ) {
      if (!clearPending(key, setError)) return;
      setPending(null);
      setError("master.error");
      void client.invalidateQueries({ queryKey: ["close-periods", company] });
    } else setError("trpt.unknown");
  } finally {
    running.current = false;
    setBusy(false);
  }
}
