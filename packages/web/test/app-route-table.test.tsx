// APP-ROUTES-01 (D988): the route table and sidebar data reproduce the shell they replaced. The
// expected values are the literals in app-route-table-baseline.ts, never read back from src/app/*.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { isValidElement, type ReactElement, type ReactNode, useState } from "react";
import { createRoutesFromChildren, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { navIcons } from "../src/app/icons.tsx";
import { defaultPreferences, type LabelKey, label } from "../src/ui/index.ts";
import { reachedFromMenu, routes, sidebar } from "./app-route-table-baseline.ts";

/** The site mark's four-point AI star (UI-23 task book); ✦ is never a menu icon. */
const siteStar = "M16.5 4.5Q16.5 8 20 8Q16.5 8 16.5 11.5Q16.5 8 13 8Q16.5 8 16.5 4.5Z";

// Each stand-in page shows which export it is, the prop names it received and a per-mount number.
let mounts = 0;
function StandIn({ name, received }: { name: string; received: string[] }): ReactNode {
  const [mount] = useState(() => ++mounts);
  return (
    <output data-page={name} data-mount={mount}>
      {received.sort().join(",")}
    </output>
  );
}
const standIn = (name: string) => (props: Record<string, unknown>) => (
  <StandIn name={name} received={Object.keys(props)} />
);

const companies = ["DEFAULT", "B"].map((code) => ({
  code,
  name: `Company ${code}`,
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching",
  sandbox: false,
  revision: 1,
}));

let App: typeof import("../src/App.tsx").App;
// Files share a module graph (isolate: false): the App imported here is fresh, so its lazy pages
// load the stand-ins, and later files get the real pages and a fresh App again.
const exportsByModule = new Map<string, Set<string>>();
for (const [, , module, name] of routes) {
  exportsByModule.set(module, (exportsByModule.get(module) ?? new Set()).add(name));
}
beforeAll(async () => {
  vi.resetModules();
  for (const [module, names] of exportsByModule) {
    vi.doMock(module, () =>
      Object.fromEntries([...names].map((name) => [name, standIn(`${module}#${name}`)])),
    );
  }
  ({ App } = await import("../src/App.tsx"));
});
afterAll(() => {
  for (const module of exportsByModule.keys()) vi.doUnmock(module);
  vi.resetModules();
});

const allExpanded = {
  v: 1,
  expanded: ["daily", "purchasing", "periodEnd", "reports", "topics", "management", "setup"],
  favorites: [],
  recent: [],
};

function open(path: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (url) =>
      new URL(String(url), "http://localhost").pathname === "/api/v1/companies"
        ? new Response(JSON.stringify({ items: companies, nextCursor: null }))
        : new Response("{}", { status: 404 }),
    ),
  );
  window.history.replaceState(null, "", `/#${path}`);
  // NAV-01b: these tests read the whole menu, so every group starts expanded.
  window.localStorage.setItem("erp.workspace.nav.v1", JSON.stringify(allExpanded));
  render(<App />);
}

const page = () =>
  waitFor(() => {
    const shown = document.querySelector<HTMLOutputElement>("output[data-page]");
    if (!shown) throw new Error("no page yet");
    return shown;
  });
const nav = () => screen.getByRole("navigation", { name: label("zh", "shell.navigation") });
const links = () => within(nav()).getAllByRole<HTMLAnchorElement>("link");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

/** The `<Routes>` element in a rendered element tree, found without mounting it. */
function routesIn(node: ReactNode): ReactElement<{ children: ReactNode }> | undefined {
  if (Array.isArray(node)) return node.map(routesIn).find(Boolean);
  if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
  if (node.type === Routes) return node as ReactElement<{ children: ReactNode }>;
  return routesIn(node.props.children);
}

/** The paths the workspace's `<Routes>` actually declares. */
async function declaredPaths() {
  const { WorkspaceBody } = await import("../src/app/WorkspaceBody.tsx");
  const body = WorkspaceBody({
    preferences: defaultPreferences,
    issues: [],
    epoch: 0,
    sandboxBanner: false,
  });
  return createRoutesFromChildren(routesIn(body)?.props.children).map(({ path }) => path);
}

describe("route table (APP-ROUTES-01)", () => {
  it("declares exactly the baseline paths, the overview and the catch-all", async () => {
    expect((await declaredPaths()).sort()).toEqual(
      [...routes.map(([path]) => path), "/", "*"].sort(),
    );
  });

  it.each(routes)(
    "%s shows its page with the same props",
    async (_, visit, module, name, props) => {
      open(visit);
      const shown = await page();
      expect(shown.dataset.page).toBe(`${module}#${name}`);
      expect(shown.textContent).toBe(props);
    },
  );

  it("shows the route-missing alert for an unknown path", async () => {
    open("/no-such-page");
    expect((await screen.findByRole("alert")).textContent).toBe(
      `⚠ ${label("zh", "reports.routeMissing")}`,
    );
  });

  it("remounts the open page when the company is switched", async () => {
    open("/management/cvp?company=DEFAULT");
    const before = (await page()).dataset.mount;
    const select = await screen.findByLabelText<HTMLSelectElement>("当前公司");
    await waitFor(() => expect(select.value).toBe("DEFAULT"));
    fireEvent.change(select, { target: { value: "B" } });
    await waitFor(() => expect(window.location.hash).toBe("#/management/cvp?company=B"));
    expect(Number((await page()).dataset.mount)).toBeGreaterThan(Number(before));
  });
});

describe("sidebar data (APP-ROUTES-01)", () => {
  const nameOf = (group: Element | null | undefined) => {
    const id = group?.getAttribute("aria-labelledby");
    return id ? document.getElementById(id)?.textContent : null;
  };
  /** The group and subheading names a link sits under, outermost first. */
  const headingsOf = (link: HTMLElement) => {
    const inner = link.closest("[role=group]");
    const outer = inner?.parentElement?.closest("[role=group]");
    return outer ? [nameOf(outer), nameOf(inner)] : [nameOf(inner), null];
  };
  const text = (key: LabelKey | null) => key && label("zh", key);
  const rows = (keep: string) =>
    sidebar.map(([group, section, link, to]) => [
      text(group),
      text(section),
      label("zh", link),
      `#${to}${keep}`,
    ]);

  it("lists every link under its group and subheading, with its label and href", async () => {
    open("/migration");
    await page();
    expect(
      links().map((link) => [...headingsOf(link), link.textContent, link.getAttribute("href")]),
    ).toEqual(rows(""));
  });

  it("keeps the open company on every link", async () => {
    open("/migration?company=B&zzz=1");
    await page();
    expect(links().map((link) => link.getAttribute("href"))).toEqual(
      rows("?company=B").map(([, , , href]) => href),
    );
  });

  it("carries the whole snapshot-report query only on the report link", async () => {
    open("/reports/trial?company=B&asOf=2026-03-31");
    await page();
    const hrefs = links().map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(
      sidebar.map(([, , , to]) =>
        to === "/reports/trial" ? "#/reports/trial?company=B&asOf=2026-03-31" : `#${to}?company=B`,
      ),
    );
  });

  // A link without `end` stays current below its path; "/" would otherwise match every path.
  it.each(sidebar)(
    "marks %s › %s › %s at %s current below it unless end (%s)",
    async (_, __, text, to, end) => {
      open(`${to === "/" ? "" : to}/below`);
      await waitFor(() => expect(links()).toHaveLength(sidebar.length));
      const current = links()
        .filter((link) => link.getAttribute("aria-current") === "page")
        .map((link) => link.textContent);
      expect(current).toEqual(end ? [] : [label("zh", text)]);
    },
  );

  // UI-23a (D1292): one icon per link, group, subheading and list heading, and nothing else.
  it("has exactly one menu icon per sidebar entry", () => {
    const entries = sidebar.flatMap(([group, section, , to]) => [group, section, to]);
    const expected = ["shell.nav.favorites", "shell.nav.recent", ...entries].filter((key) => key);
    expect(new Set(Object.keys(navIcons))).toEqual(new Set(expected));
  });

  it("draws each menu icon as one distinct path, never the site mark's AI star", () => {
    const paths = Object.values(navIcons);
    expect(new Set(paths).size).toBe(paths.length);
    for (const d of paths) {
      expect(d).toMatch(/^M[MLHVCSQTAZmlhvcsqtaz\d\s.,-]+$/);
      expect(d).not.toContain(siteStar);
    }
  });
});

// NAV-01a a2 (D1199): every route the workspace declares is reachable from the sidebar it actually
// renders, directly or from a documented menu page; the expected menu is the baseline literal.
describe("sidebar reaches every route (NAV-01a)", () => {
  const menuHrefs = () =>
    links().map((link) => (link.getAttribute("href") ?? "").replace(/^#/, "").split("?")[0]);
  const parentOf = new Map<string, string>(reachedFromMenu.map(([path, parent]) => [path, parent]));

  it("renders exactly the baseline menu", async () => {
    open("/migration");
    await page();
    expect(menuHrefs()).toEqual(sidebar.map(([, , , to]) => to));
  });

  it("reaches each declared route from a menu link or its documented menu parent", async () => {
    open("/migration");
    await page();
    const menu = new Set(menuHrefs());
    const unreached = (await declaredPaths())
      .filter((path) => path !== "*")
      .map((path) => path?.replace(/\/\*$/, "") ?? "")
      .filter((path) => !menu.has(path) && !menu.has(parentOf.get(path) ?? ""));
    expect(unreached).toEqual([]);
    expect(reachedFromMenu.filter(([, parent]) => !menu.has(parent))).toEqual([]);
  });

  it.each(sidebar.map(([, , , to]) => to))("opens %s without the route-missing alert", (to) => {
    open(to);
    const alerts = screen.queryAllByRole("alert").map((alert) => alert.textContent);
    expect(alerts.filter((alert) => alert?.includes(label("zh", "reports.routeMissing")))).toEqual(
      [],
    );
  });
});
