// A fake Playwright `chromium` for capture.selftest.mjs (D1036 ① gate 1, release docs, not product code).
// It answers from the shape of the locator chain, never from a DOM: it proves the scene flow, the helper calls and the
// assertions' wiring (counts, quoted figures, withheld identifiers), not that a selector matches the real page. That is
// the real-browser rehearsal's job (gate 2). Anything it does not know throws, so a new call in a scene fails loudly.
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";

const seeded = JSON.parse(readFileSync(process.env.ERP_CAPTURE_FAKE_SEED, "utf8"));
const invoiceNo = seeded.invoices[0];
const COUNTS = { catalogue: 26, invoiceOpeners: seeded.invoices.length, lists: 3, other: 2 };

// One answer that carries every phrase the scenes look for, in both languages, and none of the withheld identifiers.
const ANSWER = [
  "第 1 行未开票 10 第 2 行未开票 4 尚未开票 Line 1 has 10 line 2 has 4 not invoiced yet",
  `${COUNTS.other} 行分录 records ${COUNTS.other} lines 共 ${COUNTS.other} 笔收发 ${COUNTS.other} movements`,
  `共 ${COUNTS.other} 行 ${COUNTS.other} lines 共 ${COUNTS.other} 行： ${COUNTS.other} lines: 有效期至 ${seeded.validUntil} valid until ${seeded.validUntil}`,
  `共 ${COUNTS.invoiceOpeners} 张发票 ${COUNTS.invoiceOpeners} invoices under the current filter`,
  `共 ${COUNTS.lists} 张订单 ${COUNTS.lists} orders under the current filter`,
  `共 ${COUNTS.lists} 张报价 ${COUNTS.lists} quotes`,
  "19.54 252500.00 2000.00 38.00 50.00",
].join(" ");
const FIGURES = `19.54 % 59,000.00 252,500.00 182,500.00 38.00 50.00 ${seeded.stockAccount}`;

class Loc {
  constructor(page, desc) {
    this.page = page;
    this.desc = desc;
  }
  next(part) {
    return new Loc(this.page, `${this.desc}>${part}`);
  }
  locator(selector) {
    return this.next(`css(${selector})`);
  }
  getByRole(role, options = {}) {
    return this.next(`role(${role},${options.name ?? ""})`);
  }
  getByText(text) {
    return this.next(`text(${text})`);
  }
  filter(options = {}) {
    return this.next(`filter(${options.hasText ?? ""}${options.has ? "has" : ""})`);
  }
  first() {
    return this.next("first");
  }
  last() {
    return this.next("last");
  }
  nth(index) {
    return this.next(`nth(${index})`);
  }
  async waitFor() {}
  async click() {
    this.page.log.push(`click ${this.desc}`);
    if (/role\(button,[^)]*(解读这张发票|Interpret this invoice)/u.test(this.desc)) this.page.panelOpen = true;
  }
  async scrollIntoViewIfNeeded() {}
  async elementHandle() {
    return this;
  }
  async boundingBox() {
    return { x: 300, y: 120, width: 1000, height: 400 };
  }
  async isVisible() {
    return true;
  }
  async getAttribute(name) {
    return name === "href" ? "#/x?company=DEFAULT" : null;
  }
  async count() {
    const d = this.desc;
    if (/(Textbook samples|教材样例)\)?>css\(tbody tr\)/u.test(d)) return COUNTS.catalogue;
    if (/text\(\/正在加载/u.test(d)) return 0;
    if (/xpath=ancestor::td/u.test(d)) return 1;
    if (/tinv-list-scroll\)>css\(tbody tr button\)/u.test(d)) return COUNTS.invoiceOpeners;
    if (/role\(table,(订单列表|Orders)\)|role\(table,(报价列表|Quotes)\)/u.test(d)) return COUNTS.lists;
    return COUNTS.other;
  }
  async innerText() {
    const d = this.desc;
    if (/ai-interpret-answer/u.test(d)) return process.env.ERP_FAKE_LEAK ? `${ANSWER} ${seeded.orderId}` : ANSWER;
    const cell = /nth\((\d)\)>css\(td\)>nth\(6\)$/u.exec(d);
    if (cell) return cell[1] === "0" ? "10" : "4";
    if (/css\(h3\)$/u.test(d)) return `Sales invoice · ${invoiceNo}`;
    return FIGURES;
  }
  async evaluate(fn) {
    const source = String(fn);
    if (source.includes("elementFromPoint")) return true;
    if (source.includes("scrollIntoView")) return undefined;
    throw new Error(`fake browser: unsupported locator.evaluate ${source.slice(0, 60)}`);
  }
  async evaluateAll() {
    return true;
  }
}

class Page extends Loc {
  constructor(combo) {
    super(null, "page");
    this.page = this;
    this.combo = combo;
    this.log = [];
    this.size = { width: 1440, height: 900 };
    this.keyboard = {
      press: async (key) => {
        if (key === "Escape") this.panelOpen = false;
      },
    };
    this.events = new EventEmitter();
  }
  on(...args) {
    return this.events.on(...args);
  }
  off(...args) {
    return this.events.off(...args);
  }
  listenerCount(name) {
    return this.events.listenerCount(name);
  }
  viewportSize() {
    return this.size;
  }
  async setViewportSize(size) {
    this.size = size;
  }
  setDefaultTimeout() {}
  async goto(url) {
    this.log.push(`goto ${url}`);
  }
  async waitForTimeout() {}
  async screenshot() {}
  async evaluate(fn) {
    const source = String(fn);
    if (source.includes("localStorage")) return { width: this.size.width, prefs: this.prefs };
    if (source.includes("scrollTo")) return undefined;
    throw new Error(`fake browser: unsupported page.evaluate ${source.slice(0, 60)}`);
  }
}

// After Esc the ✦ panel is gone but the dialog stays: the Esc scene waits for the answer to detach.
const originalWaitFor = Loc.prototype.waitFor;
Loc.prototype.waitFor = async function waitFor(options = {}) {
  if (options.state === "detached" && this.page.panelOpen) throw new Error("fake browser: the panel is still open after Esc");
  return originalWaitFor.call(this, options);
};

export const chromium = {
  async launch() {
    return {
      async newContext() {
        let prefs = {};
        let page;
        return {
          async addInitScript(_script, value) {
            prefs = JSON.parse(value);
            if (page) page.prefs = prefs;
          },
          async newPage() {
            page = new Page();
            page.prefs = prefs;
            return page;
          },
          async close() {},
        };
      },
      async close() {},
    };
  },
};
