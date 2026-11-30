// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";

function search(query: string) {
  return GET({ nextUrl: new URL("http://localhost/api/search?" + query) } as Parameters<typeof GET>[0]);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each<[string | undefined, string]>([
  [undefined, "q=trees"],
  ["off", "q=trees"],
  ["wikipedia", "q=%20"],
  ["wikipedia", "index=private&q=trees"],
])("queries only the local engine with sources=%s and %s", async (sources, query) => {
  vi.stubEnv("QUICKDEX_WEB_SOURCES", sources);
  const fetch = vi.fn().mockResolvedValue(Response.json({ total: 1 }));
  vi.stubGlobal("fetch", fetch);
  expect(await (await search(query)).json()).toEqual({ total: 1 });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(new URL(String(fetch.mock.calls[0][0])).pathname).toBe("/search");
});

it.each([1, 0])("starts local and online searches concurrently and refreshes results when Grow adds %i pages", async added => {
  vi.stubEnv("QUICKDEX_WEB_SOURCES", "wikipedia,hackernews");
  const started: string[] = [];
  const reads: URL[] = [];
  let release!: () => void;
  const barrier = new Promise<void>(resolve => { release = resolve; });
  vi.stubGlobal("fetch", async (input: URL | string, init: RequestInit) => {
    const url = new URL(input);
    started.push(url.pathname);
    await barrier;
    if (url.pathname === "/search") {
      reads.push(url);
      return Response.json({ total: reads.length });
    }
    if (url.hostname === "hn.algolia.com") throw new Error("source offline");
    if (url.hostname === "en.wikipedia.org") {
      return Response.json({ pages: [{ key: "Trees", title: "Trees", description: "Search trees" }] });
    }
    expect(url.pathname).toBe("/pages");
    expect(url.searchParams.get("source")).toBe("online");
    expect(init.method).toBe("POST");
    expect(init.body).toBe("https://en.wikipedia.org/wiki/Trees Trees: Search trees");
    // Zero covers a competing request that inserted this URL after our first read.
    return Response.json({ added });
  });

  const pending = search("q=trees&case=true&order=bid&limit=5&offset=5");
  const beforeRelease = [...started];
  release();
  expect(await (await pending).json()).toEqual({ total: 2 });
  expect(beforeRelease.sort()).toEqual(["/api/v1/search", "/search", "/w/rest.php/v1/search/page"]);
  expect(reads).toHaveLength(2);
  expect(reads[1].href).toBe(reads[0].href);
  expect(Object.fromEntries(reads[1].searchParams)).toEqual({
    q: "trees", case: "true", order: "bid", limit: "5", offset: "5",
  });
});

it("returns the original local matches when all enabled sources time out", async () => {
  vi.stubEnv("QUICKDEX_WEB_SOURCES", "wikipedia");
  const fetch = vi.fn(async (input: URL | string) => {
    if (new URL(input).pathname === "/search") return Response.json({ total: 7 });
    throw new Error("timeout");
  });
  vi.stubGlobal("fetch", fetch);
  expect(await (await search("q=trees")).json()).toEqual({ total: 7 });
  expect(fetch).toHaveBeenCalledTimes(2);
});
