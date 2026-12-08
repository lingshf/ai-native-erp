import type { PeriodDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import type { TradeReportText } from "../trade-reports/trade-report-text.ts";
import { Badge, MessageBar } from "../ui/components/index.tsx";
import { ADMISSION_MODULES, type AdmissionModules } from "./admission-modules.ts";
import type { Pending } from "./pending-storage.ts";
import type { AdmissionError } from "./save-admission.ts";

export type AdmissionLabel = TradeReportText;

export function AdmissionBadges({
  period,
  language,
  t,
}: {
  period: PeriodDto;
  language: Preferences["language"];
  t: AdmissionLabel;
}) {
  return ADMISSION_MODULES.map((module) => {
    const admitted = period.modules.includes(module);
    return (
      <Badge key={module} tone={admitted ? "success" : "warning"}>
        {t(`trpt.module.${module}`)}
        <span className="visually-hidden">
          {language === "zh" ? "：" : ": "}
          {t(admitted ? "trpt.admitted" : "trpt.notAdmitted")}
        </span>
      </Badge>
    );
  });
}

export function AdmissionFields({
  t,
  modules,
  setModules,
  reason,
  setReason,
  pending,
  dirty,
  error,
  save,
}: {
  t: AdmissionLabel;
  modules: AdmissionModules;
  setModules: (modules: AdmissionModules) => void;
  reason: string;
  setReason: (reason: string) => void;
  pending: Pending | null;
  dirty: boolean;
  error: AdmissionError | null;
  save: () => Promise<void>;
}) {
  return (
    <>
      <p>{t("trpt.admissionNote")}</p>
      {ADMISSION_MODULES.map((module) => (
        <label key={module} className="ui-check">
          <input
            type="checkbox"
            checked={modules.includes(module)}
            disabled={pending !== null}
            onChange={(e) =>
              setModules(
                e.target.checked
                  ? [...modules, module]
                  : modules.filter((value) => value !== module),
              )
            }
          />
          {t(module === "trade" ? "trpt.trade" : "trpt.taxModule")}
        </label>
      ))}
      <div className="ui-field">
        <label htmlFor="trade-period-reason">{t("trpt.reason")}</label>
        <input
          id="trade-period-reason"
          maxLength={160}
          value={reason}
          disabled={pending !== null}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      {error && (
        <MessageBar tone={error === "trpt.unknown" ? "warning" : "danger"} role="alert">
          {t(error)}
        </MessageBar>
      )}
      <button
        type="button"
        className="btn btn-secondary"
        disabled={!pending && (!dirty || !reason.trim())}
        onClick={() => void save()}
      >
        {t(pending ? "master.retry" : "trpt.save")}
      </button>
    </>
  );
}
