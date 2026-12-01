import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  businessMastersPageSchema,
  type BusinessMasterDto,
} from "@erp/core/contracts/business-events";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { BusinessError } from "./business-error.tsx";
import { usePage } from "./list.tsx";
import { MasterForm } from "./master-settings-form.tsx";
import { MasterList } from "./master-settings-list.tsx";
import { submitMaster } from "./master-settings-submit.tsx";
import { RuleSettings } from "./rule-settings.tsx";
import type { T } from "./types.ts";
export function BusinessSettings({
  company,
  t,
  dimensionKeys,
  lock,
}: {
  company: CompanyDto;
  t: T;
  dimensionKeys: string[];
  lock: (value: boolean) => void;
}) {
  const [kind, setKind] = useState<"services" | "parties" | "rules">("services"),
    [editing, setEditing] = useState(false);
  useEffect(() => {
    lock(editing);
    return () => lock(false);
  }, [editing, lock]);
  return (
    <section>
      <h3>{t("business.settings")}</h3>
      <div className="journal-actions">
        {(["services", "parties", "rules"] as const).map((item) => (
          <button
            className="jv-btn"
            key={item}
            type="button"
            aria-pressed={kind === item}
            disabled={editing}
            onClick={() => setKind(item)}
          >
            {t(`business.${item}`)}
          </button>
        ))}
      </div>
      {kind === "rules" ? (
        <RuleSettings company={company} t={t} dimensionKeys={dimensionKeys} lock={setEditing} />
      ) : (
        <MasterSettings
          key={kind}
          kind={kind}
          company={company}
          t={t}
          dimensionKeys={dimensionKeys}
          lock={setEditing}
        />
      )}
    </section>
  );
}
type MasterSettingsProps = {
  kind: "services" | "parties";
  company: CompanyDto;
  t: T;
  dimensionKeys: string[];
  lock: (value: boolean) => void;
};
function MasterSettings({ kind, company, t, dimensionKeys, lock }: MasterSettingsProps) {
  const page = usePage(kind, company.code, businessMastersPageSchema),
    client = useQueryClient(),
    form = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState<BusinessMasterDto | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(),
    [saved, setSaved] = useState(false);
  const working = useRef(false),
    alive = useRef(true),
    editing = value !== null;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    lock(editing || busy);
    return () => lock(false);
  }, [editing, busy, lock]);
  // Entering edit, or a failed save (busy ends while still editing); layout phase so focus is not a task late.
  useLayoutEffect(() => {
    if (editing && !busy)
      form.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
  }, [editing, busy]);
  return (
    <>
      <MasterList
        page={page}
        t={t}
        kind={kind}
        disabled={editing || busy}
        onNew={() => {
          setValue({ code: "", name: "", group: "", active: true, revision: 0, dimensions: {} });
          setError(undefined);
          setSaved(false);
        }}
        onEdit={(item) => {
          setValue(item);
          setError(undefined);
          setSaved(false);
        }}
      />
      {error !== undefined && <BusinessError error={error} t={t} />}
      {saved && <p role="status">{t("business.saved")}</p>}
      {value && (
        <MasterForm
          form={form}
          onSubmit={(submit) => {
            submit.preventDefault();
            submitMaster(
              { kind, company, value },
              { client, working, alive, setValue, setBusy, setError, setSaved },
            );
          }}
          kind={kind}
          t={t}
          value={value}
          setValue={setValue}
          busy={busy}
          dimensionKeys={dimensionKeys}
          onCancel={() => {
            setValue(null);
            setError(undefined);
          }}
        />
      )}
    </>
  );
}
