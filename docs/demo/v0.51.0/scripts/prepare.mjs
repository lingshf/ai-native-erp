// Demo v0.51.0 准备脚本（发布文档，不属于产品与 CI 代码；只用虚构数据，沿用 v0.23.0）：
// 在已迁移的新账套上初始化公司与财年，建立贸易控制科目，并加入存货控制科目 1310。
// 用法：在应用树根目录运行 node <工具树>/docs/demo/v0.51.0/scripts/prepare.mjs <账套.sqlite> <财年>
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// 产品代码取自当前工作目录（被演示的应用树），而不是脚本所在的工具树：两棵树的账套结构可能不同。
const fromApp = (path) => import(pathToFileURL(resolve(process.cwd(), path)).href);
const { MasterDataService } = await fromApp("packages/core/src/application/index.ts");
const { createMasterDataStore } = await fromApp("packages/infra/src/storage/master-data.ts");

const [filename, year] = process.argv.slice(2);
if (!filename || !year) throw new Error("usage: prepare.mjs <db.sqlite> <fiscal-year>");
const store = createMasterDataStore({ filename });
try {
  const master = new MasterDataService(store);
  await master.initialize(Number(year));
  for (const [code, category, reportGroup, controlModule] of [
    ["2100", "LIABILITY", "payables", "AP"],
    ["1250", "ASSET", "prepayments", "AP"],
    ["1300", "ASSET", "receivables", "AR"],
    ["2300", "LIABILITY", "otherLiabilities", "AR"],
    ["1400", "ASSET", "otherAssets", "TAX"],
    ["2200", "LIABILITY", "taxLiabilities", "TAX"],
    ["1310", "ASSET", "inventory", "INVENTORY"],
  ])
    await master.saveAccount(
      "DEFAULT",
      {
        code,
        name: `虚构 ${code}`,
        category,
        reportGroup,
        controlModule,
        purpose: "control",
        normalSide: category === "ASSET" ? "DEBIT" : "CREDIT",
        contraOf: null,
        active: true,
        manualAllowed: false,
      },
      0,
    );
  // GL-COST-01 (scenes 35-36, 43-45; process costing uses 1510/1520/1530 and 5300 as conversion, activity costing 1510 and 5300 for all three pools): the six postable, non-control accounts the cost posting form offers. The capture script names the same codes.
  for (const [code, category, reportGroup, normalSide] of [
    ["1510", "ASSET", "inventory", "DEBIT"],
    ["1520", "ASSET", "inventory", "DEBIT"],
    ["1530", "ASSET", "inventory", "DEBIT"],
    ["5200", "EXPENSE", "costOfSales", "DEBIT"],
    ["2400", "LIABILITY", "otherLiabilities", "CREDIT"],
    ["5300", "EXPENSE", "operatingExpense", "DEBIT"],
  ])
    await master.saveAccount(
      "DEFAULT",
      {
        code,
        name: `虚构 ${code}`,
        category,
        reportGroup,
        controlModule: null,
        purpose: "general",
        normalSide,
        contraOf: null,
        active: true,
        manualAllowed: true,
      },
      0,
    );
  console.log("prepared", filename, year);
} finally {
  await store.close();
}
