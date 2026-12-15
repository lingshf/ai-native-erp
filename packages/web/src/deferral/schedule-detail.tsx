import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  DeferralPeriodView,
  DeferralScheduleDetail,
} from "@erp/core/contracts/deferral-schedule";
import { deferralScheduleIdSchema } from "@erp/core/contracts/deferral-schedule-schema";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { MasterDataFailure } from "../master-data-client.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { deferralKeys, fetchSchedule, minorText } from "./deferral-api.ts";
import type { DeferralText } from "./deferral-labels.ts";
import { LoadFailed } from "./deferral-shared.tsx";
import { MethodComparison } from "./method-comparison.tsx";
import { type PeriodTarget, PeriodDialog } from "./period-dialog.tsx";
import { PeriodTable } from "./period-table.tsx";
import { progressText } from "./schedule-list.tsx";

type Shown = { company: string; t: DeferralText; preferences: Preferences };
const facts = ["kind", "method", "range", "total", "posted", "remaining"] as const;

function factText(fact: (typeof facts)[number], schedule: DeferralScheduleDetail, shown: Shown) {
  const { t, preferences } = shown;
  const money = (minor: number) => minorText(minor, preferences.language);
  switch (fact) {
    case "kind":
      return t(`deferral.kind.${schedule.kind}`);
    case "method":
      return t(`deferral.method.${schedule.method}`);
    case "range":
      return t("deferral.range", { start: schedule.startDate, end: schedule.endDate });
    case "total":
      return money(schedule.totalMinor);
    case "posted":
      return money(schedule.postedMinor);
    case "remaining":
      return money(schedule.remainingMinor);
  }
}

/** §11: the head facts, the progress line and, when the source fell away, why nothing posts. */
function ScheduleHead({ schedule, ...shown }: Shown & { schedule: DeferralScheduleDetail }) {
  const { company, t, preferences } = shown;
  return (
    <>
      <div className="deferral-detail-head">
        <h2 id="deferral-detail">{schedule.name}</h2>
        <InterpretButton
          key={schedule.id}
          target={{
            company,
            month: schedule.nextPeriod ?? schedule.endDate.slice(0, 7),
            scope: { kind: "deferralSchedule", scheduleId: schedule.id },
          }}
          label={t("deferral.interpret")}
          teaching={preferences.teaching}
          language={preferences.language}
        />
      </div>
      <dl className="deferral-facts">
        {facts.map((fact) => (
          <div key={fact}>
            <dt>{t(`deferral.column.${fact}`)}</dt>
            <dd>{factText(fact, schedule, shown)}</dd>
          </div>
        ))}
      </dl>
      {schedule.sourceStatus === "reversed" ? (
        <MessageBar tone="warning" role="status">
          <p>
            <span aria-hidden="true">⚠ </span>
            {t("deferral.sourceReversed")}
          </p>
          <p>{t("deferral.sourceReversedNote")}</p>
        </MessageBar>
      ) : (
        <p>{progressText(schedule, t)}</p>
      )}
    </>
  );
}

/** The schedule, its periods and the entry layer a [Post] or [Reverse] opens. */
function ScheduleView({ schedule, ...shown }: Shown & { schedule: DeferralScheduleDetail }) {
  const { company, t, preferences } = shown;
  const client = useQueryClient();
  const [target, setTarget] = useState<PeriodTarget | null>(null);
  const done = () => {
    setTarget(null);
    void client.invalidateQueries({ queryKey: deferralKeys.schedule(company, schedule.id) });
    void client.invalidateQueries({ queryKey: deferralKeys.schedules(company) });
  };
  const periods: readonly DeferralPeriodView[] = schedule.periods;
  return (
    <section aria-labelledby="deferral-detail">
      <ScheduleHead schedule={schedule} {...shown} />
      <PeriodTable schedule={schedule} t={t} language={preferences.language} onAction={setTarget} />
      <MethodComparison
        periods={periods}
        comparison={schedule.comparison}
        t={t}
        language={preferences.language}
        teaching={preferences.teaching}
      />
      {target && (
        <PeriodDialog
          company={company}
          scheduleId={schedule.id}
          target={target}
          t={t}
          language={preferences.language}
          onClose={() => setTarget(null)}
          onDone={done}
        />
      )}
    </section>
  );
}

const missing = (error: unknown) => error instanceof MasterDataFailure && error.status === 404;

function LoadedSchedule({ id, ...shown }: Shown & { id: string }) {
  const { company, t } = shown;
  const detail = useQuery({
    queryKey: deferralKeys.schedule(company, id),
    meta: { company },
    queryFn: ({ signal }) => fetchSchedule(company, id, signal),
  });
  if (detail.isPending) return <p role="status">{t("master.loading")}</p>;
  if (missing(detail.error)) return <p role="alert">{t("deferral.notFound")}</p>;
  if (detail.isError) return <LoadFailed t={t} retry={() => void detail.refetch()} />;
  return <ScheduleView schedule={detail.data} {...shown} />;
}

/** §11 entry: a malformed id is refused here, before any request. */
export function ScheduleDetailPage(props: Shown & { id: string }) {
  if (!deferralScheduleIdSchema.safeParse(props.id).success)
    return <p role="alert">{props.t("deferral.invalidId")}</p>;
  return <LoadedSchedule {...props} />;
}
