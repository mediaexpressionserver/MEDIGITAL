// src/app/api/clients/route.ts
import { NextResponse } from "next/server";
import { readClientSummaries, readClientsData } from "@/lib/data";

export async function GET(request: Request) {
  try {
    const summary = new URL(request.url).searchParams.get("summary") === "1";
    const clients = summary ? await readClientSummaries() : await readClientsData();
    return NextResponse.json(clients, { status: 200 });
  } catch (err: any) {
    console.error("[GET /api/clients] error:", err);
    return NextResponse.json({ error: err?.message || "failed to fetch clients" }, { status: 500 });
  }
}
