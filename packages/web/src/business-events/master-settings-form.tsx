import type { FormEvent, RefObject } from "react";
import type { BusinessMasterDto } from "@erp/core/contracts/business-events";
import { DimensionFields } from "../journals/dialogs.tsx";
import type { MasterKind } from "./master-settings-submit.tsx";
import type { T } from "./types.ts";
export function MasterForm({
  form,
  onSubmit,
  kind,
  t,
  value,
  setValue,
  busy,
  dimensionKeys,
  onCancel,
}: {
  form: RefObject<HTMLFormElement | null>;
  onSubmit: (submit: FormEvent<HTMLFormElement>) => void;
  kind: MasterKind;
  t: T;
  value: BusinessMasterDto;
  setValue: (value: BusinessMasterDto) => void;
  busy: boolean;
  dimensionKeys: string[];
  onCancel: () => void;
}) {
  return (
    <form ref={form} onSubmit={onSubmit}>
      <fieldset disabled={busy}>
        <legend className="jv-legend">{t(`business.${kind}`)}</legend>
        <label>
          {t("business.code")}
          <input
            required
            disabled={value.revision > 0}
            value={value.code}
            onChange={(e) => setValue({ ...value, code: e.target.value })}
          />
        </label>
        <label>
          {t("business.name")}
          <input
            required
            maxLength={80}
            value={value.name}
            onChange={(e) => setValue({ ...value, name: e.target.value })}
          />
        </label>
        <label>
          {t("business.group")}
          <input
            required
            value={value.group}
            onChange={(e) => setValue({ ...value, group: e.target.value })}
          />
        </label>
        <label>
          {t("business.active")}
          <input
            type="checkbox"
            className="jv-check"
            checked={value.active}
            onChange={(e) => setValue({ ...value, active: e.target.checked })}
          />
        </label>
        <DimensionFields
          title={t("journal.dimensions")}
          keys={[...new Set([...dimensionKeys, ...Object.keys(value.dimensions)])]}
          value={value.dimensions}
          change={(dimensions) => setValue({ ...value, dimensions })}
        />
        <button type="submit" className="jv-btn">
          {t("business.save")}
        </button>
        <button className="jv-btn" type="button" onClick={onCancel}>
          {t("journal.cancel")}
        </button>
      </fieldset>
    </form>
  );
}
