import { lazy, type ReactNode, Suspense, useEffect, useReducer, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, NavLink, Route, Routes, useLocation } from "react-router-dom";
// The resident Back/Forward gate, before HashRouter registers its popstate listener (D280).
import "./leave-guard-gate.ts";
import {
  label,
  loadPreferences,
  persistPreferences,
  type LabelKey,
  type Preferences,
  type PreferenceIssue,
} from "./ui/index.ts";
import type { Badge, PageHeader, TeachingTip } from "./ui/components/index.tsx";
import { MessageBar } from "./ui/components/message-bar.tsx";
import { useHealth } from "./health.ts";
import { AskAiButton } from "./ai-command/ask-ai-button.tsx";
import "./pages/overview.css";

const storage = () => window.localStorage;
const InsightsCard = lazy(() => import("./home-insights/insights-card.tsx"));
const Migration = lazy(() =>
  import("./Migration.tsx").then((module) => ({ default: module.Migration })),
);
const TradeReports = lazy(() =>
  import("./TradeReports.tsx").then((module) => ({ default: module.TradeReports })),
);
const TradeAdjustments = lazy(() =>
  import("./TradeAdjustments.tsx").then((module) => ({ default: module.TradeAdjustments })),
);
const TradeSettlements = lazy(() =>
  import("./TradeSettlements.tsx").then((module) => ({ default: module.TradeSettlements })),
);
const TradeInvoices = lazy(() =>
  import("./TradeInvoices.tsx").then((module) => ({ default: module.TradeInvoices })),
);
const TradeQuotes = lazy(() =>
  import("./TradeQuotes.tsx").then((module) => ({ default: module.TradeQuotes })),
);
const Inventory = lazy(() =>
  import("./Inventory.tsx").then((module) => ({ default: module.Inventory })),
);
const FxRates = lazy(() => import("./FxRates.tsx").then((module) => ({ default: module.FxRates })));
const FxRevaluations = lazy(() =>
  import("./FxRevaluations.tsx").then((module) => ({ default: module.FxRevaluations })),
);
const TaxSettlement = lazy(() =>
  import("./TaxSettlement.tsx").then((module) => ({ default: module.TaxSettlement })),
);
const TradeOrders = lazy(() =>
  import("./TradeOrders.tsx").then((module) => ({ default: module.TradeOrders })),
);
const TradeMaster = lazy(() =>
  import("./TradeMaster.tsx").then((module) => ({ default: module.TradeMaster })),
);
const Accounts = lazy(() =>
  import("./Accounts.tsx").then((module) => ({ default: module.Accounts })),
);
const Dimensions = lazy(() =>
  import("./Dimensions.tsx").then((module) => ({ default: module.Dimensions })),
);
const Journals = lazy(() =>
  import("./Journals.tsx").then((module) => ({ default: module.Journals })),
);
const BusinessEvents = lazy(() =>
  import("./BusinessEvents.tsx").then((module) => ({ default: module.BusinessEvents })),
);
const PeriodClose = lazy(() =>
  import("./PeriodClose.tsx").then((module) => ({ default: module.PeriodClose })),
);
const Reports = lazy(() => import("./Reports.tsx").then((module) => ({ default: module.Reports })));
const ReportIndex = lazy(() =>
  import("./Reports.tsx").then((module) => ({ default: module.ReportIndex })),
);
const LedgerReports = lazy(() =>
  import("./LedgerReports.tsx").then((module) => ({ default: module.LedgerReports })),
);
const Companies = lazy(() =>
  import("./companies/Companies.tsx").then((module) => ({ default: module.Companies })),
);
const Cvp = lazy(() => import("./management/Cvp.tsx").then((module) => ({ default: module.Cvp })));
const Budget = lazy(() =>
  import("./management/Budget.tsx").then((module) => ({ default: module.Budget })),
);
const Segments = lazy(() =>
  import("./management/Segments.tsx").then((module) => ({ default: module.Segments })),
);
const Variance = lazy(() =>
  import("./management/Variance.tsx").then((module) => ({ default: module.Variance })),
);
const FlexibleBudget = lazy(() =>
  import("./management/FlexibleBudget.tsx").then((module) => ({ default: module.FlexibleBudget })),
);
const CapitalBudgeting = lazy(() =>
  import("./management/CapitalBudgeting.tsx").then((module) => ({
    default: module.CapitalBudgeting,
  })),
);
const ActivityCosting = lazy(() =>
  import("./management/ActivityCosting.tsx").then((module) => ({
    default: module.ActivityCosting,
  })),
);
const ProcessCosting = lazy(() =>
  import("./management/ProcessCosting.tsx").then((module) => ({ default: module.ProcessCosting })),
);
const SpecialOrder = lazy(() => import("./management/SpecialOrder.tsx"));
const MakeOrBuy = lazy(() => import("./management/MakeOrBuy.tsx"));
const BankReconciliation = lazy(() =>
  import("./bank/BankReconciliation.tsx").then((module) => ({
    default: module.BankReconciliation,
  })),
);
// FAMA-18: a default export keeps this registration within the first-screen budget.
const BadDebtAllowance = lazy(() => import("./receivables/BadDebtAllowance.tsx"));
const InventoryCosting = lazy(() => import("./inventory/InventoryCosting.tsx"));
const InventoryWriteDown = lazy(() => import("./inventory/InventoryWriteDown.tsx"));
const KeepOrDrop = lazy(() => import("./management/KeepOrDrop.tsx"));
// The sandbox banner and the app-bar company switch share one chunk and one preload entry.
const appBar = () => import("./companies/sandbox-banner.tsx");
const SandboxBanner = lazy(() => appBar().then((bar) => ({ default: bar.SandboxBanner })));
const CompanySwitch = lazy(() => appBar().then((bar) => ({ default: bar.AppCompanySwitch })));

export function App() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: Infinity,
            gcTime: Infinity,
            retry: false,
            retryOnMount: false,
            refetchOnReconnect: false,
            refetchOnWindowFocus: false,
            refetchOnMount: false,
            refetchInterval: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <HashRouter>
        <Workspace />
      </HashRouter>
    </QueryClientProvider>
  );
}

function Workspace() {
  const { pathname, search } = useLocation();
  const snapshotReports = pathname === "/reports" || pathname.startsWith("/reports/");
  const reportSearch = snapshotReports ? search : "";
  // FAMA-02c (D842): links keep the open company; a company switch remounts the page.
  const company = new URLSearchParams(search).get("company");
  const keep = company === null ? "" : `?company=${encodeURIComponent(company)}`;
  const [epoch, remount] = useReducer((count: number) => count + 1, 0);
  const [initial] = useState(() => loadPreferences(storage));
  const [preferences, setPreferences] = useState(initial.preferences);
  const [issues, setIssues] = useState(initial.issues);
  const language = preferences.language;
  const t = (key: Exclude<LabelKey, "shell.httpError">) => label(language, key);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = label(language, "shell.documentTitle");
  }, [language]);

  // On narrow screens the navigation is a horizontal strip; keep the current page in view.
  const navigation = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: aria-current moves when the route changes.
  useEffect(() => {
    const nav = navigation.current;
    const current = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = current.offsetLeft - nav.offsetLeft - 8;
  }, [pathname]);

  function changePreferences(next: Preferences) {
    const issue = persistPreferences(storage, next);
    if (issue) {
      setIssues((previous) => (previous.includes(issue) ? previous : [...previous, issue]));
    } else {
      setPreferences(next);
      setIssues((previous) => previous.filter((current) => current !== "storageWrite"));
    }
  }

  const issueLabels = {
    storageRead: "shell.storageRead",
    storageCorrupt: "shell.storageCorrupt",
    storageWrite: "shell.storageWrite",
  } as const satisfies Record<PreferenceIssue, LabelKey>;

  return (
    <div className="workspace" data-theme={preferences.theme}>
      {/* biome-ignore lint/a11y/useValidAnchor: Skip links move focus without changing the HashRouter fragment. */}
      <a
        className="skip-link"
        href="#workspace-main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("workspace-main")?.focus();
        }}
      >
        {t("shell.skip")}
      </a>
      <header className="appbar">
        <span className="brand-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <h1>{t("shell.title")}</h1>
        <AskAiButton language={language} />
        {/* Overview, migration and its snapshot reports are not company pages: no switcher, no read. */}
        {!(pathname === "/" || pathname === "/migration" || snapshotReports) && (
          <Suspense fallback={null}>
            <CompanySwitch language={language} onSwitch={remount} />
          </Suspense>
        )}
        <fieldset className="appbar-prefs">
          <legend>{t("shell.preferences")}</legend>
          <div className="appbar-pref">
            <label htmlFor="workspace-language">{t("shell.language")}</label>
            <select
              id="workspace-language"
              value={language}
              onChange={(event) => {
                const next = event.target.value;
                if (next === "zh" || next === "en")
                  changePreferences({ ...preferences, language: next });
              }}
            >
              <option value="zh">{t("shell.languageZh")}</option>
              <option value="en">{t("shell.languageEn")}</option>
            </select>
          </div>
          <div className="appbar-pref">
            <label htmlFor="workspace-theme">{t("shell.theme")}</label>
            <select
              id="workspace-theme"
              value={preferences.theme}
              onChange={(event) => {
                const next = event.target.value;
                if (next === "red" || next === "green")
                  changePreferences({ ...preferences, theme: next });
              }}
            >
              <option value="red">{t("shell.themeRed")}</option>
              <option value="green">{t("shell.themeGreen")}</option>
            </select>
          </div>
          <label className="checkbox-label" htmlFor="workspace-teaching">
            <input
              id="workspace-teaching"
              type="checkbox"
              checked={preferences.teaching}
              onChange={(event) =>
                changePreferences({ ...preferences, teaching: event.target.checked })
              }
            />
            <span>{t("shell.showTeachingExplanations")}</span>
          </label>
        </fieldset>
      </header>
      <div className="shell">
        <aside className="sidebar">
          <nav className="nav" ref={navigation} aria-label={t("shell.navigation")}>
            <div className="nav-group">
              <NavLink to={`/${keep}`} end>
                {t("shell.overview")}
              </NavLink>
              <NavLink to={`/migration${keep}`}>{t("migration.title")}</NavLink>
            </div>
            {/* biome-ignore-start lint/a11y/useSemanticElements: UI-14 link groups; fieldset is for form controls and would need new CSS. */}
            <div className="nav-group" role="group" aria-labelledby="nav-group-master">
              <span id="nav-group-master">{t("master.group")}</span>
              <NavLink to={`/companies${keep}`}>{t("shell.companies")}</NavLink>
              <NavLink to={`/accounts${keep}`}>{t("master.title")}</NavLink>
              <NavLink to={`/dimensions${keep}`}>{t("dim.title")}</NavLink>
              <NavLink to={`/trade${keep}`}>{t("trade.title")}</NavLink>
              <NavLink to={`/fx-rates${keep}`}>{t("shell.fxRates")}</NavLink>
            </div>
            <div className="nav-group" role="group" aria-labelledby="nav-group-posting">
              <span id="nav-group-posting">{t("shell.nav.posting")}</span>
              <NavLink to={`/journals${keep}`}>{t("journal.title")}</NavLink>
              <NavLink to={`/events${keep}`}>{t("business.title")}</NavLink>
            </div>
            <div className="nav-group" role="group" aria-labelledby="nav-group-trade">
              <span id="nav-group-trade">{t("shell.nav.trade")}</span>
              <NavLink to={`/trade-quotes${keep}`}>{t("shell.tradeQuotes")}</NavLink>
              <NavLink to={`/trade-orders${keep}`}>{t("shell.tradeOrders")}</NavLink>
              <NavLink to={`/trade-invoices${keep}`}>{t("tinv.title")}</NavLink>
              <NavLink to={`/trade-settlements${keep}`}>{t("tset.title")}</NavLink>
              <NavLink to={`/trade-adjustments${keep}`}>{t("tadj.title")}</NavLink>
              <NavLink to={`/inventory${keep}`}>{t("shell.inventory")}</NavLink>
              <NavLink to={`/inventory-costing${keep}`}>{t("shell.inventoryCosting")}</NavLink>
              <NavLink to={`/inventory-write-down${keep}`}>{t("shell.inventoryWriteDown")}</NavLink>
              <NavLink to={`/trade-reports${keep}`}>{t("trpt.title")}</NavLink>
            </div>
            <div className="nav-group" role="group" aria-labelledby="nav-group-ledger">
              <span id="nav-group-ledger">{t("shell.nav.ledger")}</span>
              <NavLink to={`/ledger-reports${keep}`}>{t("ledger.title")}</NavLink>
              <NavLink to={`/ledger${keep}`}>{t("ledger.detail")}</NavLink>
              <NavLink to={`/tax-settlements${keep}`}>{t("shell.taxSettlements")}</NavLink>
              <NavLink to={`/fx-revaluations${keep}`}>{t("shell.fxRevaluations")}</NavLink>
              <NavLink to={`/period-close${keep}`}>{t("close.title")}</NavLink>
              <NavLink to={`/bank-reconciliation${keep}`}>{t("shell.bankReconciliation")}</NavLink>
              <NavLink to={`/bad-debt-allowance${keep}`}>{t("shell.badDebt")}</NavLink>
            </div>
            <div className="nav-group" role="group" aria-labelledby="nav-group-reports">
              <span id="nav-group-reports">{t("reports.group")}</span>
              <NavLink to={{ pathname: "/reports/trial", search: reportSearch || keep }}>
                {t("reports.trial")}
              </NavLink>
            </div>
            <div className="nav-group" role="group" aria-labelledby="nav-group-management">
              <span id="nav-group-management">{t("shell.nav.management")}</span>
              <NavLink to={`/management/cvp${keep}`}>{t("shell.cvp")}</NavLink>
              <NavLink to={`/management/budget${keep}`}>{t("shell.budget")}</NavLink>
              <NavLink to={`/management/segments${keep}`}>{t("shell.segments")}</NavLink>
              <NavLink to={`/management/variance${keep}`}>{t("shell.variance")}</NavLink>
              <NavLink to={`/management/flexible-budget${keep}`}>
                {t("shell.flexibleBudget")}
              </NavLink>
              <NavLink to={`/management/capital-budgeting${keep}`}>
                {t("shell.capitalBudgeting")}
              </NavLink>
              <NavLink to={`/management/activity-costing${keep}`}>
                {t("shell.activityCosting")}
              </NavLink>
              <NavLink to={`/management/process-costing${keep}`}>
                {t("shell.processCosting")}
              </NavLink>
              <NavLink to={`/management/special-order${keep}`}>{t("shell.specialOrder")}</NavLink>
              <NavLink to={`/management/make-or-buy${keep}`}>{t("shell.makeOrBuy")}</NavLink>
              <NavLink to={`/management/keep-or-drop${keep}`}>{t("shell.keepOrDrop")}</NavLink>
            </div>
            {/* biome-ignore-end lint/a11y/useSemanticElements: UI-14 link groups. */}
          </nav>
        </aside>
        <div className="shell-body">
          {issues.length > 0 && (
            <MessageBar tone="warning" role="alert" labelledBy="preference-warning">
              <h2 id="preference-warning">{t("shell.preferenceErrors")}</h2>
              <ul>
                {issues.map((issue) => (
                  <li key={issue}>{t(issueLabels[issue])}</li>
                ))}
              </ul>
            </MessageBar>
          )}
          {/* FAMA-02b (D842): loaded only once a page names its company in the URL. */}
          {company !== null && (
            <Suspense fallback={null}>
              <SandboxBanner language={language} />
            </Suspense>
          )}
          <main id="workspace-main" tabIndex={-1}>
            <Routes key={epoch}>
              <Route
                path="/companies"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Companies preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/cvp"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Cvp preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/budget"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Budget preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/segments"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Segments preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/variance"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Variance preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/flexible-budget"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <FlexibleBudget preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/capital-budgeting"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <CapitalBudgeting preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/activity-costing"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <ActivityCosting preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/process-costing"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <ProcessCosting preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/special-order"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <SpecialOrder preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/make-or-buy"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <MakeOrBuy preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/management/keep-or-drop"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <KeepOrDrop preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/bank-reconciliation"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <BankReconciliation preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/bad-debt-allowance"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <BadDebtAllowance preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/inventory-costing"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <InventoryCosting preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/inventory-write-down"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <InventoryWriteDown preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/migration"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Migration preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/trade-adjustments"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <TradeAdjustments preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/trade"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <TradeMaster preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/trade-reports"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <TradeReports preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/inventory"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Inventory preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/fx-rates"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <FxRates preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/fx-revaluations"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <FxRevaluations preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/trade-quotes"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <TradeQuotes preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/trade-orders"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <TradeOrders preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/trade-invoices"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <TradeInvoices preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/trade-settlements"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <TradeSettlements preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/tax-settlements"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <TaxSettlement preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/period-close"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <PeriodClose preferences={preferences} />
                  </Suspense>
                }
              />
              {["/ledger-reports", "/ledger"].map((path) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                      <LedgerReports preferences={preferences} />
                    </Suspense>
                  }
                />
              ))}
              <Route
                path="/events"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <BusinessEvents preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/dimensions"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Dimensions preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/journals"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Journals preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="/accounts"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Accounts preferences={preferences} />
                  </Suspense>
                }
              />
              <Route path="/" element={<Overview preferences={preferences} />} />
              <Route
                path="/reports"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <ReportIndex />
                  </Suspense>
                }
              />
              <Route
                path="/reports/*"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <Reports preferences={preferences} />
                  </Suspense>
                }
              />
              <Route
                path="*"
                element={
                  <p role="alert">
                    <span aria-hidden="true">⚠ </span>
                    {t("reports.routeMissing")}
                  </p>
                }
              />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
}

type SharedUi = {
  Badge: typeof Badge;
  MessageBar: typeof MessageBar;
  PageHeader: typeof PageHeader;
  TeachingTip: typeof TeachingTip;
};
// The shared components stay in their own chunk (D39): a static import here would fold them and
// components.css into the entry. Until that chunk arrives Overview keeps its final DOM in place
// but transparent, inert and aria-hidden (the status region inside is never replaced); only the
// loading note is visible and exposed. Nothing becomes operable before the final layout. If the
// chunk fails, the same content is shown with these plain stand-ins and a visible reload notice.
const Plain = ({ children }: { children?: ReactNode }) => <>{children}</>;
const plainUi: SharedUi = {
  Badge: Plain,
  MessageBar: Plain,
  PageHeader: ({ title }) => <h2>{title}</h2>,
  TeachingTip: ({ teaching, children }) => (teaching ? <p>{children}</p> : null),
};

type SharedUiState = "pending" | "ready" | "failed";
let loadedUi: SharedUi | undefined;

function Overview({ preferences }: { preferences: Preferences }) {
  const [attempt, setAttempt] = useState(0);
  const loaded = useHealth(attempt);
  const [uiState, setUiState] = useState<SharedUiState>(loadedUi ? "ready" : "pending");
  useEffect(() => {
    if (loadedUi) return;
    // Awaited as a whole: Vite wraps this import() with a CSS preload whose failure would
    // otherwise escape a .then() chained onto the bare import().
    (async () => {
      try {
        loadedUi = await import("./ui/components/index.tsx");
        setUiState("ready");
      } catch {
        setUiState("failed");
      }
    })();
  }, []);
  const { Badge, MessageBar, PageHeader, TeachingTip } = loadedUi ?? plainUi;
  const pending = uiState === "pending";
  const health: typeof loaded = pending ? { kind: "loading" } : loaded;
  const language = preferences.language;
  const t = (key: Exclude<LabelKey, "shell.httpError">) => label(language, key);
  const configured = health.kind === "ready" && health.health.data === "configured";
  const unhealthy = health.kind !== "loading" && health.kind !== "ready";
  return (
    <div className={`page overview-page overview-${uiState}`}>
      {pending && <p role="status">{t("shell.uiLoading")}</p>}
      {uiState === "failed" && (
        <div className="overview-ui-error" role="alert">
          <p>{t("shell.uiFailed")}</p>
          <button type="button" onClick={() => location.reload()}>
            {t("shell.uiReload")}
          </button>
        </div>
      )}
      {/* Always present so the status region below is never replaced; only a placeholder while pending. */}
      <div className="overview-content" inert={pending} aria-hidden={pending || undefined}>
        <PageHeader title={t("shell.overview")} description={t("shell.intro")} />
        <TeachingTip teaching={preferences.teaching} title={t("shell.teachingTitle")}>
          {t("shell.teachingNote")}
        </TeachingTip>
        {/* AI-05 (D839): a configured ledger has companies to read; until then the home reads only health. */}
        {configured && (
          <Suspense fallback={null}>
            <InsightsCard preferences={preferences} />
          </Suspense>
        )}
        <section className="card" aria-labelledby="health-heading">
          <header>
            <h3 id="health-heading">{t("shell.healthHeading")}</h3>
          </header>
          <div className="body">
            <div className="overview-status" role="status" aria-live="polite" aria-atomic="true">
              {health.kind === "loading" && <p>{t("shell.healthLoading")}</p>}
              {health.kind === "ready" && (
                <>
                  <p>
                    <Badge tone="success">{t("shell.connected")}</Badge>
                  </p>
                  <dl className="overview-facts">
                    <div>
                      <dt>{t("shell.service")}</dt>
                      <dd>{health.health.service}</dd>
                    </div>
                    <div>
                      <dt>{t("shell.contract")}</dt>
                      <dd>
                        <span>{health.health.contractVersion}</span>
                        <Badge tone="success">{t("shell.compatible")}</Badge>
                      </dd>
                    </div>
                    <div>
                      <dt>{t("shell.profile")}</dt>
                      <dd>{t("shell.local")}</dd>
                    </div>
                    <div>
                      <dt>{t("shell.data")}</dt>
                      <dd>
                        <Badge tone={configured ? "success" : "warning"}>
                          {t(configured ? "shell.configured" : "shell.unconfigured")}
                        </Badge>
                      </dd>
                    </div>
                  </dl>
                </>
              )}
              {unhealthy && (
                <MessageBar tone="danger">
                  {health.kind === "httpError"
                    ? label(language, "shell.httpError", { status: health.status })
                    : t(`shell.${health.kind}`)}
                </MessageBar>
              )}
            </div>
            {unhealthy && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setAttempt((previous) => previous + 1)}
              >
                {t("shell.retry")}
              </button>
            )}
          </div>
        </section>
        {!configured && (
          <section aria-label={t("shell.data")}>
            <MessageBar tone="warning">{t("shell.dataWarning")}</MessageBar>
          </section>
        )}
      </div>
    </div>
  );
}
