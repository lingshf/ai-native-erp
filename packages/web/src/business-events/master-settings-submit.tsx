import type { RefObject } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { businessMasterSchema, type BusinessMasterDto } from "@erp/core/contracts/business-events";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { masterRequest } from "../master-data-client.ts";
export type MasterKind = "services" | "parties";
type MasterSaveRequest = { kind: MasterKind; company: CompanyDto; value: BusinessMasterDto };
type MasterSaveEffects = {
  client: QueryClient;
  working: RefObject<boolean>;
  alive: RefObject<boolean>;
  setValue: (value: BusinessMasterDto | null) => void;
  setBusy: (busy: boolean) => void;
  setError: (error: unknown) => void;
  setSaved: (saved: boolean) => void;
};
export function submitMaster(
  { kind, company, value }: MasterSaveRequest,
  { client, working, alive, setValue, setBusy, setError, setSaved }: MasterSaveEffects,
) {
  if (working.current) return;
  working.current = true;
  setBusy(true);
  setError(undefined);
  void masterRequest(`/api/v1/${kind}`, businessMasterSchema, {
    method: "POST",
    body: { company: company.code, value },
  })
    .then(
      () => {
        if (alive.current) {
          setValue(null);
          setSaved(true);
          void client.invalidateQueries({ queryKey: ["business", company.code, kind] });
        }
      },
      (cause) => {
        if (alive.current) setError(cause);
      },
    )
    .finally(() => {
      working.current = false;
      if (alive.current) setBusy(false);
    });
}
