import { useSearchParams } from "react-router-dom";
import type { Language } from "../ui/index.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { useCompanyPages } from "./use-companies.ts";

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
