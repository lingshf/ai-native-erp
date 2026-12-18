// FAMA-71 (D1285): two probes the teaching-sample E2Es share when ✦ is blocked — its accessible
// description as Chrome computes it, and the /ai/interpret requests a piece of work sends.
import type { Page, Request } from "playwright";

const INTERPRET = "/api/v1/ai/interpret";

/** The accessible description of the element `selector` finds, as Chrome computes it. */
export async function accessibleDescription(page: Page, selector: string) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", {
      nodeId,
      fetchRelatives: false,
    });
    return nodes[0]?.description?.value;
  } finally {
    await cdp.detach();
  }
}

/** The /ai/interpret requests sent while `work` runs. */
export async function interpretRequests(page: Page, work: () => Promise<void>) {
  const sent: string[] = [];
  const watch = (request: Request) => {
    if (new URL(request.url()).pathname.endsWith(INTERPRET)) sent.push(request.url());
  };
  page.on("request", watch);
  try {
    await work();
  } finally {
    page.off("request", watch);
  }
  return sent;
}
