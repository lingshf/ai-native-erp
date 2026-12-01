export function ActionCommandBar({
  t,
  locked,
  previewed,
  irreversible,
  blocked,
  clearable,
  onRun,
  onClear,
}: {
  t: (key: "tinv.preview" | "tadj.confirm" | "tadj.clear") => string;
  locked: boolean;
  previewed: boolean;
  irreversible: boolean;
  // FX-05: a foreign item is referenced, so nothing may be sent; clearing stays possible.
  blocked: boolean;
  clearable: boolean;
  onRun: (confirm: boolean) => void;
  onClear: () => void;
}) {
  return (
    <div className="tadj-command-bar">
      <button
        type="button"
        className="btn btn-secondary"
        disabled={locked || blocked}
        onClick={() => onRun(false)}
      >
        {t("tinv.preview")}
      </button>
      <button
        type="button"
        className={irreversible ? "btn btn-danger" : "btn btn-primary"}
        disabled={locked || blocked || !previewed}
        onClick={() => onRun(true)}
      >
        {t("tadj.confirm")}
      </button>
      <button type="button" className="btn btn-subtle" disabled={!clearable} onClick={onClear}>
        {t("tadj.clear")}
      </button>
    </div>
  );
}
