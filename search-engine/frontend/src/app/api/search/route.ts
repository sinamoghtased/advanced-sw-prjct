import type { NextRequest } from "next/server";
import { searchPages } from "@/services/web-search";

/** Searches the shared web index or the requested Indexer session. */
export async function GET(request: NextRequest) {
  const params: Record<string, string> = {};
  for (const key of ["index", "q", "mode", "case", "symbols", "order", "offset", "limit"]) {
    const value = request.nextUrl.searchParams.get(key);
    if (value !== null) params[key] = value;
  }
  const reply = await searchPages(params);
  return Response.json(reply.ok ? reply.data : { error: reply.error }, {
    status: reply.ok ? 200 : reply.status,
    headers: { "cache-control": "no-cache, no-transform" },
  });
}
