/** Web results from Brave Search. Requires BRAVE_API_KEY. */
import { CACHE_SECONDS, TIMEOUT_MS, type WebPage, type WebSource } from "./page";

const RESULTS = 20;

export const brave: WebSource = {
  async search(query: string): Promise<WebPage[]> {
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=${RESULTS}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json", "X-Subscription-Token": process.env.BRAVE_API_KEY ?? "" },
      next: { revalidate: CACHE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Brave answered ${response.status}`);
    const data = (await response.json()) as {
      web?: { results?: { url: string; title: string; description?: string }[] };
    };
    return (data.web?.results ?? []).map((r) => ({
      url: r.url,
      title: r.title,
      description: r.description ?? "",
    }));
  },
};
