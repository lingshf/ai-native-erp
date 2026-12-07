import { type ReactNode, Suspense } from "react";
import type { Language } from "../ui/index.ts";
import { shellText } from "./shell-text.ts";

/** A lazily loaded page with the shared loading note as its fallback. */
export function LazyRoute({ language, children }: { language: Language; children: ReactNode }) {
  return (
    <Suspense fallback={<p role="status">{shellText(language)("master.loading")}</p>}>
      {children}
    </Suspense>
  );
}
