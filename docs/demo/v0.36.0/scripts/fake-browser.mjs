// A fake Playwright `chromium` for capture.selftest.mjs (D1036 ① gate 1, release docs, not product code).
// It answers from the shape of the locator chain, never from a DOM: it proves the scene flow, the helper calls and the
// assertions' wiring (counts, quoted figures, withheld identifiers), not that a selector matches the real page. That is
// the real-browser rehearsal's job (gate 2). Anything it does not know throws, so a new call in a scene fails loudly.
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";

const seeded = JSON.parse(readFileSync(process.env.ERP_CAPTURE_FAKE_SEED, "utf8"));
const invoiceNo = seeded.invoices[0];
const COUNTS = { catalogue: 29, invoiceOpeners: seeded.invoices.length, lists: 3, other: 2 };

// One answer that carries every phrase the scenes look for, in both languages, and none of the withheld identifiers.
const COSTING_ANSWER = "实际制造费用 63500.00 元高于已分配数，少分配 2000.00 元一并借记销售成本，调整后销售成本 102000.00 元。 Actual overhead of 63500.00 is above the amount applied: the under-applied 2000.00 is debited to cost of goods sold as well, adjusted to 102000.00.";
const ANSWER = [
  "第 1 行未开票 10 第 2 行未开票 4 尚未开票 Line 1 has 10 line 2 has 4 not invoiced yet",
  `${COUNTS.other} 行分录 records ${COUNTS.other} lines 共 ${COUNTS.other} 笔收发 ${COUNTS.other} movements`,
  `共 ${COUNTS.other} 行 ${COUNTS.other} lines 共 ${COUNTS.other} 行： ${COUNTS.other} lines: 有效期至 ${seeded.validUntil} valid until ${seeded.validUntil}`,
  `共 ${COUNTS.invoiceOpeners} 张发票 ${COUNTS.invoiceOpeners} invoices under the current filter`,
  `共 ${COUNTS.lists} 张订单，按方向与币种 ${COUNTS.lists} orders under the current filter`,
  `共 ${COUNTS.lists} 张报价，按币种 (statuses are dated by it), ${COUNTS.lists} quotes by currency`,
  `这张采购发票价税合计 1,000.00 元，还欠 1,000.00；到期日 2026-02-14，尚未逾期。 This purchase invoice totals 1,000.00 gross with 1,000.00 still open; it is due on 2026-02-14 and not overdue yet.`,
  "期末账面价值 4110000.00 元。 The investment carrying amount ends at 4110000.00.",
  "合并净利润 4380000.00 元，归属母公司 4080000.00 元。 Consolidated net income 4380000.00, of which the parent holds 4080000.00.",
  "租赁负债 432947.67 元。 The lease liability is 432947.67.",
  "实际制造费用 63500.00 元高于按预定率分配的数，少分配 2000.00 元，全部转入销售成本，调整后销售成本 102000.00 元。 Actual overhead of 63500.00 is above the amount applied: 2000.00 is under-applied and closes to cost of goods sold, adjusted to 102000.00.",
  "19.54 252500.00 38.00 50.00",
].join(" ");
// The numbers scenes 02-20 look for in the page text are taken from the capture script itself, so the fake page always carries them.
const scriptNumbers = [...readFileSync(new URL("./capture-v0.36.0.mjs", import.meta.url), "utf8").matchAll(/-?\d+(?:,\d{3})*\\?\.\d+/gu)].map((match) => match[0].replace("\\", ""));
const FIGURES = `${scriptNumbers.map((n) => `${n} ${n}% \u2212${n}`).join(" ")} 19.54 % 59,000.00 252,500.00 182,500.00 少分配 Under-applied 2,000.00 38.00 50.00 ${seeded.stockAccount}`;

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
  getByLabel(label) {
    return this.next(`label(${label})`);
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
    if (/role\(button,(确认冲销|Confirm reversal)/u.test(this.desc)) this.page.reversed = true;
  }
  async scrollIntoViewIfNeeded() {}
  async fill(value) {
    if (/costing-sourceRef/u.test(this.desc)) this.page.batch = value;
  }
  async focus() {}
  async selectOption() {}
  async check() {}
  async uncheck() {
    this.page.teachingOff = true;
  }
  async elementHandle() {
    return this;
  }
  async boundingBox() {
    if (process.env.ERP_FAKE_NODIFF && /job-costing-difference/u.test(this.desc)) return null;
    if (process.env.ERP_FAKE_MA14LASTCLIP && /css\(thead th\)>last/u.test(this.desc)) return { x: 1439, y: 120, width: 200, height: 30 };
    if (process.env.ERP_FAKE_MA14CLIP && /css\(thead th\)>nth\(1\)/u.test(this.desc) && /ma14|MA-14|transfer|comparison|比较|对比/iu.test(this.desc)) return { x: 1439, y: 120, width: 200, height: 30 };
    return { x: 300, y: 120, width: 1000, height: 400 };
  }
  async isVisible() {
    if (process.env.ERP_FAKE_NODIFF && /job-costing-difference/u.test(this.desc)) return false;
    return true;
  }
  async getAttribute(name) {
    return name === "href" ? "#/x?company=DEFAULT" : null;
  }
  async count() {
    const d = this.desc;
    if (/(Textbook samples|教材样例)\)?>css\(tbody tr\)/u.test(d)) return COUNTS.catalogue;
    if (/text\(\/正在加载/u.test(d)) return 0;
    if (/aside\.teaching-tip/u.test(d)) return this.page.teachingOff ? 0 : COUNTS.other;
    if (/xpath=ancestor::td/u.test(d)) return 1;
    if (/role\(cell,/u.test(d)) return 1;
    if (/consolidation-journal"\] tbody\)$/u.test(d)) return process.env.ERP_FAKE_FIVEENTRIES ? 5 : 6;
    if (/costing-journals[^>]*>css\(dd a\)/u.test(d)) return this.page.reversed ? 2 : 1;
    if (/role\(table,(凭证行|Journal lines)\)>css\(tbody tr\)/u.test(d)) return 3;
    if (/tinv-list-scroll\)>css\(tbody tr button\)/u.test(d)) return COUNTS.invoiceOpeners;
    if (/role\(table,(订单列表|Orders)\)|role\(table,(报价列表|Quotes)\)/u.test(d)) return COUNTS.lists;
    if (process.env.ERP_FAKE_NODIFF && /job-costing-difference/u.test(d)) return 0;
    return COUNTS.other;
  }
  async innerText() {
    const d = this.desc;
    if (/ai-interpret-answer/u.test(d) && process.env.ERP_FAKE_BADFIGURE) return "少分配 102000.00 元 102000.00 is under-applied";
    if (/ai-interpret-answer/u.test(d) && /costing-postings/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_LEAK ? `${COSTING_ANSWER} ${seeded.orderId}` : COSTING_ANSWER;
    if (/ai-interpret-answer/u.test(d)) return process.env.ERP_FAKE_LEAK ? `${ANSWER} ${seeded.orderId}` : ANSWER;
    if (/costing-run/u.test(d)) return process.env.ERP_FAKE_NOBATCH ? "Posted" : `${this.page.batch} Posted`;
    if (/css\(div\.body\)$/u.test(d)) return process.env.ERP_FAKE_NOMODULE ? `分批法成本结转 ${this.page.batch}` : `分批法成本结转 ${this.page.batch} 来源模块: JOBCOST Source module: JOBCOST`;
    const cell = /nth\((\d)\)>css\(td\)>nth\(6\)$/u.exec(d);
    if (cell) return cell[1] === "0" ? "10" : "4";
    if (/未结项|Open item/u.test(d)) return process.env.ERP_FAKE_STATUSWRONG ? (d.includes("未结项") ? "✓\n已结清" : "✓\nSettled") : d.includes("未结项") ? "!\n未结" : "!\nOpen";
    if (/css\(h3\)(>first)?$/u.test(d)) return `Sales invoice · ${invoiceNo}`;
    return FIGURES;
  }
  async evaluate(fn) {
    const source = String(fn);
    if (source.includes("elementFromPoint")) return true;
    if (source.includes("scrollIntoView")) return undefined;
    if (source.includes("activeElement")) return true;
    if (source.includes("clipPath")) return { name: "✦ 问 AI Ask AI", oneLine: true, hasSpan: true, hidden: false, spanRects: 1, spanInside: true, uncut: true, overflow: false };
    if (source.includes("element.scrollWidth > element.clientWidth")) return !process.env.ERP_FAKE_NOWRAPOVERFLOW;
    if (source.includes("element.scrollLeft =")) return undefined;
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
  url() {
    return "http://127.0.0.1:4391/#/costing-postings/run-1?company=DEFAULT";
  }
  async goto(url) {
    this.log.push(`goto ${url}`);
    this.lastGoto = url;
  }
  async waitForTimeout() {}
  async waitForURL() {}
  async waitForFunction() {}
  async screenshot() {}
  async evaluate(fn) {
    const source = String(fn);
    if (source.includes("localStorage")) return { width: this.size.width, prefs: { ...this.prefs, ...(this.teachingOff ? { teaching: false } : {}) } };
    if (source.includes("scrollTo")) return undefined;
    if (source.includes("location.hash")) return "#/settlement";
    if (source.includes("scrollBy")) return undefined;
    if (source.includes("elementFromPoint") || source.includes("34.94")) return true;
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
