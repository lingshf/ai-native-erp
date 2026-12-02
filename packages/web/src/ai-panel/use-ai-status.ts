import { useEffect, useState } from "react";
import { aiStatusSchema, type AiStatusDto } from "@erp/core/contracts/ai-assistant";
import { masterRequest } from "../master-data-client.ts";

/**
 * D849: reads `GET /api/v1/ai/status` once per panel. Until it answers, or if it fails (an older
 * server), the provider is unknown and the panel behaves as before: the form stays available.
 */
export function useAiStatus(): AiStatusDto["provider"] | undefined {
  const [provider, setProvider] = useState<AiStatusDto["provider"]>();
  useEffect(() => {
    const controller = new AbortController();
    masterRequest("/api/v1/ai/status", aiStatusSchema, { signal: controller.signal }).then(
      (status) => setProvider(status.provider),
      () => {},
    );
    return () => controller.abort();
  }, []);
  return provider;
}
