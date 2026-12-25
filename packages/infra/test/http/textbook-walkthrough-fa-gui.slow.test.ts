// FAMA-10 (D891, D892): the financial accounting textbook samples in real Chrome over a demo-AI
// server, by keyboard only (zh, red); nothing is written (D859). The MA samples and teaching off:
// textbook-walkthrough-ma-gui and textbook-walkthrough-ma-gui-2 (Backlog 43). Saving, the list and
// deep-link prefills: textbook-gui and companies-textbook-gui tests.
// FAMA-45 (D1134): split in two cases at FA-13 / FA-14, each well inside its deadline. A new FA
// sample goes at the end of the last case, before FA-2; split again once a case passes 60 s.
// FAMA-46 (D1135): FA-23 took the second case past 60 s, so it splits at FA-18 / FA-19.
// FAMA-48 (D1141): FA-24 took the third case past 60 s, so it splits at FA-21 / FA-22.
// FAMA-50 (D1149): FA-25 after FA-24 took the fourth case to 60 s, so it splits at FA-23 / FA-24.
// FAMA-52 (D1173): FA-26 follows FA-25 in the fifth case.
// FAMA-54 (D1183): FA-27 follows FA-26 in the fifth case.
// FAMA-55 (D1192): FA-28 follows FA-27 in the fifth case.
// FAMA-58 (D1217): FA-29 follows FA-28 in the fifth case.
// FAMA-59 (D1225): FA-30 follows FA-29 in the fifth case.
// FAMA-62 (D1240): FA-31 follows FA-30 in the fifth case.
// FAMA-63 (D1251): FA-32 follows FA-31 in the fifth case.
// FAMA-64 (D1256): FA-33 follows FA-32 in the fifth case.
// FAMA-66 (D1261): FA-34 follows FA-33 in the fifth case.
// FAMA-67 (D1263): FA-35 follows FA-34 in the fifth case.
// FAMA-69 (D1271): FA-36 follows FA-35 in the fifth case.
// FAMA-75 (D1309): FA-38 follows FA-36, before FA-2.
// FLAKY-04 (D1134): the first case timed out at 90 s twice in CI (56e9ac8, ddaa545), so it splits at FA-7 / FA-8.
// FAMA-75 (D1134): the fifth case took 56,981 ms in Full run 50822258647 before FA-38, which would
// take it past 60 s, so it splits at FA-30 / FA-31 into a sixth case ending with FA-38 and FA-2.
// FAMA-79 (D1315): FA-39 follows FA-38, before FA-2.
// FAMA-82 (D1321): FA-40 follows FA-39, before FA-2. With it the sixth case ran about 90 s
// locally, so it splits at FA-36 / FA-38 into a seventh case: FA-38, FA-39, FA-40 and FA-2.
// FAMA-84 (D1326): FA-41 follows FA-40 in the seventh case, before FA-2.
// FAMA-86 (D1331): FA-42 follows FA-41 in the seventh case, before FA-2.
// FAMA-88 (D1336): FA-43 opens an eighth case before FA-2 (D1134), keeping the seventh well inside 60 s.
// FAMA-90 (D1340): FA-44 opens a ninth case before FA-2 (D1134), as FA-43 did the eighth.
// FAMA-92 (D1347): FA-45 opens a tenth case before FA-2 (D1134), so FA-44 now ends the ninth.
// FAMA-94 (D1352): FA-46 opens an eleventh case before FA-2 (D1134), so FA-45 now ends the tenth.
// FAMA-96 (D1361): FA-47 opens a twelfth case before FA-2 (D1134), so FA-46 now ends the eleventh.
// FAMA-98 (D1364): FA-48 opens a thirteenth case before FA-2 (D1134); FA-47 now ends the twelfth.
import type { Page } from "playwright";
import { test } from "vitest";
import { runCase, type T } from "../support/business-events-gui.ts";
import { expectTheme, teachingOn, type WriteGuard } from "../support/textbook-walkthrough.ts";
import {
  draftFa1,
  fillFa2,
  interpretFa3,
  interpretFa4,
} from "../support/textbook-walkthrough-keys.ts";
import * as samples from "../support/textbook-walkthrough-samples.ts";
import { MONTH, walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("walkthrough-fa");

type Walk = (page: Page, t: T, writes: WriteGuard) => Promise<void>;

/** One keyboard-only case in zh / red with teaching on, dialogs accepted and writes guarded. */
function walkthroughCase(name: string, sampleList: string, walk: Walk) {
  test(`financial accounting with the keyboard only: ${sampleList} (zh, red)`, async () => {
    await runCase(suite.options(name, "zh", "red"), async (page, t) => {
      const writes = suite.guard();
      await teachingOn(page, "zh", "red");
      page.on("dialog", (dialog) => void dialog.accept());
      await walk(page, t, writes);
    });
  }, 90_000);
}

walkthroughCase(
  "walkthrough-fa-1",
  "FA-1, FA-3, FA-4, FA-5, FA-6, FA-7",
  async (page, t, writes) => {
    const { address, hosts } = suite;
    const fa1 = hosts["FA-1"];
    const onFa2Host = { address, host: hosts["FA-2"] };
    await draftFa1(page, t, writes, `${address}/#/journals?company=${fa1}`);
    await expectTheme(page, "red");
    await interpretFa3(page, writes, { address, host: hosts["FA-3"], month: MONTH });
    await interpretFa4(page, writes, { address, host: fa1, month: MONTH });
    await samples.walkFa5(page, writes, { ...onFa2Host, month: MONTH });
    await samples.walkFa6(page, writes, onFa2Host);
    await samples.walkFa7(page, writes, onFa2Host);
  },
);

walkthroughCase(
  "walkthrough-fa-1b",
  "FA-8, FA-9, FA-10, FA-11, FA-12, FA-13",
  async (page, _t, writes) => {
    const { address, hosts } = suite;
    const onFa2Host = { address, host: hosts["FA-2"] };
    await samples.walkFa8(page, writes, onFa2Host);
    await expectTheme(page, "red");
    await samples.walkFa9(page, writes, onFa2Host);
    await samples.walkFa10(page, writes, onFa2Host);
    await samples.walkFa11(page, writes, onFa2Host);
    await samples.walkFa12(page, writes, onFa2Host);
    await samples.walkFa13(page, writes, onFa2Host);
  },
);

walkthroughCase(
  "walkthrough-fa-2",
  "FA-14, FA-15, FA-16, FA-17, FA-18",
  async (page, _t, writes) => {
    const { address, hosts } = suite;
    const onFa2Host = { address, host: hosts["FA-2"] };
    await samples.walkFa14(page, writes, onFa2Host);
    await expectTheme(page, "red");
    await samples.walkFa15(page, writes, onFa2Host);
    await samples.walkFa16(page, writes, onFa2Host);
    await samples.walkFa17(page, writes, onFa2Host);
    await samples.walkFa18(page, writes, onFa2Host);
  },
);

walkthroughCase("walkthrough-fa-3", "FA-19, FA-20, FA-21", async (page, _t, writes) => {
  const { address, hosts } = suite;
  const onFa2Host = { address, host: hosts["FA-2"] };
  await samples.walkFa19(page, writes, onFa2Host);
  await expectTheme(page, "red");
  await samples.walkFa20(page, writes, onFa2Host);
  await samples.walkFa21(page, writes, onFa2Host);
});

walkthroughCase("walkthrough-fa-4", "FA-22, FA-23", async (page, _t, writes) => {
  const { address, hosts } = suite;
  const onFa2Host = { address, host: hosts["FA-2"] };
  await samples.walkFa22(page, writes, onFa2Host);
  await expectTheme(page, "red");
  await samples.walkFa23(page, writes, onFa2Host);
});

walkthroughCase(
  "walkthrough-fa-5",
  "FA-24, FA-25, FA-26, FA-27, FA-28, FA-29, FA-30",
  async (page, _t, writes) => {
    const { address, hosts } = suite;
    const onFa2Host = { address, host: hosts["FA-2"] };
    await samples.walkFa24(page, writes, onFa2Host);
    await expectTheme(page, "red");
    await samples.walkFa25(page, writes, onFa2Host);
    await samples.walkFa26(page, writes, onFa2Host);
    await samples.walkFa27(page, writes, onFa2Host);
    await samples.walkFa28(page, writes, onFa2Host);
    await samples.walkFa29(page, writes, onFa2Host);
    await samples.walkFa30(page, writes, onFa2Host);
  },
);

walkthroughCase(
  "walkthrough-fa-6",
  "FA-31, FA-32, FA-33, FA-34, FA-35, FA-36",
  async (page, _t, writes) => {
    const { address, hosts } = suite;
    const onFa2Host = { address, host: hosts["FA-2"] };
    await samples.walkFa31(page, writes, onFa2Host);
    await expectTheme(page, "red");
    await samples.walkFa32(page, writes, onFa2Host);
    await samples.walkFa33(page, writes, onFa2Host);
    await samples.walkFa34(page, writes, onFa2Host);
    await samples.walkFa35(page, writes, onFa2Host);
    await samples.walkFa36(page, writes, onFa2Host);
  },
);

walkthroughCase(
  "walkthrough-fa-7",
  "FA-38, FA-39, FA-40, FA-41, FA-42",
  async (page, _t, writes) => {
    const { address, hosts } = suite;
    const onFa2Host = { address, host: hosts["FA-2"] };
    await samples.walkFa38(page, writes, onFa2Host);
    await expectTheme(page, "red");
    await samples.walkFa39(page, writes, onFa2Host);
    await samples.walkFa40(page, writes, onFa2Host);
    await samples.walkFa41(page, writes, onFa2Host);
    await samples.walkFa42(page, writes, onFa2Host);
  },
);

walkthroughCase("walkthrough-fa-8", "FA-43", async (page, _t, writes) => {
  const { address, hosts } = suite;
  await samples.walkFa43(page, writes, { address, host: hosts["FA-2"] });
  await expectTheme(page, "red");
});

walkthroughCase("walkthrough-fa-9", "FA-44", async (page, _t, writes) => {
  const { address, hosts } = suite;
  await samples.walkFa44(page, writes, { address, host: hosts["FA-2"] });
  await expectTheme(page, "red");
});

walkthroughCase("walkthrough-fa-10", "FA-45", async (page, _t, writes) => {
  const { address, hosts } = suite;
  await samples.walkFa45(page, writes, { address, host: hosts["FA-2"] });
  await expectTheme(page, "red");
});

walkthroughCase("walkthrough-fa-11", "FA-46", async (page, _t, writes) => {
  const { address, hosts } = suite;
  await samples.walkFa46(page, writes, { address, host: hosts["FA-2"] });
  await expectTheme(page, "red");
});

walkthroughCase("walkthrough-fa-12", "FA-47", async (page, _t, writes) => {
  const { address, hosts } = suite;
  await samples.walkFa47(page, writes, { address, host: hosts["FA-2"] });
  await expectTheme(page, "red");
});

walkthroughCase("walkthrough-fa-13", "FA-48, FA-2", async (page, t, writes) => {
  const { address, hosts } = suite;
  await samples.walkFa48(page, writes, { address, host: hosts["FA-2"] });
  await expectTheme(page, "red");
  await fillFa2(page, t, writes, hosts["FA-2"]);
});
