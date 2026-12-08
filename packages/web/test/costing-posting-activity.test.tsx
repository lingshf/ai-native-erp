// GL-COST-03 (D1060 AC11): teaching on shows each activity line's origin with its activity, the note
// that the ledger keeps only the total and, for §9 case 5, the rounding note; teaching off shows none.
import type { ActivityCostingRole } from "@erp/core/contracts/costing-posting";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ActivitySummary } from "../src/costing-posting/activity-summary.tsx";
import { costingText } from "../src/costing-posting/costing-labels.ts";
import {
  PostingLines,
  type ShownLine,
  activityOrigin,
} from "../src/costing-posting/posting-lines.tsx";

const lines: ShownLine<ActivityCostingRole>[] = [
  { role: "workInProcess", account: "W", debit: "100.00", credit: "0.00", activity: null },
  { role: "activityPool", account: "P", debit: "0.00", credit: "100.00", activity: 1 },
];
const caseFive = {
  totalCost: "100.00",
  products: ["P1", "P2", "P3"].map((name) => ({ name, abcOverhead: "33.33" })),
  allocatedShown: "99.99",
  roundingAdjustment: "0.01",
};
const caseOne = {
  totalCost: "100000.00",
  products: [
    { name: "A", abcOverhead: "58000.00" },
    { name: "B", abcOverhead: "42000.00" },
  ],
  allocatedShown: "100000.00",
  roundingAdjustment: "0.00",
};

function show(teaching: boolean, figures = caseFive, language: "zh" | "en" = "en") {
  const t = costingText(language);
  const { container } = render(
    <>
      <PostingLines
        lines={lines}
        activities={["X"]}
        origin={activityOrigin({ t })}
        teaching={teaching}
        caption="lines"
        language={language}
        t={t}
      />
      <ActivitySummary figures={figures} teaching={teaching} language={language} t={t} />
    </>,
  );
  return { t, table: screen.getByRole("table", { name: "lines" }), container };
}

afterEach(cleanup);

describe("activity costing lines and summary in teaching mode (AC11)", () => {
  it("shows the origins, the pool's activity, the ledger note and case 5's rounding", () => {
    const { t, table, container } = show(true);
    expect(table.textContent).toContain(`${t("costing.role.activityPool")} · X`);
    for (const { role } of lines)
      expect(table.textContent).toContain(t(`costing.activityOrigin.${role}`));
    const note = container.querySelector(".costing-rounding")?.textContent;
    expect(note).toContain(t("costing.activityLedger"));
    expect(note).toContain(
      t("costing.activityRounding", { shown: "99.99", posted: "100.00", amount: "0.01" }),
    );
  });

  it("keeps the ledger note but no rounding note when the rounding is 0, in Chinese too", () => {
    const { t, container } = show(true, caseOne, "zh");
    expect(container.querySelector(".costing-rounding")?.textContent).toBe(
      t("costing.activityLedger"),
    );
  });

  it("shows neither origins nor notes with teaching off", () => {
    const { t, table, container } = show(false);
    for (const { role } of lines)
      expect(table.textContent).not.toContain(t(`costing.activityOrigin.${role}`));
    expect(container.querySelector(".costing-rounding")).toBeNull();
    expect(container.textContent).toContain("99.99");
  });
});
