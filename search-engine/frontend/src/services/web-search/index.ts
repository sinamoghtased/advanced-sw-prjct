import { getFromEngine, postToEngine } from "@/services/engine/backend";
import type { SearchResponse } from "@/services/engine/client";
import { arxiv } from "./arxiv";
import { brave } from "./brave";
import { hackerNews } from "./hackernews";
import { toLine, type WebSource } from "./page";
import { stackExchange } from "./stackexchange";
import { wikipedia } from "./wikipedia";

const sources = new Map<string, WebSource>([
  ["arxiv", arxiv],
  ["brave", brave],
  ["hackernews", hackerNews],
  ["stackexchange", stackExchange],
  ["wikipedia", wikipedia],
]);

function enabledSources(): WebSource[] {
  const names = (process.env.QUICKDEX_WEB_SOURCES ?? "").toLowerCase().split(",");
  const enabled = new Set<WebSource>();
  for (const name of names) {
    const source = sources.get(name.trim());
    if (source && (source !== brave || process.env.BRAVE_API_KEY)) enabled.add(source);
  }
  return [...enabled];
}

export async function searchPages(params: Record<string, string>) {
  const localSearch = getFromEngine<SearchResponse>("/search", params);
  const query = params.q?.trim();
  if (!query || params.index) return localSearch;

  const enabled = enabledSources();
  if (!enabled.length) return localSearch;

  const [local, online] = await Promise.all([
    localSearch,
    Promise.allSettled(enabled.map(async source => (await source.search(query)).map(toLine))),
  ]);
  if (!local.ok) return local;

  const lines = online.flatMap(reply => reply.status === "fulfilled" ? reply.value : [])
    .filter((line): line is string => line !== null);
  if (!lines.length) return local;

  // Grow validates the URLs and skips duplicates under the shared index lock.
  const grow = await postToEngine("/pages?source=online", lines.join("\n"));
  if (!grow.ok) return local;

  // Another concurrent search may have inserted the same URLs after our first read.
  // Use a fresh signal to bypass render-time GET memoization, even when Grow added zero.
  const updated = await getFromEngine<SearchResponse>("/search", params, new AbortController().signal);
  return updated.ok ? updated : local;
}
