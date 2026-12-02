import { type ComponentProps, useEffect, useState } from "react";
import { label } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";

type PanelModule = typeof import("../AiPanel.tsx");
type PanelProps = ComponentProps<PanelModule["AiPanel"]>;

const failedText = { zh: "AI 面板加载失败", en: "The AI panel failed to load" };
let loaded: PanelModule | undefined;

/**
 * The failed panel chunk named in an import error, under a fresh query, or undefined unless it is a
 * same-origin `.js` file in this build's assets directory.
 */
export function panelRetryUrl(message: string, origin: string, base: string, now: number) {
  const named = message.match(/https?:\/\/\S+?\.js\b/u)?.[0];
  if (!named) return undefined;
  const url = new URL(named);
  const valid =
    url.origin === origin &&
    url.pathname.startsWith(`${base}assets/`) &&
    url.pathname.endsWith(".js");
  return valid ? `${url.origin}${url.pathname}?retry=${now}` : undefined;
}

/**
 * Browsers keep a failed module fetch in their module map, so importing the same URL again may not
 * request it again. A retry asks for the failed chunk (named in the error) under a fresh query; its
 * own imports keep their URLs and resolve to the modules already loaded.
 */
async function loadPanel(failure?: Error) {
  const url =
    failure &&
    panelRetryUrl(failure.message, location.origin, import.meta.env.BASE_URL, Date.now());
  loaded = await (url
    ? (import(/* @vite-ignore */ url) as Promise<PanelModule>)
    : import("../AiPanel.tsx"));
}

/**
 * AI-LAZY (D855): the journal page's AI panel loads on its own. Until it arrives the panel's frame
 * holds its place; if it fails, [Retry] loads it again without leaving the page.
 */
export function AiPanelSlot(props: PanelProps) {
  const { language } = props;
  const [failure, setFailure] = useState<Error | null>();
  const load = (previous?: Error) => {
    setFailure(undefined);
    loadPanel(previous).then(
      () => setFailure(null),
      (error: Error) => setFailure(error),
    );
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: loads once per mount
  useEffect(() => {
    if (!loaded) load();
  }, []);
  if (loaded) return <loaded.AiPanel {...props} />;
  return (
    <section className="card ai-panel" aria-label={label(language, "ai.title")}>
      <header>
        <h3>{label(language, "ai.title")}</h3>
      </header>
      <div className="body">
        {failure ? (
          <MessageBar tone="danger" role="alert">
            {failedText[language]} ·{" "}
            <button type="button" className="btn btn-secondary" onClick={() => load(failure)}>
              {label(language, "master.retry")}
            </button>
          </MessageBar>
        ) : (
          <p role="status">{label(language, "master.loading")}</p>
        )}
      </div>
    </section>
  );
}
