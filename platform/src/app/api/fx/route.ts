import { fetchUsdNgnRate } from "@/lib/bagman/fx";
import { NextResponse } from "next/server";

export async function GET() {
  const quote = await fetchUsdNgnRate();
  return NextResponse.json(quote);
}