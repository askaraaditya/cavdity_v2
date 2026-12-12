import { NextResponse } from "next/server";
import { getContentVersion } from "@/lib/queries/version";

export const dynamic = "force-dynamic";

/** Opaque fingerprint of the public content. Read by LiveSync to know when to refresh. */
export async function GET() {
  const v = await getContentVersion();
  return NextResponse.json({ v }, { headers: { "Cache-Control": "no-store" } });
}
