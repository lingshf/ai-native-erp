import { useEffect, useState } from "react";
import type { HealthResponse } from "@erp/core/contracts/shell";
import { loadShellContract, type ShellContract } from "./shell-contract.ts";

export type HealthState =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly health: HealthResponse }
  | { readonly kind: "networkError" | "invalidResponse" }
  | { readonly kind: "httpError"; readonly status: number };

function validate(contract: ShellContract, response: Response, body: unknown): HealthState {
  if (!response.ok) {
    return contract.errorSchema.safeParse(body).success
      ? { kind: "httpError", status: response.status }
      : { kind: "invalidResponse" };
  }
  const parsed = contract.healthSchema.safeParse(body);
  return parsed.success ? { kind: "ready", health: parsed.data } : { kind: "invalidResponse" };
}

// Never rejects: a failed request or contract download is a network error, as before D1276.
async function readHealth(signal: AbortSignal): Promise<HealthState> {
  // D1276: the contract downloads in parallel with the request; first render never waits for it.
  const shellContract = loadShellContract().catch(() => undefined);
  let response: Response;
  try {
    response = await fetch("/api/v1/health", { signal });
  } catch {
    return { kind: "networkError" };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { kind: "invalidResponse" };
  }
  const contract = await shellContract;
  return contract ? validate(contract, response, body) : { kind: "networkError" };
}

export function useHealth(attempt: number): HealthState {
  const [state, setState] = useState<HealthState>({ kind: "loading" });
  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt explicitly triggers a new request on Retry.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState({ kind: "loading" });
    void readHealth(controller.signal).then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);
  return state;
}
