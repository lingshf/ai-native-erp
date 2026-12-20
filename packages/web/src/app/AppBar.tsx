import { Suspense } from "react";
import type { Preferences } from "../ui/index.ts";
import { AskAiButton } from "../ai-command/ask-ai-button.tsx";
import { FavoriteButton } from "./favorite-button.tsx";
import { SiteMark } from "./icons.tsx";
import { CompanySwitch } from "./lazy-pages.ts";
import type { NavState } from "./nav-state.ts";
import { shellText } from "./shell-text.ts";

type AppBarProps = {
  preferences: Preferences;
  onPreferences: (next: Preferences) => void;
  /** Company pages show the switcher; overview, migration and snapshot reports do not. */
  companySwitch: boolean;
  onSwitch: () => void;
  pathname: string;
  nav: NavState;
  onNav: (next: NavState) => void;
};

export function AppBar({
  preferences,
  onPreferences,
  companySwitch,
  onSwitch,
  ...favorite
}: AppBarProps) {
  const language = preferences.language;
  const t = shellText(language);
  return (
    <>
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
          <SiteMark size={28} />
        </span>
        <h1>{t("shell.title")}</h1>
        <FavoriteButton language={language} {...favorite} />
        <AskAiButton language={language} />
        {companySwitch && (
          <Suspense fallback={null}>
            <CompanySwitch language={language} onSwitch={onSwitch} />
          </Suspense>
        )}
        <fieldset className="appbar-prefs">
          <legend>{t("shell.preferences")}</legend>
          <div className="appbar-pref">
            <label htmlFor="workspace-language">{t("shell.language")}</label>
            <select
              id="workspace-language"
              value={preferences.language}
              onChange={(event) => {
                const next = event.target.value;
                if (next === "zh" || next === "en")
                  onPreferences({ ...preferences, language: next });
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
                  onPreferences({ ...preferences, theme: next });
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
                onPreferences({ ...preferences, teaching: event.target.checked })
              }
            />
            <span>{t("shell.showTeachingExplanations")}</span>
          </label>
        </fieldset>
      </header>
    </>
  );
}
