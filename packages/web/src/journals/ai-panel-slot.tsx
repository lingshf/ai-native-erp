import { type ComponentProps, useEffect, useState } from "react";
import { label } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";

type PanelModule = typeof import("../AiPanel.tsx");
type PanelProps = ComponentProps<PanelModule["AiPanel"]>;

const failedText = { zh: "AI 面板加载失败", en: "The AI panel failed to load" };
const reloadText = {
  zh: "AI 面板加载失败，请保存后刷新页面",
  en: "AI panel failed to load. Save your work, then reload the page.",
};
let loaded: PanelModule | undefined;

/**
 * The failed panel chunk named in an import error, under a fresh query, or undefined unless it is a
 * well-formed, same-origin `.js` file in this build's assets directory.
 */
export function panelRetryUrl(message: string, origin: string, base: string, now: number) {
  const named = message.match(/https?:\/\/\S+?\.js\b/u)?.[0];
  if (!named) return undefined;
  let url: URL;
  try {
    url = new URL(named);
  } catch {
    return undefined;
  }
  const valid =
    url.origin === origin &&
    url.pathname.startsWith(`${base}assets/`) &&
    url.pathname.endsWith(".js");
  return valid ? `${url.origin}${url.pathname}?retry=${now}` : undefined;
}

/**
 * Browsers keep a failed module fetch in their module map, so importing the same URL again may not
 * request it again (Chromium: never). [Retry] is offered only when the error names the failed chunk:
 * it asks for that chunk under a fresh query, whose own imports keep their URLs and resolve to the
 * modules already loaded. Without such a URL (e.g. Safari) the user is told to save and reload.
 */
type Failure = { retryUrl?: string };

function failureOf(error: unknown): Failure {
  const message = error instanceof Error ? error.message : String(error);
  return {
    retryUrl: panelRetryUrl(message, location.origin, import.meta.env.BASE_URL, Date.now()),
  };
}

/**
 * AI-LAZY (D855): the journal page's AI panel loads on its own. Until it arrives the panel's frame
 * holds its place; if it fails, [Retry] loads it again without leaving the page.
 */
export function AiPanelSlot(props: PanelProps) {
  const { language } = props;
  const [failure, setFailure] = useState<Failure | null>();
  const load = (retryUrl?: string) => {
    setFailure(undefined);
    const panel = retryUrl
      ? (import(/* @vite-ignore */ retryUrl) as Promise<PanelModule>)
      : import("../AiPanel.tsx");
    panel.then(
      (module) => {
        loaded = module;
        setFailure(null);
      },
      (error: unknown) => setFailure(failureOf(error)),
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
        {failure?.retryUrl ? (
          <MessageBar tone="danger" role="alert">
            {failedText[language]} ·{" "}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => load(failure.retryUrl)}
            >
              {label(language, "master.retry")}
            </button>
          </MessageBar>
        ) : failure ? (
          <MessageBar tone="danger" role="alert">
            {reloadText[language]}
          </MessageBar>
        ) : (
          <p role="status">{label(language, "master.loading")}</p>
        )}
      </div>
    </section>
  );
}
