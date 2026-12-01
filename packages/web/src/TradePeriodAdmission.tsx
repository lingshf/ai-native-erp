import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { PeriodDto } from "@erp/core/contracts/master-data";
import { label, type Preferences } from "./ui/index.ts";
import { admissionTeaching } from "./ui/trade-admission-teaching.ts";
import { useInvoiceLeaveGuard } from "./trade-invoices/use-invoice-leave-guard.ts";
import { FastTab, TeachingTip } from "./ui/components/index.tsx";
import { AdmissionBadges, AdmissionFields } from "./trade-period-admission/admission-fields.tsx";
import { sameModules } from "./trade-period-admission/admission-modules.ts";
import { loadPending, type Pending } from "./trade-period-admission/pending-storage.ts";
import { saveAdmission } from "./trade-period-admission/save-admission.ts";

export function TradePeriodAdmission({
  company,
  period,
  preferences,
  lock,
  disabled,
  onSaved,
}: {
  company: string;
  period: PeriodDto;
  preferences: Preferences;
  lock: (value: boolean) => void;
  disabled: boolean;
  onSaved: () => void;
}) {
  const key = `erp.tradePeriod.v1.${company}.${period.month}`;
  const t = (key: Exclude<Parameters<typeof label>[1], "shell.httpError">) =>
    label(preferences.language, key);
  const client = useQueryClient();
  const [loaded] = useState(() => loadPending(key, company, period.month));
  const [modules, setModules] = useState(loaded.pending?.modules ?? period.modules);
  const [reason, setReason] = useState(loaded.pending?.reason ?? "");
  const [pending, setPending] = useState<Pending | null>(loaded.pending);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [error, setError] = useState<"master.error" | "trpt.storage" | "trpt.unknown" | null>(
    loaded.failed ? "trpt.storage" : null,
  );
  const dirty = reason !== "" || !sameModules(modules, period.modules);
  useInvoiceLeaveGuard(
    { busy: busy || pending !== null || loaded.failed, unsaved: dirty },
    t("trade.leaveConfirm"),
  );
  useEffect(() => {
    lock(busy || dirty || pending !== null || loaded.failed);
    return () => lock(false);
  }, [busy, dirty, pending, lock, loaded.failed]);
  const save = () =>
    saveAdmission(
      { running, pending, reason, dirty, modules, period, company, key, client, onSaved },
      { setPending, setBusy, setError, setReason, setModules },
    );
  return (
    <FastTab
      id="trade-period-admission"
      title={t("trpt.admission")}
      summary={<AdmissionBadges period={period} language={preferences.language} t={t} />}
    >
      <TeachingTip
        teaching={preferences.teaching}
        title={admissionTeaching[preferences.language].title}
      >
        {admissionTeaching[preferences.language].text}
      </TeachingTip>
      <fieldset
        aria-label={t("trpt.admission")}
        disabled={disabled || busy || loaded.failed || (period.status === "closed" && !pending)}
      >
        <AdmissionFields
          t={t}
          modules={modules}
          setModules={setModules}
          reason={reason}
          setReason={setReason}
          pending={pending}
          dirty={dirty}
          error={error}
          save={save}
        />
      </fieldset>
    </FastTab>
  );
}
