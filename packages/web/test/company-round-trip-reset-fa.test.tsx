// UI-19 (D1255 ③): A → B → A while the panel's module loads, on each migrated 财务会计 page. FA-32
// and FA-33 run the same round trip in their own page tests, so they have no row here.
import { cleanup } from "@testing-library/react";
import { afterEach, describe, it, vi } from "vitest";
import { assetGroupImpairmentText } from "../src/asset-group-impairment/asset-group-impairment-labels.ts";
import { borrowingCostsText } from "../src/borrowing-costs/borrowing-costs-labels.ts";
import { debtRestructuringPageText } from "../src/debt-restructuring/debt-restructuring-labels.ts";
import { earningsPerShareText } from "../src/earnings/earnings-per-share-labels.ts";
import { governmentGrantText } from "../src/government-grant/government-grant-labels.ts";
import { intangibleAssetsText } from "../src/intangible/intangible-assets-labels.ts";
import { investmentPropertyText } from "../src/investment-property/investment-property-labels.ts";
import { nonmonetaryExchangePageText } from "../src/nonmonetary-exchange/nonmonetary-exchange-labels.ts";
import { provisionsText } from "../src/provisions/provisions-labels.ts";
import { shareBasedPaymentPageText } from "../src/share-based-payment/share-based-payment-labels.ts";
import * as agiPage from "./asset-group-impairment-support.tsx";
import * as bcPage from "./borrowing-costs-support.tsx";
import { onPage, releasePanelModule, roundTrip } from "./company-round-trip-support.tsx";
import * as drPage from "./debt-restructuring-support.tsx";
import * as epsPage from "./earnings-per-share-support.tsx";
import * as ggPage from "./government-grant-support.tsx";
import * as intangiblePage from "./intangible-assets-support.tsx";
import * as ipPage from "./investment-property-support.tsx";
import * as nePage from "./nonmonetary-exchange-support.tsx";
import * as provPage from "./provisions-support.tsx";
import * as sbpPage from "./share-based-payment-support.tsx";

const agi = assetGroupImpairmentText("zh");
const bc = borrowingCostsText("zh");
const dr = debtRestructuringPageText("zh");
const eps = earningsPerShareText("zh");
const gg = governmentGrantText("zh");
const intangible = intangibleAssetsText("zh");
const ip = investmentPropertyText("zh");
const ne = nonmonetaryExchangePageText("zh");
const prov = provisionsText("zh");
const sbp = shareBasedPaymentPageText("zh");

const pages = [
  onPage(agiPage, {
    name: "AssetGroupImpairment",
    sample: "FA-28",
    field: agi("agi.goodwill"),
    reason: agi("agi.incomplete"),
  }),
  onPage(bcPage, {
    name: "BorrowingCosts",
    sample: "FA-25",
    field: bc("bc.start"),
    reason: bc("bc.incomplete"),
  }),
  onPage(ggPage, {
    name: "GovernmentGrant",
    sample: "FA-26",
    field: gg("gg.cost"),
    reason: gg("gg.incomplete"),
  }),
  onPage(intangiblePage, {
    name: "IntangibleAssets",
    sample: "FA-22",
    field: intangible("intangible.field.research"),
    reason: intangible("intangible.incomplete"),
  }),
  onPage(ipPage, {
    name: "InvestmentProperty",
    sample: "FA-27",
    field: ip("ip.cost"),
    reason: ip("ip.incomplete"),
  }),
  onPage(nePage, {
    name: "NonmonetaryExchange",
    sample: "FA-31",
    field: ne("ne.carryingAmount"),
    reason: ne("ne.incomplete"),
  }),
  onPage(drPage, {
    name: "DebtRestructuring",
    sample: "FA-30",
    field: dr("dr.balance"),
    reason: dr("dr.incomplete"),
  }),
  onPage(epsPage, {
    name: "EarningsPerShare",
    sample: "FA-23",
    field: eps("eps.profit"),
    reason: eps("eps.incomplete"),
  }),
  onPage(provPage, {
    name: "Provisions",
    sample: "FA-24",
    field: prov("prov.field.probability"),
    reason: prov("prov.incomplete"),
  }),
  onPage(sbpPage, {
    name: "ShareBasedPayment",
    sample: "FA-29",
    field: sbp("sbp.fairValue"),
    reason: sbp("sbp.incomplete"),
  }),
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  releasePanelModule();
  window.localStorage.clear();
});

describe("UI-19 A → B → A before the panel's module arrives (财务会计)", () => {
  it.each(pages)("$name: ✦ is blocked again, opens nothing, sends nothing", roundTrip);
});
