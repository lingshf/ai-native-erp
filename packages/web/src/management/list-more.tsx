import { MessageBar } from "../ui/components/message-bar.tsx";
import type { ListMore as ListMoreState } from "./use-pages.ts";
import "./management.css";

/** The words a list's failure bar shows: what failed, and the retry button. */
export type ListMoreText = { readonly failed: string; readonly retry: string };

/** Load the list's next page, or say a page failed and retry exactly that page. */
export function ListMore({
  list,
  label,
  text,
}: {
  list: ListMoreState;
  label: string;
  text: ListMoreText;
}) {
  if (list.failed)
    return (
      <MessageBar tone="danger" role="alert">
        {text.failed}{" "}
        <button type="button" className="btn btn-secondary btn-sm" onClick={list.failed}>
          {text.retry}
        </button>
      </MessageBar>
    );
  if (!list.more) return null;
  return (
    <button type="button" className="btn btn-secondary ma-more" onClick={list.more}>
      {label}
    </button>
  );
}
