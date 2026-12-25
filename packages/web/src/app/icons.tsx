/**
 * UI-23 (D1292) menu icons: one stroked path per sidebar entry on a 24 px grid, in sidebar order.
 * Keys are a link's route `to` or a heading's text key. Paths are copied verbatim from
 * design/tasks/UI-23-evidence/nav-icons.json; change an icon there first. ✦ is reserved for AI.
 */
export const navIcons: Readonly<Record<string, string>> = {
  "shell.nav.favorites":
    "M12 3.5L14.23 9.43L20.56 9.72L15.61 13.67L17.29 19.78L12 16.3L6.71 19.78L8.39 13.67L3.44 9.72L9.77 9.43Z", // 五角星
  "shell.nav.recent": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM12 7L12 12L15.5 14", // 时钟
  "/": "M4.5 17a7.5 7.5 0 1 1 15 0M12 17L15.5 11M12 17h.01M4 20.5L20 20.5", // 仪表盘
  "shell.nav.daily": "M4 20h4L19 9l-4-4L4 16zM13 7L17 11", // 铅笔
  "/journals":
    "M7 3H17A2 2 0 0 1 19 5V19A2 2 0 0 1 17 21H7A2 2 0 0 1 5 19V5A2 2 0 0 1 7 3ZM8 8L16 8M12 8L12 18", // 单据里画 T 字账
  "/events": "M13 3L5.5 13.5L11.5 13.5L10.5 21L18.5 10.5L12.5 10.5Z", // 闪电
  "/bank-statements":
    "M3 9L12 4L21 9M3 9L21 9M6 12L6 17M10 12L10 17M14 12L14 17M18 12L18 17M3 20L21 20", // 银行大楼
  "/bank-reconciliation":
    "M3.5 6.5L5 8L7.5 5M10.5 6.5L20.5 6.5M3.5 12L5 13.5L7.5 10.5M10.5 12L20.5 12M3.5 17.5L5 19L7.5 16M10.5 17.5L20.5 17.5", // 逐行打勾
  "shell.nav.purchasing":
    "M3 4L5.5 4L7.5 15L18 15L20 7.5L6.2 7.5M7.75 19a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0 -2.5 0ZM15.75 19a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0 -2.5 0Z", // 购物车
  "/trade-quotes": "M3 12.6V4.5A1.5 1.5 0 0 1 4.5 3h8.1l8.4 8.4-9.6 9.6zM7.5 7.5h.01", // 价签
  "/trade-orders":
    "M7 4.5H17A2 2 0 0 1 19 6.5V19A2 2 0 0 1 17 21H7A2 2 0 0 1 5 19V6.5A2 2 0 0 1 7 4.5ZM10 3H14A1 1 0 0 1 15 4V5A1 1 0 0 1 14 6H10A1 1 0 0 1 9 5V4A1 1 0 0 1 10 3ZM8.5 11L15.5 11M8.5 15L13 15", // 订单夹板
  "/trade-invoices":
    "M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21zM9 8L15 8M9 12L15 12M9 16L12.5 16", // 锯齿底边的票据
  "/trade-settlements": "M4 8L18 8M15 5L18 8L15 11M20 16L6 16M9 13L6 16L9 19", // 一去一回两支箭头
  "/trade-adjustments": "M9 14L4 9L9 4M4 9h10.5a5.5 5.5 0 0 1 0 11H11", // 回转箭头
  "/inventory": "M12 3L20 7.5L20 16.5L12 21L4 16.5L4 7.5ZM4 7.5L12 12L20 7.5M12 12L12 21", // 货箱
  "shell.nav.periodEnd":
    "M5.5 5H18.5A2 2 0 0 1 20.5 7V18.5A2 2 0 0 1 18.5 20.5H5.5A2 2 0 0 1 3.5 18.5V7A2 2 0 0 1 5.5 5ZM3.5 10L20.5 10M8 3L8 7M16 3L16 7", // 日历
  "/fx-revaluations":
    "M20.5 12a8.5 8.5 0 0 1-15.2 5.2M5 21L5.3 17.2L9 17.5M3.5 12a8.5 8.5 0 0 1 15.2-5.2M19 3L18.7 6.8L15 6.5M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z", // 硬币外加循环箭头
  "/tax-settlements":
    "M5.3 7.5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM14.3 16.5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM18 6L6 18", // 百分号
  "/costing-postings":
    "M4 14v4.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V14M12 3L12 14M8 10L12 14L16 10", // 箭头落入托盘
  "/deferral-schedules": "M6 3L18 3M6 21L18 21M7 3v3.5l5 5.5-5 5.5V21M17 3v3.5l-5 5.5 5 5.5V21", // 沙漏
  "/period-close":
    "M7 10.5H17A2 2 0 0 1 19 12.5V18.5A2 2 0 0 1 17 20.5H7A2 2 0 0 1 5 18.5V12.5A2 2 0 0 1 7 10.5ZM8 10.5v-3a4 4 0 0 1 8 0v3M12 14.5L12 16.5", // 锁
  "shell.nav.reports": "M4 4v16h16M8.5 16L8.5 11M12.5 16L12.5 7M16.5 16L16.5 10", // 坐标轴与柱
  "/reports/trial":
    "M12 4L12 20M8 20L16 20M5 7L19 7M5 7L2.8 13M5 7L7.2 13M2.8 13a2.2 2.2 0 0 0 4.4 0zM19 7L16.8 13M19 7L21.2 13M16.8 13a2.2 2.2 0 0 0 4.4 0z", // 天平
  "/ledger-reports":
    "M5.5 4.5H18.5A2 2 0 0 1 20.5 6.5V17.5A2 2 0 0 1 18.5 19.5H5.5A2 2 0 0 1 3.5 17.5V6.5A2 2 0 0 1 5.5 4.5ZM3.5 9.5L20.5 9.5M3.5 14.5L20.5 14.5M10 9.5L10 19.5", // 表格
  "/ledger":
    "M12 6.5C10 5 7 4.5 4 5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5L12 20.5", // 摊开的账簿
  "/trade-reports":
    "M4 6L15 6M4 10.5L11 10.5M4 15L9 15M12 16.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0ZM16.5 14L16.5 16.5L18.3 17.6", // 清单加时钟
  "/cash-forecast":
    "M4.5 5H14.5A1.5 1.5 0 0 1 16 6.5V12.5A1.5 1.5 0 0 1 14.5 14H4.5A1.5 1.5 0 0 1 3 12.5V6.5A1.5 1.5 0 0 1 4.5 5ZM7.5 9.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM13 18L21 18M18.5 15.5L21 18L18.5 20.5", // 钞票加向前箭头
  "shell.nav.topics":
    "M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11v4.5c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3V11M21.5 9L21.5 14", // 学士帽
  "shell.nav.assets":
    "M5.5 4.5H18.5A2 2 0 0 1 20.5 6.5V17.5A2 2 0 0 1 18.5 19.5H5.5A2 2 0 0 1 3.5 17.5V6.5A2 2 0 0 1 5.5 4.5ZM7.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM11 8.5L11 9.5M17.5 9.5L17.5 14.5", // 保险柜
  "/fixed-asset-depreciation": "M3 6L9 12L13 9L21 17M21 12L21 17L16 17", // 下行折线
  "/intangible-assets":
    "M9 18L15 18M10 21L14 21M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3z", // 灯泡
  "/investment-property":
    "M3.5 11L12 4L20.5 11M5.5 9.5V20h13V9.5M12 17.5L12 12M9.5 14.5L12 12L14.5 14.5", // 房子里的上升箭头
  "/asset-group-impairment":
    "M4.7 3.5H9.3A1.2 1.2 0 0 1 10.5 4.7V9.3A1.2 1.2 0 0 1 9.3 10.5H4.7A1.2 1.2 0 0 1 3.5 9.3V4.7A1.2 1.2 0 0 1 4.7 3.5ZM14.7 3.5H19.3A1.2 1.2 0 0 1 20.5 4.7V9.3A1.2 1.2 0 0 1 19.3 10.5H14.7A1.2 1.2 0 0 1 13.5 9.3V4.7A1.2 1.2 0 0 1 14.7 3.5ZM4.7 13.5H9.3A1.2 1.2 0 0 1 10.5 14.7V19.3A1.2 1.2 0 0 1 9.3 20.5H4.7A1.2 1.2 0 0 1 3.5 19.3V14.7A1.2 1.2 0 0 1 4.7 13.5ZM17 13.5L17 20.5M14.5 18L17 20.5L19.5 18", // 一组资产加向下箭头
  "/inventory-costing":
    "M5 4H14A1 1 0 0 1 15 5V7A1 1 0 0 1 14 8H5A1 1 0 0 1 4 7V5A1 1 0 0 1 5 4ZM5 10H14A1 1 0 0 1 15 11V13A1 1 0 0 1 14 14H5A1 1 0 0 1 4 13V11A1 1 0 0 1 5 10ZM5 16H14A1 1 0 0 1 15 17V19A1 1 0 0 1 14 20H5A1 1 0 0 1 4 19V17A1 1 0 0 1 5 16ZM19 5L19 19M17 17L19 19L21 17", // 分层货物加出库顺序
  "/inventory-write-down":
    "M9 3L15 6.2L15 13L9 16.2L3 13L3 6.2ZM3 6.2L9 9.5L15 6.2M9 9.5L9 16.2M18.5 9L18.5 20M16.5 18L18.5 20L20.5 18", // 货箱加向下箭头
  "/borrowing-costs":
    "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0ZM8.5 9.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0ZM13.5 14.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0ZM15 9L9 15", // 硬币里的百分号
  "/government-grants":
    "M4.5 8H19.5A1 1 0 0 1 20.5 9V11A1 1 0 0 1 19.5 12H4.5A1 1 0 0 1 3.5 11V9A1 1 0 0 1 4.5 8ZM5 12v8.5h14V12M12 8L12 20.5M12 8C10.5 4 7 4 7 6.2S10 8 12 8M12 8c1.5-4 5-4 5-1.8S14 8 12 8", // 礼盒
  "/nonmonetary-exchange":
    "M4.2 3H8.8A1.2 1.2 0 0 1 10 4.2V8.8A1.2 1.2 0 0 1 8.8 10H4.2A1.2 1.2 0 0 1 3 8.8V4.2A1.2 1.2 0 0 1 4.2 3ZM15.2 14H19.8A1.2 1.2 0 0 1 21 15.2V19.8A1.2 1.2 0 0 1 19.8 21H15.2A1.2 1.2 0 0 1 14 19.8V15.2A1.2 1.2 0 0 1 15.2 14ZM14 5.5h3.5a2 2 0 0 1 2 2V11M17.5 9L19.5 11L21.5 9M10 18.5H6.5a2 2 0 0 1-2-2V13M2.5 15L4.5 13L6.5 15", // 两件资产互换
  "/held-for-sale": "M5 3L5 21M5 5h13l-2 3.5 2 3.5H5", // 挂牌
  "/lessor-lease":
    "M3 9a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM10 9L18 9M15 9L15 11.5M17.5 9L17.5 11M12 17L21 17M18 14L21 17L18 20", // 钥匙加向外箭头
  "shell.nav.instruments":
    "M5.5 7H8.5A.5 .5 0 0 1 9 7.5V14.5A.5 .5 0 0 1 8.5 15H5.5A.5 .5 0 0 1 5 14.5V7.5A.5 .5 0 0 1 5.5 7ZM7 4L7 7M7 15L7 19M15.5 9H18.5A.5 .5 0 0 1 19 9.5V15.5A.5 .5 0 0 1 18.5 16H15.5A.5 .5 0 0 1 15 15.5V9.5A.5 .5 0 0 1 15.5 9ZM17 5L17 9M17 16L17 20", // K 线
  "/debt-investment":
    "M5.5 5H18.5A2 2 0 0 1 20.5 7V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17V7A2 2 0 0 1 5.5 5ZM7 9.5L12 9.5M7 13L10.5 13M13 12.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z", // 带印章的债券
  "/fvoci-debt":
    "M5.5 5H18.5A2 2 0 0 1 20.5 7V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17V7A2 2 0 0 1 5.5 5ZM7 9L12 9M7 14.5c1.5-3 3-3 4.5 0s3 3 4.5 0", // 债券里的波浪
  "/fair-value-investment": "M4 4v16h16M7 15L10.5 11L13.5 13.5L19 7", // 行情走势
  "/fair-value-measurement":
    "M3 11h7v8H3ZM14 11h7v8h-7ZM2 11l2-5h5l2 5M13 11l2-5h5l2 5M15.5 15l1.5 1.5l2.5-2.5", // 两个货摊，一个打勾
  "/expected-credit-loss":
    "M11 2.5H13A3 3 0 0 1 16 5.5V18.5A3 3 0 0 1 13 21.5H11A3 3 0 0 1 8 18.5V5.5A3 3 0 0 1 11 2.5ZM10.4 7a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0ZM10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0ZM10.4 17a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z", // 三灯信号
  "/bond-payable":
    "M4.5 4H13.5A1.5 1.5 0 0 1 15 5.5V12.5A1.5 1.5 0 0 1 13.5 14H4.5A1.5 1.5 0 0 1 3 12.5V5.5A1.5 1.5 0 0 1 4.5 4ZM6 7.5L11 7.5M6 10.5L9 10.5M18 10v5.5a3 3 0 0 1-3 3H9M11 16L8.5 18.5L11 21", // 债券加转换箭头
  "/equity-method": "M3 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM9 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z", // 两圆相交
  "/equity-method-transition": "M3 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM9 6v12M15 12h6M18 9l3 3l-3 3", // 切开的圆与向外箭头
  "/business-combination": "M3 4h5v5H3ZM3 15h5v5H3ZM14 8h7v8h-7ZM8 6.5L14 10M8 17.5L14 14", // 两家并入一家
  "/consolidation-elimination":
    "M10 3H14A1 1 0 0 1 15 4V7A1 1 0 0 1 14 8H10A1 1 0 0 1 9 7V4A1 1 0 0 1 10 3ZM4 16H8A1 1 0 0 1 9 17V20A1 1 0 0 1 8 21H4A1 1 0 0 1 3 20V17A1 1 0 0 1 4 16ZM16 16H20A1 1 0 0 1 21 17V20A1 1 0 0 1 20 21H16A1 1 0 0 1 15 20V17A1 1 0 0 1 16 16ZM12 8L12 12M6 16v-4h12v4", // 母子公司结构
  "/fx-statement-translation":
    "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM3 12L21 12M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z", // 地球
  "shell.nav.liabilities":
    "M5.5 4H18.5A2 2 0 0 1 20.5 6V18A2 2 0 0 1 18.5 20H5.5A2 2 0 0 1 3.5 18V6A2 2 0 0 1 5.5 4ZM12 4L12 20M6 9L9.5 9M14.5 9L18 9M14.5 13L18 13", // 左右两栏
  "/lease-liability":
    "M3.5 15a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0ZM11.2 11.8L19.5 3.5M16 7L18.5 9.5M18 5L20 7", // 钥匙
  "/sale-leaseback": "M3 11L8 7L13 11V20H3ZM13 9h4a3.5 3.5 0 0 1 0 7h-4M15 14l-2 2l2 2", // 房屋与回转箭头
  "/provisions": "M3 12a9 9 0 0 1 18 0zM12 12v6.5a2 2 0 0 1-4 0", // 雨伞
  "/profit-appropriation": "M21 12a9 9 0 1 1-9-9v9zM15 3.5A9 9 0 0 1 20.5 9H15z", // 切开的饼
  "/earnings-per-share":
    "M5.5 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 9a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z", // 人加硬币
  "/share-based-payment":
    "M6.5 9a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0ZM8.5 13.5L7 21L12 18.5L17 21L15.5 13.5", // 奖章
  "/defined-benefit-plan":
    "M12 3l7 3v6c0 4-3 7-7 9c-4-2-7-5-7-9V6zM12 8a2 2 0 1 1 0 4a2 2 0 1 1 0-4M9 16c1-2 5-2 6 0", // 盾牌里一个人
  "/debt-restructuring":
    "M9.5 14.5 7 17a3 3 0 0 1-4.2-4.2l2.5-2.5a3 3 0 0 1 4.2 0M14.5 9.5 17 7a3 3 0 0 1 4.2 4.2l-2.5 2.5a3 3 0 0 1-4.2 0M11 3L11.6 5.5M13 21L12.4 18.5", // 断开的链条
  "/subsequent-events":
    "M4.5 4.5H13.5A1.5 1.5 0 0 1 15 6V15A1.5 1.5 0 0 1 13.5 16.5H4.5A1.5 1.5 0 0 1 3 15V6A1.5 1.5 0 0 1 4.5 4.5ZM3 8.5L15 8.5M6.5 3L6.5 6M11.5 3L11.5 6M12 19.5L20.5 19.5M18 17L20.5 19.5L18 22", // 日历加向后箭头
  "/error-correction":
    "M4.5 15.5 13.5 6.5a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 19H8zM9 11L13.5 15.5M11 19L20 19", // 橡皮擦
  "/accounting-policy-change":
    "M4 7L13 7M17 7L20 7M13 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM4 17L7 17M11 17L20 17M7 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z", // 调节滑杆
  "shell.nav.revenueTax":
    "M7 4H17A2 2 0 0 1 19 6V6A2 2 0 0 1 17 8H7A2 2 0 0 1 5 6V6A2 2 0 0 1 7 4ZM7 10H17A2 2 0 0 1 19 12V12A2 2 0 0 1 17 14H7A2 2 0 0 1 5 12V12A2 2 0 0 1 7 10ZM7 16H17A2 2 0 0 1 19 18V18A2 2 0 0 1 17 20H7A2 2 0 0 1 5 18V18A2 2 0 0 1 7 16Z", // 一摞硬币
  "/revenue-recognition": "M3 20h3.6v-3.4h3.6v-3.4h3.6V9.8h3.6V6.4H21", // 五级台阶
  "/variable-consideration": "M4 20h16M7 20v-5M12 20v-9M17 20v-14M3 9h18", // 三柱与封顶线
  "/customer-loyalty-points":
    "M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2M14 11v2M14 15v2", // 带撕线的兑换券
  "/sales-with-right-of-return": "M4 11h16v10H4zM4 14.5h16M10 17.5h4M19 6.5H6M8.5 4L6 6.5L8.5 9", // 带回程箭头的货箱
  "/contract-costs":
    "M5 3H15L19 7V21H5ZM15 3V7H19M8 1.5V7.5a1.5 1.5 0 0 0 3 0V4M8 11.5H10.5V14.5H13V17.5H16", // 带回形针的合同页与向下台阶
  "/significant-financing":
    "M6.5 8.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0ZM10 8.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM3 19.5L20.5 19.5M17.5 16.5L20.5 19.5L17.5 22.5", // 钱币与向右的时间箭头
  "/deferred-tax":
    "M5.5 5H18.5A2 2 0 0 1 20.5 7V18.5A2 2 0 0 1 18.5 20.5H5.5A2 2 0 0 1 3.5 18.5V7A2 2 0 0 1 5.5 5ZM8 3L8 7M16 3L16 7M8.3 11a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0ZM13.3 16a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0ZM15 10.5L9 16.5", // 日历里的百分号
  "/bad-debt-allowance":
    "M5.5 5H18.5A2 2 0 0 1 20.5 7V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17V7A2 2 0 0 1 5.5 5ZM3.5 9.5L20.5 9.5M14 13L18 17M18 13L14 17", // 打叉的信用卡
  "shell.nav.management":
    "M5 7.5H19A2 2 0 0 1 21 9.5V18A2 2 0 0 1 19 20H5A2 2 0 0 1 3 18V9.5A2 2 0 0 1 5 7.5ZM9 7.5v-2A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3 13L21 13", // 公文包
  "shell.nav.costing": "M3 20.5V11l5 3.5V11l5 3.5V11l4 2.8V4h3.5v16.5z", // 工厂
  "/management/activity-costing": "M3 12h4l2.5-6 5 12 2.5-6H21", // 脉冲线
  "/management/process-costing":
    "M2.8 12a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM9.8 12a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM16.8 12a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM7.2 12L9.8 12M14.2 12L16.8 12", // 串联的工序
  "/management/job-costing":
    "M14.5 6.5a4 4 0 0 0-5.3 5.3l-5.4 5.4a1.6 1.6 0 0 0 2.3 2.3l5.4-5.4a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.3-.6-.6-2.3z", // 扳手
  "/management/support-allocation":
    "M12 3L12 9M5 9L19 9M5 9L5 19M12 9L12 19M19 9L19 19M3 17L5 19L7 17M10 17L12 19L14 17M17 17L19 19L21 17", // 一分为三
  "/management/joint-products":
    "M4.5 3.5H19.5L15 9.5H9ZM10.5 9.5L8.5 12M13.5 9.5L15.5 12M4.5 17.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM14 14.5H20V20.5H14Z", // 一只料槽两口各出一种不同产品 = 联产品
  "/management/variable-costing":
    "M5 9H9A1 1 0 0 1 10 10V19A1 1 0 0 1 9 20H5A1 1 0 0 1 4 19V10A1 1 0 0 1 5 9ZM15 4H19A1 1 0 0 1 20 5V19A1 1 0 0 1 19 20H15A1 1 0 0 1 14 19V5A1 1 0 0 1 15 4ZM14 10L20 10", // 两根柱，一根多一层固定费用
  "/management/variance": "M7 4L7 12M3 8L11 8M13 18L21 18M18 4L6 20", // ±
  "/management/high-low":
    "M4 19.5L20 5.5M4.4 17.8a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0ZM16.4 7.3a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0ZM10 11h.01M14 15h.01M9 16h.01", // 散点里连最高、最低点
  "shell.nav.budgeting":
    "M7 3H17A2 2 0 0 1 19 5V19A2 2 0 0 1 17 21H7A2 2 0 0 1 5 19V5A2 2 0 0 1 7 3ZM9 6H15A1 1 0 0 1 16 7V9A1 1 0 0 1 15 10H9A1 1 0 0 1 8 9V7A1 1 0 0 1 9 6ZM9 14h.01M12 14h.01M15 14h.01M9 17.5h.01M12 17.5h.01M15 17.5h.01", // 计算器
  "/management/budget":
    "M4.8 9H6.7A.8 .8 0 0 1 7.5 9.8V19.2A.8 .8 0 0 1 6.7 20H4.8A.8 .8 0 0 1 4 19.2V9.8A.8 .8 0 0 1 4.8 9ZM9.3 5H11.2A.8 .8 0 0 1 12 5.8V19.2A.8 .8 0 0 1 11.2 20H9.3A.8 .8 0 0 1 8.5 19.2V5.8A.8 .8 0 0 1 9.3 5ZM13.8 11H15.7A.8 .8 0 0 1 16.5 11.8V19.2A.8 .8 0 0 1 15.7 20H13.8A.8 .8 0 0 1 13 19.2V11.8A.8 .8 0 0 1 13.8 11ZM18.3 7H20.2A.8 .8 0 0 1 21 7.8V19.2A.8 .8 0 0 1 20.2 20H18.3A.8 .8 0 0 1 17.5 19.2V7.8A.8 .8 0 0 1 18.3 7Z", // 成对的柱
  "/management/flexible-budget":
    "M7 13L7 7M12 13L12 4M17 13L17 9M4 18L20 18M6.5 15.5L4 18L6.5 20.5M17.5 15.5L20 18L17.5 20.5", // 柱加双向箭头
  "/management/cash-budget":
    "M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M6 8H18A2 2 0 0 1 20 10V18A2 2 0 0 1 18 20H6A2 2 0 0 1 4 18V10A2 2 0 0 1 6 8ZM16 14h.01", // 钱包
  "/management/capital-budgeting":
    "M12 21L12 12M12 12c0-4 3-7 8-7 0 5-3 7-8 7zM12 15c0-3-2.5-5-7-5 0 4 2.5 5 7 5z", // 幼苗
  "/management/project-sensitivity": "M12 3v18M5 6h14M7 10h10M8.5 14h7M10 18h4", // 龙卷风图
  "/management/unequal-life-projects": "M3 8h9M3 14h15M20 5v14", // 长短不同的两条横条与共同终点竖线
  "/management/cost-of-capital": "M6.5 9h11l2 11h-15zM9.5 6a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z", // 砝码
  "/management/economic-order-quantity":
    "M4 6H13A1 1 0 0 1 14 7V15A1 1 0 0 1 13 16H4A1 1 0 0 1 3 15V7A1 1 0 0 1 4 6ZM14 10h4l3 3v3h-7M5.2 18a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0ZM15.2 18a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z", // 货车
  "/management/safety-stock": "M3 19h18M3 15h18M5 15V5l5 10V5l5 10V5l4 8", // 锯齿与储备带
  "/management/gradual-supply": "M3 19h18M3 19l4-11l7 11l4-11l3 5", // 斜升的锯齿
  "/management/credit-policy":
    "M5 5.5H19A2 2 0 0 1 21 7.5V16.5A2 2 0 0 1 19 18.5H5A2 2 0 0 1 3 16.5V7.5A2 2 0 0 1 5 5.5ZM3 10L21 10M6.5 14.5L10 14.5", // 信用卡
  "/management/optimal-cash-balance":
    "M5 6.5H19A2 2 0 0 1 21 8.5V15.5A2 2 0 0 1 19 17.5H5A2 2 0 0 1 3 15.5V8.5A2 2 0 0 1 5 6.5ZM9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM6.5 12h.01M17.5 12h.01", // 钞票
  "/management/short-term-financing": "M3 16h18M7 13v6M17 13v6M7 4v6M4.5 7.5L7 10l2.5-2.5", // 付款时间轴
  "/management/working-capital-financing":
    "M3 20h18M5 20v-6h14v6M5 14v-3h14v3M5 11c2.5-3 4.5 2 7 0s4.5-3 7 0", // 分层资金
  "/management/financial-leverage": "M3 15L21 9M12 12L9 19L15 19Z", // 杠杆与支点
  "/management/capital-structure": "M4 21h16M9 21V14h6v7M9 14V7h6v7M12 3.5h.01", // 上下叠放的两段竖条与顶端峰值点
  "/management/convertible-bond":
    "M3 6h8v12H3zM5.5 10h3M5.5 14h3M12 12h3M13.5 10.5 15 12l-1.5 1.5M16.5 18l2-5 1.5 2 1.5-6", // 债券凭证经箭头变为上涨股价线
  "/management/dividend-policy":
    "M3 13L3 21M3 14h3l3.5 2.5h4a1.5 1.5 0 0 1 0 3H10M13.5 19.5 19 17a1.5 1.5 0 0 1 1.5 2.5L15 21H3M11.5 7a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z", // 托着硬币的手
  "/management/funding-need-forecast":
    "M3 12a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM10 9L10 15M7 12L13 12M20 20L20 5M17.5 7.5L20 5L22.5 7.5", // 带加号的硬币与上升箭头
  "/management/sustainable-growth": "M4 20h16M6 16l4-4 3 3 6-7M15 8h4v4", // 稳步上升的折线
  "/management/managerial-statement-analysis":
    "M12 3v4M6 7h12M6 7v4M12 7v4M18 7v4M4 11h4v4H4zM10 11h4v4h-4zM16 11h4v4h-4zM4 19h16", // 杜邦树
  "/management/portfolio-risk": "M3 9c3-4 6-4 9 0s6 4 9 0M3 9c3 4 6 4 9 0s6-4 9 0M3 19h18", // 两条反向波浪叠成平线
  "/management/bond-valuation":
    "M4.5 4H14.5A1.5 1.5 0 0 1 16 5.5V13.5A1.5 1.5 0 0 1 14.5 15H4.5A1.5 1.5 0 0 1 3 13.5V5.5A1.5 1.5 0 0 1 4.5 4ZM6 7.5L12 7.5M6 10.5L9.5 10.5M12.5 16a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM18.5 18.5L21 21", // 债券加放大镜
  "/management/stock-valuation":
    "M3 14L7 10L10 12.5L15 7M13 16.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM19 19L21.5 21.5", // 行情线加放大镜
  "/management/enterprise-valuation":
    "M3 21L11 21M4 21V4.5A1.5 1.5 0 0 1 5.5 3H11.5A1.5 1.5 0 0 1 13 4.5V11M7 7L9 7M7 10.5L9 10.5M7 14L9 14M12.5 16a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM18.5 18.5L21 21", // 楼房加放大镜
  "/management/lease-or-buy":
    "M3 8a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M8 8h4.5M11 8v2.5M12 13h2l1.5 6h5l1-4h-6.7M16 21.5h.01M20 21.5h.01", // 钥匙对购物车
  "/management/option-valuation":
    "M3 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6.8 11.1L17.2 5.9M6.8 12.9L17.2 18.1", // 单期二叉树
  "shell.nav.decisions": "M12 3L12 21M12 5h6.5l2 2-2 2H12M12 11H5.5l-2 2 2 2H12", // 路标
  "/management/cvp": "M4 20L20 4M4 14L20 6M14.2 8a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z", // 收入线与成本线相交
  "/management/sales-mix":
    "M9.5 3H14.5A1.5 1.5 0 0 1 16 4.5V19.5A1.5 1.5 0 0 1 14.5 21H9.5A1.5 1.5 0 0 1 8 19.5V4.5A1.5 1.5 0 0 1 9.5 3ZM8 9L16 9M8 14L16 14", // 分段堆叠柱
  "/management/special-order":
    "M7 4.5H17A2 2 0 0 1 19 6.5V19A2 2 0 0 1 17 21H7A2 2 0 0 1 5 19V6.5A2 2 0 0 1 7 4.5ZM10 3H14A1 1 0 0 1 15 4V5A1 1 0 0 1 14 6H10A1 1 0 0 1 9 5V4A1 1 0 0 1 10 3ZM12 10L12 17M8.5 13.5L15.5 13.5", // 订单夹板加号
  "/management/make-or-buy": "M12 21L12 13M12 13 6 6M12 13l6-7M6 9.5L6 6L9.5 6M14.5 6L18 6L18 9.5", // 分岔箭头
  "/management/keep-or-drop":
    "M4 6.5L20 6.5M9 6.5v-2h6v2M6 6.5l1 13.5h10l1-13.5M10 10L10 16.5M14 10L14 16.5", // 垃圾桶
  "/management/product-mix": "M3.5 4.5h17l-6.5 8v6.5l-4 2v-8.5z", // 漏斗
  "/management/product-pricing":
    "M3 10.5V4A1 1 0 0 1 4 3h6.5l6 6-7.5 7.5zM6.5 6.5h.01M18 14L18 21M14.5 17.5L21.5 17.5", // 价签加加号
  "shell.nav.performance":
    "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0ZM7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z", // 靶心
  "/management/segments":
    "M5 3.5H9A1.5 1.5 0 0 1 10.5 5V9A1.5 1.5 0 0 1 9 10.5H5A1.5 1.5 0 0 1 3.5 9V5A1.5 1.5 0 0 1 5 3.5ZM15 3.5H19A1.5 1.5 0 0 1 20.5 5V9A1.5 1.5 0 0 1 19 10.5H15A1.5 1.5 0 0 1 13.5 9V5A1.5 1.5 0 0 1 15 3.5ZM5 13.5H9A1.5 1.5 0 0 1 10.5 15V19A1.5 1.5 0 0 1 9 20.5H5A1.5 1.5 0 0 1 3.5 19V15A1.5 1.5 0 0 1 5 13.5ZM15 13.5H19A1.5 1.5 0 0 1 20.5 15V19A1.5 1.5 0 0 1 19 20.5H15A1.5 1.5 0 0 1 13.5 19V15A1.5 1.5 0 0 1 15 13.5Z", // 四格
  "/management/investment-center":
    "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM8.5 15.5L15.5 8.5M10 8.5L15.5 8.5L15.5 14", // 圆内上扬箭头
  "/management/transfer-pricing":
    "M4 8H8A1 1 0 0 1 9 9V19A1 1 0 0 1 8 20H4A1 1 0 0 1 3 19V9A1 1 0 0 1 4 8ZM16 8H20A1 1 0 0 1 21 9V19A1 1 0 0 1 20 20H16A1 1 0 0 1 15 19V9A1 1 0 0 1 16 8ZM9 12L15 12M13 10L15 12L13 14", // 两个单位间的箭头
  "/management/economic-value-added":
    "M6 4h12l3.5 5L12 21 2.5 9zM2.5 9L21.5 9M9.5 4 8 9l4 12 4-12-1.5-5", // 钻石
  "shell.nav.setup":
    "M9.47 5.9L10.87 5.5L11.01 3.05L12.99 3.05L13.13 5.5L14.53 5.9L15.8 6.6L17.63 4.98L19.02 6.37L17.4 8.2L18.1 9.47L18.5 10.87L20.95 11.01L20.95 12.99L18.5 13.13L18.1 14.53L17.4 15.8L19.02 17.63L17.63 19.02L15.8 17.4L14.53 18.1L13.13 18.5L12.99 20.95L11.01 20.95L10.87 18.5L9.47 18.1L8.2 17.4L6.37 19.02L4.98 17.63L6.6 15.8L5.9 14.53L5.5 13.13L3.05 12.99L3.05 11.01L5.5 10.87L5.9 9.47L6.6 8.2L4.98 6.37L6.37 4.98L8.2 6.6ZM9.2 12a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0Z", // 齿轮
  "/companies":
    "M4 21V4.5A1.5 1.5 0 0 1 5.5 3h7A1.5 1.5 0 0 1 14 4.5V21M14 9h4.5A1.5 1.5 0 0 1 20 10.5V21M2.5 21L21.5 21M7.5 7h.01M10.5 7h.01M7.5 11h.01M10.5 11h.01M7.5 15h.01M10.5 15h.01", // 办公楼
  "/accounts": "M4 5L14 5M6 5v11h3M6 10.5L9 10.5M11 10.5L20 10.5M11 16L20 16", // 缩进的树形清单
  "/dimensions":
    "M12 12L12 3M12 12L4 17M12 12L20 17M9.5 5.5L12 3L14.5 5.5M10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z", // 三条坐标轴
  "/trade":
    "M5.5 4H18.5A2 2 0 0 1 20.5 6V18A2 2 0 0 1 18.5 20H5.5A2 2 0 0 1 3.5 18V6A2 2 0 0 1 5.5 4ZM7 10.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM6 16.5c.6-1.6 1.9-2.5 3.5-2.5s2.9.9 3.5 2.5M15 9.5L18 9.5M15 13L18 13", // 名片
  "/fx-rates": "M3 9a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM18.4 10.6a6 6 0 1 1-7.8 7.8", // 两枚叠放的硬币
  "/migration":
    "M4 6c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3", // 数据库
};

/** Both sizes draw about the same visible line width. */
const strokeWidth = { 16: 2, 20: 1.75 } as const;

/** A decorative menu icon in the current text colour; nothing for a key without an icon. */
export function NavIcon({ name, size }: { name: string; size: keyof typeof strokeWidth }) {
  const d = navIcons[name];
  return d ? (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth[size]}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  ) : null;
}

/** UI-23b site icon: ledger lines with the AI star (✦) top right; public/favicon.svg draws the same paths. */
export const siteMark = {
  lines: "M6.5 8.5h5M6.5 12.5h11M6.5 16.5h8",
  star: "M16.5 4.5Q16.5 8 20 8Q16.5 8 16.5 11.5Q16.5 8 13 8Q16.5 8 16.5 4.5Z",
} as const;

/** The decorative app-bar site icon; .brand-mark in shell.css gives its size and app-bar colours. */
export function SiteMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="22" height="22" rx="5" />
      <path d={siteMark.lines} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d={siteMark.star} />
    </svg>
  );
}
