import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { type ComponentType, lazy, Suspense } from "react";
import { readEvents, readPosition, readReconciliation, readSettings, taxKey } from "./tax-api.ts";
import { PositionSection } from "./position-section.tsx";
import { Problem, type TaxPage } from "./tax-parts.tsx";

/**
 * A panel that writes loads on its own, with the writes it needs, and holds its place in the page
 * meanwhile. This keeps the route chunk within its budget (AC 5).
 */
function lazyPanel<P extends { page: TaxPage }>(load: () => Promise<ComponentType<P>>) {
  const Loaded = lazy(() => load().then((component) => ({ default: component })));
  return (props: P) => (
    <Suspense fallback={<p role="status">{props.page.t("master.loading")}</p>}>
      <Loaded {...props} />
    </Suspense>
  );
}
const SettingsSection = lazyPanel(() =>
  import("./settings-section.tsx").then((m) => m.SettingsSection),
);
const StatementSection = lazyPanel(() =>
  import("./statement-section.tsx").then((m) => m.StatementSection),
);
const PaymentSection = lazyPanel(() =>
  import("./payment-section.tsx").then((m) => m.PaymentSection),
);
const HistorySection = lazyPanel(() =>
  import("./history-section.tsx").then((m) => m.HistorySection),
);

/** Reads in the page's order: settings, then position, then the first page of history. */
function useTaxReads(company: string) {
  const settings = useQuery({
    queryKey: taxKey(company, "settings"),
    queryFn: ({ signal }) => readSettings(company, signal),
  });
  const configured = Boolean(settings.data?.settings);
  const position = useQuery({
    queryKey: taxKey(company, "position"),
    queryFn: ({ signal }) => readPosition(company, signal),
    enabled: configured,
  });
  const reconciliation = useQuery({
    queryKey: taxKey(company, "reconciliation"),
    queryFn: ({ signal }) => readReconciliation(company, signal),
    enabled: position.isSuccess,
  });
  const events = useInfiniteQuery({
    queryKey: taxKey(company, "events"),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => readEvents(company, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: position.isSuccess,
  });
  return { settings, position, reconciliation, events };
}

/** The sections of §7's wireframe; without settings only the settings section shows. */
export function TaxWorkspace({ page }: { page: TaxPage }) {
  const { t } = page;
  const reads = useTaxReads(page.company.code);
  const { settings, position } = reads;
  if (settings.isPending) return <p role="status">{t("master.loading")}</p>;
  if (settings.isError)
    return <Problem page={page} error={settings.error} onRetry={() => settings.refetch()} />;
  const saved = settings.data.settings;
  if (!saved)
    return (
      <>
        <p role="status">{t("tax.settings.none")}</p>
        <SettingsSection page={page} saved={null} locked={false} />
      </>
    );
  const held = position.data;
  const locked = !held || held.payableMinor > 0 || held.credits.some((c) => c.remainingMinor > 0);
  return (
    <>
      <SettingsSection page={page} saved={saved} locked={locked} />
      {position.isError && (
        <Problem page={page} error={position.error} onRetry={() => position.refetch()} />
      )}
      {held && (
        <>
          <PositionSection page={page} position={held} reconciliation={reads.reconciliation} />
          <StatementSection page={page} />
          <PaymentSection page={page} />
          <HistorySection
            page={page}
            events={reads.events}
            last={held.lastEvent}
            boundary={saved.boundarySequence}
          />
        </>
      )}
    </>
  );
}
