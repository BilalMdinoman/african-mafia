import { createAdminClient, hasServiceRoleEnv } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/membership/refs";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const RECEIPT_BUCKET = "payment-receipts";
const MAX_BYTES = 5 * 1024 * 1024;

const sharedFields = z.object({
  senderName: z.string().min(2).max(120),
  paymentDate: z.string().min(4),
  transactionReference: z.string().max(120).optional(),
  idempotencyKey: z.string().min(8).max(64),
});

function extForMime(mime: string) {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/heic") return "heic";
  return "jpg";
}

async function resolveInvoice(
  admin: ReturnType<typeof createAdminClient>,
  opts:
    | { mode: "application"; applicationReference: string; accessToken: string }
    | { mode: "member"; invoiceReference: string; memberId: string },
) {
  if (opts.mode === "application") {
    const { data: app } = await admin
      .from("membership_applications")
      .select("id, status")
      .eq("application_reference", opts.applicationReference)
      .eq("access_token_hash", hashToken(opts.accessToken))
      .maybeSingle();

    if (!app) return { error: "Application not found" as const };

    const { data: invoice } = await admin
      .from("invoices")
      .select("id, amount, currency, application_id")
      .eq("application_id", app.id)
      .eq("status", "issued")
      .order("issued_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!invoice) return { error: "No open invoice" as const };
    return { invoice, appId: app.id, applicationId: app.id };
  }

  const { data: invoice } = await admin
    .from("invoices")
    .select("id, amount, currency, member_id, invoice_type")
    .eq("invoice_reference", opts.invoiceReference)
    .eq("member_id", opts.memberId)
    .eq("status", "issued")
    .maybeSingle();

  if (!invoice) return { error: "No open invoice for your account" as const };
  return { invoice, appId: null, applicationId: null };
}

export async function POST(request: Request) {
  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Expected multipart form" }, { status: 400 });
  }

  const receipt = form.get("receipt");
  if (!(receipt instanceof File) || receipt.size < 1) {
    return NextResponse.json({ error: "Receipt photo is required" }, { status: 400 });
  }
  if (receipt.size > MAX_BYTES) {
    return NextResponse.json({ error: "Receipt image too large (max 5MB)" }, { status: 400 });
  }
  const mime = receipt.type || "image/jpeg";
  if (!mime.startsWith("image/")) {
    return NextResponse.json({ error: "Receipt must be an image" }, { status: 400 });
  }

  const invoiceReference = String(form.get("invoiceReference") ?? "").trim();
  const applicationReference = String(form.get("applicationReference") ?? "").trim();
  const accessToken = String(form.get("accessToken") ?? "").trim();

  const shared = sharedFields.safeParse({
    senderName: String(form.get("senderName") ?? ""),
    paymentDate: String(form.get("paymentDate") ?? ""),
    transactionReference: form.get("transactionReference")
      ? String(form.get("transactionReference"))
      : undefined,
    idempotencyKey: String(form.get("idempotencyKey") ?? ""),
  });
  if (!shared.success) {
    return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  }

  const admin = createAdminClient();
  let resolved:
    | {
        invoice: { id: string; amount: unknown; currency: string };
        applicationId: string | null;
      }
    | { error: string };

  if (invoiceReference) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to submit renewal payment" }, { status: 401 });
    }
    resolved = await resolveInvoice(admin, {
      mode: "member",
      invoiceReference,
      memberId: user.id,
    });
  } else if (applicationReference && accessToken) {
    resolved = await resolveInvoice(admin, {
      mode: "application",
      applicationReference,
      accessToken,
    });
  } else {
    return NextResponse.json(
      { error: "Application credentials or renewal invoice reference required" },
      { status: 400 },
    );
  }

  if ("error" in resolved) {
    return NextResponse.json({ error: resolved.error }, { status: 404 });
  }

  const { invoice, applicationId } = resolved;
  const amount = Number(invoice.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Invoice amount invalid" }, { status: 400 });
  }

  const { data: existing } = await admin
    .from("payment_submissions")
    .select("id")
    .eq("idempotency_key", shared.data.idempotencyKey)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true, status: "pending_verification" });
  }

  const bytes = Buffer.from(await receipt.arrayBuffer());
  const ext = extForMime(mime);
  const folder = applicationId ?? invoice.id;
  const objectPath = `${folder}/${shared.data.idempotencyKey}.${ext}`;

  const { error: uploadErr } = await admin.storage.from(RECEIPT_BUCKET).upload(objectPath, bytes, {
    contentType: mime,
    upsert: false,
  });

  if (uploadErr) {
    console.error(uploadErr);
    return NextResponse.json(
      {
        error:
          "Could not store receipt. Ensure Supabase migration 007 (payment-receipts bucket) is applied.",
      },
      { status: 500 },
    );
  }

  const { error: subErr } = await admin.from("payment_submissions").insert({
    invoice_id: invoice.id,
    sender_name: shared.data.senderName,
    transaction_reference: shared.data.transactionReference ?? null,
    amount,
    payment_date: shared.data.paymentDate,
    receipt_storage_path: objectPath,
    status: "pending_verification",
    idempotency_key: shared.data.idempotencyKey,
  });

  if (subErr) {
    console.error(subErr);
    await admin.storage.from(RECEIPT_BUCKET).remove([objectPath]).catch(() => undefined);
    return NextResponse.json({ error: "Could not record submission" }, { status: 500 });
  }

  if (applicationId) {
    await admin
      .from("membership_applications")
      .update({ status: "pending_verification" })
      .eq("id", applicationId);
  }

  return NextResponse.json({ ok: true, status: "pending_verification" });
}