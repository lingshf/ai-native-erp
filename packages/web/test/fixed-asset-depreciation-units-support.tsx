// FAMA-40 (D1091): helpers shared by the units of production page tests: the page with its
// stubbed API, the method radios, ✦ and the "result changed" notice.
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fixedAssetDepreciationZh as zh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import { comparisonTable, explain, field } from "./fixed-asset-depreciation-support.ts";

type Method = "straightLine" | "doubleDeclining" | "sumOfYears" | "unitsOfProduction";
export type Fetcher = ReturnType<typeof serve>;

export const choose = (method: Method) =>
  fireEvent.click(screen.getByRole("radio", { name: zh[`depreciation.method.${method}`] }));
export const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
export const changed = () =>
  screen
    .queryAllByRole("status")
    .find((node) => node.textContent?.endsWith(zh["depreciation.resultChanged"])) ?? null;
export const sendName = `✦ ${interpretLabels.zh.demoSend}`;
export const usedUp = { cost: "10000.00", residualValue: "1000.00" };

/** Fills the amounts, picks units of production and fills the three units by change events. */
export function enter(
  amounts: { cost: string; residualValue: string },
  [total, prior, period]: readonly [string, string, string],
) {
  for (const [key, value] of Object.entries(amounts))
    fireEvent.change(field(zh, key as "cost"), { target: { value } });
  choose("unitsOfProduction");
  for (const [key, value] of [
    ["totalUnits", total],
    ["priorUnits", prior],
    ["periodUnits", period],
  ] as const)
    fireEvent.change(field(zh, key), { target: { value } });
}

export async function open() {
  const fetcher = serve();
  prefer("zh", false, "red");
  render(<App />);
  await comparisonTable(zh);
  return fetcher;
}

const lastScope = (fetcher: Fetcher) =>
  (bodies(fetcher, "/api/v1/ai/interpret").at(-1) as { scope: unknown }).scope;

/** Sends again from the open panel, focus first as a click does in a browser; returns the scope. */
export async function resend(fetcher: Fetcher, reply: Response | Promise<Response>, count: number) {
  fetcher.mockImplementationOnce(async () => reply);
  const send = screen.getByRole("button", { name: sendName }) as HTMLButtonElement;
  await vi.waitFor(() => expect(send.disabled).toBe(false));
  send.focus();
  fireEvent.click(send);
  await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(count));
  return lastScope(fetcher);
}

/** Opens ✦, sends the demo question and returns the scope the page sent. */
export async function sentScope(fetcher: Fetcher, count = 1) {
  fireEvent.click(explain(zh));
  fireEvent.click(await screen.findByRole("button", { name: sendName }));
  await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(count));
  return lastScope(fetcher);
}

/** Units of production answered, then straight line chosen: the old answer and the notice. */
export async function backFromAnswered() {
  const fetcher = await open();
  enter(usedUp, ["1000", "900", "100"]);
  await sentScope(fetcher);
  const oldAnswer = await screen.findByText("演示解读：MA-1");
  choose("straightLine");
  return { fetcher, oldAnswer };
}
