import type { BusinessMasterDto } from "@erp/core/contracts/business-events";
import { PageTable, type usePage } from "./list.tsx";
import type { MasterKind } from "./master-settings-submit.tsx";
import type { T } from "./types.ts";
export function MasterList({
  page,
  t,
  kind,
  disabled,
  onNew,
  onEdit,
}: {
  page: ReturnType<typeof usePage<BusinessMasterDto>>;
  t: T;
  kind: MasterKind;
  disabled: boolean;
  onNew: () => void;
  onEdit: (item: BusinessMasterDto) => void;
}) {
  return (
    <>
      <button className="jv-btn" type="button" disabled={disabled} onClick={onNew}>
        {t("business.new")}
      </button>
      <PageTable
        page={page}
        t={t}
        title={t(`business.${kind}`)}
        header={[t("business.code"), t("business.name"), t("business.group"), ""]}
        render={(item) => (
          <>
            <td>{item.code}</td>
            <td>{item.name}</td>
            <td>
              {item.group} · {item.active ? t("business.active") : "—"}
            </td>
            <td>
              <button
                className="jv-btn"
                type="button"
                disabled={disabled}
                onClick={() => onEdit(item)}
              >
                {t("business.edit")}
              </button>
            </td>
          </>
        )}
      />
    </>
  );
}
