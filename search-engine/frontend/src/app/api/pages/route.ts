import type { NextRequest } from "next/server";
import { validate } from "@/services/engine/client";
import { forwardToEngine } from "@/services/engine/backend";

/** Adds the Indexer's submitted pages to the shared collection. */
export async function POST(request: NextRequest) {
  const text = await request.text();
  const problem = validate(text);
  if (problem) return Response.json({ error: problem }, { status: 400 });

  return forwardToEngine("/pages", request.nextUrl.searchParams, [], {
    method: "POST",
    headers: { "content-type": "text/plain; charset=utf-8" },
    body: text,
  });
}

/** Deletes an out-of-date page. The admin key travels in the x-admin-key header. */
export async function DELETE(request: NextRequest) {
  return forwardToEngine("/pages", request.nextUrl.searchParams, ["index", "url"], {
    method: "DELETE",
    headers: { "x-admin-key": request.headers.get("x-admin-key") ?? "" },
  });
}
