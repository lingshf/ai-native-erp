// Adding a page: append one line each to app/lazy-pages.ts, app/routes.ts and app/navigation.ts.
import { useReducer, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, useLocation } from "react-router-dom";
// The resident Back/Forward gate, before HashRouter registers its popstate listener (D280).
import "./leave-guard-gate.ts";
// Evaluated here, in the order the pre-split App imported them: the entry chunk keeps its module
// order, which keeps the first screen's gzip size within budget (D997).
import "./ui/index.ts";
import "./ui/components/message-bar.tsx";
import "./health.ts";
import "./ai-command/ask-ai-button.tsx";
import { useWorkspacePreferences } from "./app/use-workspace-preferences.ts";
import { AppBar } from "./app/AppBar.tsx";
import { useNavState } from "./app/nav-state.ts";
import { Sidebar } from "./app/Sidebar.tsx";
import { WorkspaceBody } from "./app/WorkspaceBody.tsx";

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
  // FAMA-02c (D842): links keep the open company; a company switch remounts the page.
  const company = new URLSearchParams(search).get("company");
  const keep = company === null ? "" : `?company=${encodeURIComponent(company)}`;
  const [epoch, remount] = useReducer((count: number) => count + 1, 0);
  const { preferences, issues, changePreferences } = useWorkspacePreferences();
  // Shared by the sidebar and the appbar's favourite toggle (NAV-01d).
  const [nav, onNav] = useNavState(pathname);
  return (
    <div className="workspace" data-theme={preferences.theme}>
      <AppBar
        preferences={preferences}
        onPreferences={changePreferences}
        companySwitch={!(pathname === "/" || pathname === "/migration" || snapshotReports)}
        onSwitch={remount}
        pathname={pathname}
        nav={nav}
        onNav={onNav}
      />
      <div className="shell">
        <Sidebar
          language={preferences.language}
          pathname={pathname}
          keep={keep}
          reportSearch={snapshotReports ? search : ""}
          nav={nav}
          onNav={onNav}
        />
        <WorkspaceBody
          preferences={preferences}
          issues={issues}
          epoch={epoch}
          sandboxBanner={company !== null}
        />
      </div>
    </div>
  );
}
