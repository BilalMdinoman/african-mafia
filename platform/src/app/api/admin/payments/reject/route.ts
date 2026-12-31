import { requireFounder } from "@/lib/auth/roles";
import { rejectPaymentSubmission } from "@/lib/membership/approve-payment";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  submissionId: z.string().uuid(),
  reason: z.string().min(3).max(500),
});

export async function POST(request: Request) {
  let profile;
  try {
    profile = await requireFounder();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const result = await rejectPaymentSubmission(
    parsed.data.submissionId,
    profile.id,
    parsed.data.reason,
  );
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}