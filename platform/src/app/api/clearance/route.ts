import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { NextResponse } from "next/server";
import { z } from "zod";

const inquirySchema = z.object({
  handle: z.string().trim().min(1).max(200),
  focus: z.string().trim().min(1).max(200),
  note: z.string().trim().max(4000).optional(),
});

function corsHeaders(origin: string | null) {
  const allowed = (process.env.CLEARANCE_CORS_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }

  return headers;
}

export async function OPTIONS(request: Request) {
  const origin = request.headers.get("origin");
  return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);

  if (!hasSupabaseEnv() || !hasServiceRoleEnv()) {
    return NextResponse.json(
      { error: "Intake not configured." },
      { status: 503, headers },
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400, headers });
  }

  const parsed = inquirySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid inquiry." }, { status: 400, headers });
  }

  const { handle, focus, note } = parsed.data;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("clearance_inquiries")
      .insert({
        handle,
        focus,
        note: note || null,
      })
      .select("id, submitted_at")
      .single();

    if (error) throw error;

    return NextResponse.json(
      { ok: true, id: data.id, submittedAt: data.submitted_at },
      { status: 201, headers },
    );
  } catch (err) {
    console.error("clearance insert failed", err);
    return NextResponse.json(
      { error: "Could not record inquiry." },
      { status: 500, headers },
    );
  }
}