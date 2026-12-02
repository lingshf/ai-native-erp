import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { companiesPageSchema } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { masterRequest } from "../master-data-client.ts";

// FAMA-02c: App.tsx loads the app-bar switch through this module, so both share one chunk.
export { AppCompanySwitch } from "./app-company-switch.tsx";

/**
 * Every company, a page of 100 at a time; shares its cache with the other pages' company lists.
 * Lives beside the banner (which is on every page) so the companies page reuses the banner's chunk
 * instead of splitting a third one into the first-screen preload map.
 */
export function useCompanyPages() {
  return useInfiniteQuery({
    queryKey: ["companies"],
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/companies?limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        companiesPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

const words = {
  zh: { title: "沙盒公司", text: "演示 / 练习数据，不是真实账务" },
  en: { title: "Sandbox company", text: "Demo / practice data, not real accounting" },
} as const;

/**
 * FAMA-02b (D842 §5): the resident notice at the top of every page while the open company (the
 * `company` query parameter) is a sandbox. FAMA-02c moves the source to the global switcher.
 */
export function SandboxBanner({ language }: { language: Language }) {
  const [params] = useSearchParams();
  const code = params.get("company");
  const companies = useCompanyPages();
  const company = companies.data?.pages
    .flatMap((page) => page.items)
    .find((item) => item.code === code);
  if (!company?.sandbox) return null;
  return (
    <MessageBar tone="warning" role="status" labelledBy="sandbox-banner-title">
      <strong id="sandbox-banner-title">
        {words[language].title} {company.code}
      </strong>
      {" · "}
      {words[language].text}
    </MessageBar>
  );
}
