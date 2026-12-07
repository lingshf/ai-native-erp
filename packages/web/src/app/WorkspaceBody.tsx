import { Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import type { LabelKey, Preferences, PreferenceIssue } from "../ui/index.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { LazyRoute } from "./LazyRoute.tsx";
import { SandboxBanner } from "./lazy-pages.ts";
import { Overview } from "./Overview.tsx";
import { type PageRoute, pageRoutes } from "./routes.ts";
import { shellText } from "./shell-text.ts";

const issueLabels = {
  storageRead: "shell.storageRead",
  storageCorrupt: "shell.storageCorrupt",
  storageWrite: "shell.storageWrite",
} as const satisfies Record<PreferenceIssue, LabelKey>;

type WorkspaceBodyProps = {
  preferences: Preferences;
  issues: readonly PreferenceIssue[];
  /** Changes on a company switch and remounts the open page. */
  epoch: number;
  /** FAMA-02b (D842): the banner loads only once a page names its company in the URL. */
  sandboxBanner: boolean;
};

export function WorkspaceBody({ preferences, issues, epoch, sandboxBanner }: WorkspaceBodyProps) {
  const language = preferences.language;
  const t = shellText(language);
  return (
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
      {sandboxBanner && (
        <Suspense fallback={null}>
          <SandboxBanner language={language} />
        </Suspense>
      )}
      <main id="workspace-main" tabIndex={-1}>
        <Routes key={epoch}>
          {pageRoutes.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={<LazyRoute language={language}>{pageElement(route, preferences)}</LazyRoute>}
            />
          ))}
          <Route path="/" element={<Overview preferences={preferences} />} />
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
  );
}

function pageElement(route: PageRoute, preferences: Preferences) {
  return route.props === "none" ? <route.page /> : <route.page preferences={preferences} />;
}
