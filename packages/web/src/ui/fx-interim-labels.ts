import type { Language } from "./labels.ts";

type FxInterimKey = "amountsHidden" | "actionsUnavailable";

// FX-05 interim texts until FX-08 shows foreign amounts; imported only by lazy trade routes (PG-05).
export const fxInterimLabels: Readonly<Record<Language, Readonly<Record<FxInterimKey, string>>>> = {
  zh: {
    amountsHidden: "含外币单据，外币金额暂不显示",
    actionsUnavailable:
      "外币单据的核销、取消、冲销在 FX-06 后可用。网页开具外币贷项在 FX-08 后可用。",
  },
  en: {
    amountsHidden: "Includes foreign-currency documents; their amounts are not shown yet",
    actionsUnavailable:
      "Apply, cancel and reverse on foreign-currency documents are available after FX-06. Creating credits for them in the browser is available after FX-08.",
  },
};
