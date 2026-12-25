// Backlog 43: the MA walkthrough's cases from MA-34 on, moved unchanged from
// textbook-walkthrough-ma-gui (MA-1 to MA-33 and teaching off), which passed 250 lines. Each case
// walks one sample by keyboard (D1134); a new MA sample opens its own case at the end of this file.
// FAMA-77 (D1311): MA-34, the lease or buy, by keyboard in its own case
// walkthrough-ma-5 (D1134); 390 px w1 zh green, w3 en red, n3 in both.
// FAMA-78 (D1312): MA-35, the option valuation, by keyboard in its own case
// walkthrough-ma-6 (D1134); 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-80 (D1316): MA-36, the sustainable growth rate, by keyboard in its own case
// walkthrough-ma-7 (D1134); 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-81 (D1319): MA-37, the short-term financing, by keyboard in its own case
// walkthrough-ma-8 (D1134); 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-83 (D1322): MA-38, the portfolio risk and return, by keyboard in its own case
// walkthrough-ma-9 (D1134); 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-85 (D1327): MA-39, the convertible bond financing, by keyboard in its own case
// walkthrough-ma-10 (D1134); 390 px wC in both, k10 en red, n3 in both.
// FAMA-87 (D1332): MA-40, the project sensitivity analysis, by keyboard in its own case
// walkthrough-ma-11 (D1134); 390 px w and the sample in both, n10 en red, x and n3 in both.
// FAMA-89 (D1337): MA-41, the managerial statement analysis, by keyboard in its own case
// walkthrough-ma-12 (D1134); 390 px w zh green, w en red, the sample and n4 in both.
// FAMA-91 (D1341): MA-42, the working capital financing, by keyboard in its own case
// walkthrough-ma-13 (D1134); 390 px w zh green, w2 en red, the sample and n4 in both.
// FAMA-93 (D1348): MA-43, the safety stock, by keyboard in its own case
// walkthrough-ma-14 (D1134); 390 px w zh green, w en red, the sample and n3 in both.
// FAMA-95 (D1353): MA-44, the gradual supply and make-or-buy, by keyboard in its own case
// walkthrough-ma-15 (D1134); 390 px w zh green, w2 en red, the sample and n3 in both.
// FAMA-97 (D1362): MA-45, the unequal-life projects, by keyboard in its own case walkthrough-ma-16
// (D1134); 390 px w zh green, w″ en red, the sample and n3 in both.
// FAMA-99 (D1365): MA-46, the capital structure decision, by keyboard in its own case
// walkthrough-ma-17 (D1134); 390 px w zh green, w en red, the sample and n3 in both.
import * as samples from "../support/textbook-walkthrough-samples.ts";
import { maWalkthrough } from "../support/textbook-walkthrough-ma-case.ts";

const { companies, walkthroughCase } = maWalkthrough("walkthrough-ma-b");

walkthroughCase("walkthrough-ma-5", "MA-34", async (page, writes) => {
  await samples.walkMa34(page, writes, companies());
});

walkthroughCase("walkthrough-ma-6", "MA-35", async (page, writes) => {
  await samples.walkMa35(page, writes, companies());
});

walkthroughCase("walkthrough-ma-7", "MA-36", async (page, writes) => {
  await samples.walkMa36(page, writes, companies());
});

walkthroughCase("walkthrough-ma-8", "MA-37", async (page, writes) => {
  await samples.walkMa37(page, writes, companies());
});

walkthroughCase("walkthrough-ma-9", "MA-38", async (page, writes) => {
  await samples.walkMa38(page, writes, companies());
});

walkthroughCase("walkthrough-ma-10", "MA-39", async (page, writes) => {
  await samples.walkMa39(page, writes, companies());
});

walkthroughCase("walkthrough-ma-11", "MA-40", async (page, writes) => {
  await samples.walkMa40(page, writes, companies());
});

walkthroughCase("walkthrough-ma-12", "MA-41", async (page, writes) => {
  await samples.walkMa41(page, writes, companies());
});

walkthroughCase("walkthrough-ma-13", "MA-42", async (page, writes) => {
  await samples.walkMa42(page, writes, companies());
});

walkthroughCase("walkthrough-ma-14", "MA-43", async (page, writes) => {
  await samples.walkMa43(page, writes, companies());
});

walkthroughCase("walkthrough-ma-15", "MA-44", async (page, writes) => {
  await samples.walkMa44(page, writes, companies());
});

walkthroughCase("walkthrough-ma-16", "MA-45", async (page, writes) => {
  await samples.walkMa45(page, writes, companies());
});

walkthroughCase("walkthrough-ma-17", "MA-46", async (page, writes) => {
  await samples.walkMa46(page, writes, companies());
});
