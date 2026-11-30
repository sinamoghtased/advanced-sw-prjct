// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { POST } from "./route";

afterEach(() => vi.unstubAllGlobals());

function submit(text: string) {
  return POST(new NextRequest("http://localhost/api/pages?index=private&bid=100", {
    method: "POST", body: text,
  }));
}

it("forwards manual additions to the shared collection and reports partial acceptance", async () => {
  const text = "https://example.org/a Search trees\nMissing URL";
  const counts = { added: 1, rejected: 1, pages: 4, entries: 18 };
  const fetch = vi.fn().mockResolvedValue(Response.json(counts));
  vi.stubGlobal("fetch", fetch);
  const response = await submit(text);
  const [url, options] = fetch.mock.calls[0];
  expect(url.pathname).toBe("/pages");
  expect(url.search).toBe("");
  expect(options).toMatchObject({ method: "POST", body: text });
  expect(await response.json()).toEqual(counts);
});

it("applies the Indexer input limit before growing the shared index", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect((await submit("x".repeat(10001))).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});
