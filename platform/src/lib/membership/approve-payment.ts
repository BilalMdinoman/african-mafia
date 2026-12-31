import { createAdminClient } from "@/lib/supabase/admin";
import { generateAccessToken, hashToken } from "@/lib/membership/refs";
import { writeAudit } from "@/lib/membership/audit";

export type ApproveResult =
  | { ok: true; invitationUrl?: string; alreadyApproved?: boolean }
  | { ok: false; error: string };

export async function approvePaymentSubmission(
  submissionId: string,
  founderId: string,
): Promise<ApproveResult> {
  const admin = createAdminClient();

  const { data: sub, error: subErr } = await admin
    .from("payment_submissions")
    .select("id, invoice_id, amount, status")
    .eq("id", submissionId)
    .maybeSingle();

  if (subErr || !sub) return { ok: false, error: "Submission not found" };
  if (sub.status === "approved") {
    return { ok: true, alreadyApproved: true };
  }
  if (sub.status === "rejected") {
    return { ok: false, error: "Submission already rejected" };
  }

  const { data: existingPayment } = await admin
    .from("payments")
    .select("id")
    .eq("payment_submission_id", submissionId)
    .maybeSingle();

  if (existingPayment) {
    return { ok: true, alreadyApproved: true };
  }

  const { data: invoice, error: invErr } = await admin
    .from("invoices")
    .select("id, application_id, member_id, invoice_type, amount, currency, payment_method, plan_id")
    .eq("id", sub.invoice_id)
    .single();

  if (invErr || !invoice) return { ok: false, error: "Invoice not found" };

  const { data: payment, error: payErr } = await admin
    .from("payments")
    .insert({
      invoice_id: invoice.id,
      payment_submission_id: submissionId,
      amount: sub.amount,
      currency: invoice.currency,
      payment_method: invoice.payment_method,
      verified_by: founderId,
    })
    .select("id")
    .single();

  if (payErr || !payment) return { ok: false, error: payErr?.message ?? "Payment insert failed" };

  await admin
    .from("payment_submissions")
    .update({ status: "approved" })
    .eq("id", submissionId);

  await admin.from("invoices").update({ status: "paid" }).eq("id", invoice.id);

  let invitationUrl: string | undefined;

  if (invoice.application_id && invoice.invoice_type === "initiation") {
    const { data: app } = await admin
      .from("membership_applications")
      .select("id, email, status")
      .eq("id", invoice.application_id)
      .single();

    if (app) {
      const rawToken = generateAccessToken();
      const expires = new Date(Date.now() + 7 * 86400000).toISOString();

      await admin.from("account_invitations").insert({
        application_id: app.id,
        email: app.email,
        token_hash: hashToken(rawToken),
        expires_at: expires,
      });

      await admin
        .from("membership_applications")
        .update({ status: "invitation_sent", reviewed_at: new Date().toISOString() })
        .eq("id", app.id);

      const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";
      invitationUrl = `${base}/activate?token=${encodeURIComponent(rawToken)}`;
    }
  }

  if (invoice.member_id && invoice.invoice_type === "renewal") {
    const { data: plan } = invoice.plan_id
      ? await admin.from("membership_plans").select("duration_days").eq("id", invoice.plan_id).single()
      : { data: null };
    const days = plan?.duration_days ?? 30;
    const { data: currentSub } = await admin
      .from("subscriptions")
      .select("id, expires_at")
      .eq("member_id", invoice.member_id)
      .order("expires_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const baseDate =
      currentSub && new Date(currentSub.expires_at).getTime() > Date.now()
        ? new Date(currentSub.expires_at)
        : new Date();
    const newExpiry = new Date(baseDate.getTime() + days * 86400000).toISOString();

    if (currentSub) {
      await admin
        .from("subscriptions")
        .update({
          status: "active",
          expires_at: newExpiry,
          last_payment_id: payment.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", currentSub.id);
    } else {
      await admin.from("subscriptions").insert({
        member_id: invoice.member_id,
        plan_id: invoice.plan_id,
        status: "active",
        starts_at: new Date().toISOString(),
        expires_at: newExpiry,
        last_payment_id: payment.id,
      });
    }
  }

  await writeAudit(founderId, "payment.approved", "payment_submission", submissionId, {
    payment_id: payment.id,
    invoice_id: invoice.id,
  });

  return { ok: true, invitationUrl };
}

export async function rejectPaymentSubmission(
  submissionId: string,
  founderId: string,
  reason: string,
): Promise<{ ok: boolean; error?: string }> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("payment_submissions")
    .update({ status: "rejected", rejection_reason: reason })
    .eq("id", submissionId);

  if (error) return { ok: false, error: error.message };

  const { data: sub } = await admin
    .from("payment_submissions")
    .select("invoice_id")
    .eq("id", submissionId)
    .single();

  if (sub) {
    const { data: inv } = await admin
      .from("invoices")
      .select("application_id")
      .eq("id", sub.invoice_id)
      .maybeSingle();
    if (inv?.application_id) {
      await admin
        .from("membership_applications")
        .update({ status: "payment_rejected", reviewed_at: new Date().toISOString() })
        .eq("id", inv.application_id);
    }
  }

  await writeAudit(founderId, "payment.rejected", "payment_submission", submissionId, { reason });
  return { ok: true };
}