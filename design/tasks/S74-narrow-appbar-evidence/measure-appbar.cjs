// S74 ④（D1279）窄屏顶栏量测：用真实 tokens / base / components / shell.css 与 AppBar 的 DOM 结构（app/AppBar.tsx、
// companies/company-switcher.tsx）拼一个静态页，在 Chromium 里量：
// - base / C-639：改动前的 CSS（git 取 BASE，默认 a3213c7）及其上的 D1279 候选，复现任务书 :37–:70 的 639 / 640 证据；
// - C：同一 base 上的 D1281 候选（679 / 680）；
// - head：工作区当前的 CSS（验收 v6）。
// 每组另有 -wide（宽文字夹具）。
// 用法（仓库根目录）：node design/tasks/S74-narrow-appbar-evidence/measure-appbar.cjs
// 可用 CHROME=<chrome.exe 路径> 指定浏览器、BASE=<commit> 指定改动前版本；不启动应用服务器、不读任何账套。
const { chromium } = require(`${process.cwd()}/node_modules/playwright`);
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const files = ["tokens.css", "base.css", "components.css", "shell.css"].map((file) => `packages/web/src/theme/${file}`);
const BASE = process.env.BASE ?? "a3213c7";
const baseCss = files.map((file) => execFileSync("git", ["show", `${BASE}:${file}`], { encoding: "utf8" })).join("\n");
const headCss = files.map((file) => fs.readFileSync(path.join(process.cwd(), file), "utf8")).join("\n");
const candidate = (twoRowsUpTo) =>
  "@media (max-width: 760px) { .appbar-prefs { flex-shrink: 0; } .appbar-prefs select { min-width: max-content; } .appbar-company select { text-overflow: ellipsis; } }" +
  `@media (max-width: ${twoRowsUpTo}px) { :root { --appbar-h: 96px; } .appbar { flex-wrap: wrap; align-content: center; row-gap: var(--space-2); } .appbar-company { flex: 1 1 0; } .appbar-prefs { flex-basis: 100%; justify-content: flex-end; } }`;
// 宽字体夹具同 appbar-layout-gui.slow.test.ts 的 WIDE_TEXT_SPACING。
const WIDE = ".appbar, .appbar * { letter-spacing: 1.2px !important; }";
// D1279 证据的宽度；D1281 把两行断点由 639 / 640 上移到 679 / 680（CI Linux 字体下宽文字英文 640 px 公司只有 114 px）。
const d1279Widths = [390, 639, 640, 700, 760];
const d1281Widths = [390, 640, 679, 680, 760];
const groups = [
  ["base", baseCss, "", d1279Widths],
  ["C-639", baseCss, candidate(639), d1279Widths],
  ["C", baseCss, candidate(679), d1281Widths],
  ["head", headCss, "", d1281Widths],
];
const variants = groups.flatMap(([name, css, extra, widths]) => [
  { name, css, extra, widths },
  { name: `${name}-wide`, css, extra: WIDE + extra, widths },
]);

// 文字同 ui/labels.ts:122–127、:272–277 与 app-company-switch.tsx:8；长公司名同 appbar-layout-gui.slow.test.ts 的 LONG。
const L = {
  zh: { title: "AI 原生 ERP", fav: "收藏此页", ask: "问 AI", co: "当前公司", lang: "语言", theme: "主题", red: "专业红", green: "专业绿", teach: "显示教学说明" },
  en: { title: "AI-native ERP", fav: "Favorite this page", ask: "Ask AI", co: "Current company", lang: "Language", theme: "Theme", red: "Professional red", green: "Professional green", teach: "Show teaching explanations" },
};
const LONG = "LONG · Hangzhou Riverside Precision Instruments and Teaching Supplies Co., Ltd.";
const option = (text, on) => `<option${on ? " selected" : ""}>${text}</option>`;
const html = (lang, color, { css, extra }) => {
  const l = L[lang];
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>${css}\n${extra}</style></head><body>
<header class="appbar"><span class="brand-mark"><span></span><span></span><span></span></span><h1>${l.title}</h1>
<button type="button" class="appbar-ai" aria-label="${l.fav}">☆ <span>${l.fav}</span></button>
<button type="button" class="appbar-ai">✦ <span>${l.ask}</span></button>
<div class="appbar-pref appbar-company"><label for="workspace-company">${l.co}</label><select id="workspace-company" title="${LONG}">${option("DEMO · 演示公司")}${option(LONG, true)}</select></div>
<fieldset class="appbar-prefs"><legend>prefs</legend>
<div class="appbar-pref"><label for="workspace-language">${l.lang}</label><select id="workspace-language">${option("中文", lang === "zh")}${option("English", lang === "en")}</select></div>
<div class="appbar-pref"><label for="workspace-theme">${l.theme}</label><select id="workspace-theme">${option(l.red, color === "red")}${option(l.green, color === "green")}</select></div>
<label class="checkbox-label"><input type="checkbox"><span>${l.teach}</span></label></fieldset></header><main>x</main></body></html>`;
};

/** 每个下拉框的宽度与其 max-content 宽度（克隆一份去掉宽度约束后量），以及顶栏、页面、公司宽度。 */
const facts = () => {
  const select = (id) => {
    const element = document.getElementById(id);
    const clone = element.cloneNode(true);
    clone.removeAttribute("id");
    clone.style.cssText = "position:absolute;visibility:hidden;width:max-content;min-width:0;max-width:none";
    element.parentElement.append(clone);
    const natural = clone.getBoundingClientRect().width;
    clone.remove();
    return { width: Math.round(element.getBoundingClientRect().width), natural: Math.round(natural) };
  };
  const bar = document.querySelector(".appbar");
  const company = document.getElementById("workspace-company");
  return {
    page: document.documentElement.scrollWidth,
    viewport: innerWidth,
    barHeight: Math.round(bar.getBoundingClientRect().height),
    appbarH: Number.parseFloat(getComputedStyle(bar).getPropertyValue("--appbar-h")),
    company: Math.round(company.getBoundingClientRect().width),
    companyOverflow: getComputedStyle(company).textOverflow,
    language: select("workspace-language"),
    theme: select("workspace-theme"),
  };
};

(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage();
  console.log("variant width lang theme | page/viewport bar/--appbar-h company(overflow) | language w/natural theme w/natural | verdict");
  for (const variant of variants)
    for (const width of variant.widths)
      for (const [lang, color] of [["zh", "red"], ["zh", "green"], ["en", "red"], ["en", "green"]]) {
        await page.setViewportSize({ width, height: 600 });
        await page.setContent(html(lang, color, variant));
        const f = await page.evaluate(facts);
        const ok =
          f.page <= f.viewport &&
          Math.abs(f.barHeight - f.appbarH) < 0.5 &&
          f.company >= 120 &&
          f.companyOverflow === "ellipsis" &&
          f.language.width >= f.language.natural - 0.5 &&
          f.theme.width >= f.theme.natural - 0.5;
        console.log(
          `${variant.name} ${width} ${lang} ${color} | ${f.page}/${f.viewport} ${f.barHeight}/${f.appbarH} ${f.company}(${f.companyOverflow}) | ${f.language.width}/${f.language.natural} ${f.theme.width}/${f.theme.natural} | ${ok ? "PASS" : "FAIL"}`,
        );
      }
  await browser.close();
})();
