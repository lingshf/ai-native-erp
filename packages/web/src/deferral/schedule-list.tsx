import { useInfiniteQuery } from "@tanstack/react-query";
import type { DeferralScheduleSummary } from "@erp/core/contracts/deferral-schedule";
import { Link } from "react-router-dom";
import type { Language } from "../ui/labels.ts";
import { deferralKeys, fetchSchedules, minorText } from "./deferral-api.ts";
import type { DeferralText } from "./deferral-labels.ts";
import { LoadFailed, LoadMore, scheduleLink } from "./deferral-shared.tsx";

type Props = { company: string; t: DeferralText; language: Language };
const columns = ["name", "kind", "method", "range", "total", "remaining", "progress"] as const;

/** "Next period 2026-04", "Fully amortized" or "Source invalidated" beside the remaining amount. */
export function progressText(schedule: DeferralScheduleSummary, t: DeferralText) {
  if (schedule.sourceStatus === "reversed") return t("deferral.sourceReversed");
  return schedule.nextPeriod
    ? t("deferral.progress.next", { period: schedule.nextPeriod })
    : t("deferral.progress.done");
}

function ScheduleRow({
  company,
  schedule,
  t,
  language,
}: Props & { schedule: DeferralScheduleSummary }) {
  return (
    <tr>
      <td>
        <Link to={scheduleLink(company, schedule.id)}>{schedule.name}</Link>
      </td>
      <td>{t(`deferral.kind.${schedule.kind}`)}</td>
      <td>{t(`deferral.method.${schedule.method}`)}</td>
      <td>{t("deferral.range", { start: schedule.startDate, end: schedule.endDate })}</td>
      <td className="num">{minorText(schedule.totalMinor, language)}</td>
      <td className="num">{minorText(schedule.remainingMinor, language)}</td>
      <td>{progressText(schedule, t)}</td>
    </tr>
  );
}

/** §11: the company's schedules, newest first, 50 a page, and [New schedule]. */
export function ScheduleList({ company, t, language }: Props) {
  const pages = useInfiniteQuery({
    queryKey: deferralKeys.schedules(company),
    meta: { company },
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => fetchSchedules(company, pageParam, signal),
    getNextPageParam: (page) => page.next ?? undefined,
    // Creating and posting invalidate the list while it is unmounted.
    refetchOnMount: true,
  });
  const schedules = pages.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section aria-labelledby="deferral-list">
      <h2 id="deferral-list">{t("deferral.list")}</h2>
      <Link
        className="btn btn-primary"
        to={`/deferral-schedules/new?${new URLSearchParams({ company })}`}
      >
        {t("deferral.new")}
      </Link>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      {pages.isError && <LoadFailed t={t} retry={() => void pages.refetch()} />}
      {pages.isSuccess && !schedules.length && <p>{t("deferral.none")}</p>}
      {schedules.length > 0 && (
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="deferral-list">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {t(`deferral.column.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schedules.map((schedule) => (
                <ScheduleRow
                  key={schedule.id}
                  company={company}
                  schedule={schedule}
                  t={t}
                  language={language}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <LoadMore pages={pages} t={t} />
    </section>
  );
}
