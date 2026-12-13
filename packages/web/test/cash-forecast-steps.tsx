// FG27-A (D1185): ✦ steps shared by the cash forecast state tests.
import { fireEvent } from "@testing-library/react";
import { expect } from "vitest";
import { cashForecastZh as zh } from "../src/cash-forecast/cash-forecast-labels.ts";
import {
  explain,
  field,
  open,
  panel,
  type Reply,
  send,
  shown,
  type,
} from "./cash-forecast-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

export const demo: Reply = async () => response({ status: "answer", text: "演示解读" });
export const toSeven = () => type(field("arDelay"), "7");
export const breakWeeks = () => type(field("weeks"), "14");
export const gapBalance = "-5,000.00 低于零";

/** The page with use case 1 on show; `replies` answer ✦ in turn. */
export async function ready(replies: Reply[] = []) {
  const opened = await open(replies);
  await shown();
  return opened;
}
export async function openAndSend(fetcher: Awaited<ReturnType<typeof open>>["fetcher"]) {
  fireEvent.click(explain());
  await send(fetcher);
}
export function expectReblocked(reason: string = zh["cf.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}
