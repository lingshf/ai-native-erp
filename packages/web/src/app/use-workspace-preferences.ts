import { useEffect, useState } from "react";
import { label, loadPreferences, persistPreferences, type Preferences } from "../ui/index.ts";

const storage = () => window.localStorage;

/** Saved preferences, storage issues and the document language and title that follow them. */
export function useWorkspacePreferences() {
  const [initial] = useState(() => loadPreferences(storage));
  const [preferences, setPreferences] = useState(initial.preferences);
  const [issues, setIssues] = useState(initial.issues);
  const language = preferences.language;

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = label(language, "shell.documentTitle");
  }, [language]);

  function changePreferences(next: Preferences) {
    const issue = persistPreferences(storage, next);
    if (issue) {
      setIssues((previous) => (previous.includes(issue) ? previous : [...previous, issue]));
    } else {
      setPreferences(next);
      setIssues((previous) => previous.filter((current) => current !== "storageWrite"));
    }
  }

  return { preferences, issues, changePreferences };
}
