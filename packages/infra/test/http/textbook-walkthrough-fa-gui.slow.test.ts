// FAMA-10 (D891, D892): the financial accounting textbook samples in real Chrome over a demo-AI
// server, by keyboard only (zh, red); nothing is written (D859). The MA samples and teaching off:
// textbook-walkthrough-ma-gui. Saving, the list and deep-link prefills: textbook-gui and
// companies-textbook-gui tests.
import { test } from "vitest";
import { runCase } from "../support/business-events-gui.ts";
import { expectTheme, teachingOn } from "../support/textbook-walkthrough.ts";
import {
  draftFa1,
  fillFa2,
  interpretFa3,
  interpretFa4,
} from "../support/textbook-walkthrough-keys.ts";
import * as samples from "../support/textbook-walkthrough-samples.ts";
import { MONTH, walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("walkthrough-fa");

test("financial accounting with the keyboard only: FA-1, FA-3, FA-4, FA-5, FA-6, FA-7, FA-8, FA-9, FA-10, FA-11, FA-12, FA-13, FA-14, FA-15, FA-16, FA-17, FA-18, FA-19, FA-20, FA-21, FA-22, FA-2 (zh, red)", async () => {
  const { address, hosts } = suite;
  await runCase(suite.options("walkthrough-fa", "zh", "red"), async (page, t) => {
    const writes = suite.guard();
    await teachingOn(page, "zh", "red");
    page.on("dialog", (dialog) => void dialog.accept());
    const fa1 = hosts["FA-1"];
    await draftFa1(page, t, writes, `${address}/#/journals?company=${fa1}`);
    await expectTheme(page, "red");
    await interpretFa3(page, writes, { address, host: hosts["FA-3"], month: MONTH });
    await interpretFa4(page, writes, { address, host: fa1, month: MONTH });
    await samples.walkFa5(page, writes, { address, host: hosts["FA-2"], month: MONTH });
    await samples.walkFa6(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa7(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa8(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa9(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa10(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa11(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa12(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa13(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa14(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa15(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa16(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa17(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa18(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa19(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa20(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa21(page, writes, { address, host: hosts["FA-2"] });
    await samples.walkFa22(page, writes, { address, host: hosts["FA-2"] });
    await fillFa2(page, t, writes, hosts["FA-2"]);
  });
}, 90_000);
