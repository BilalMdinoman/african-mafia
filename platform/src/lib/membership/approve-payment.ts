import { createAdminClient } from "@/lib/supabase/admin";
import { writeAudit } from "@/lib/membership/audit";

export type ApproveResult =
  | { ok: true; invitationUrl?: string; alreadyApproved?: boolean }
  | { ok: false; error: string };

type RpcApprove = {
  ok: boolean;
  error?: string;
  already_approved?: boolean;
  payment_id?: string;
  invoice_id?: string;
  invitation_token?: string | null;
};

export async function approvePaymentSubmission(
  submissionId: string,
  founderId: string,
): Promise<ApproveResult> {
  const admin = createAdminClient();

  const { data: rpcData, error: rpcErr } = await admin.rpc("approve_payment_submission_tx", {
    p_submission_id: submissionId,
    p_founder_id: founderId,
  });

  if (rpcErr) {
    return { ok: false, error: rpcErr.message };
  }

  const result = rpcData as RpcApprove | null;
  if (!result?.ok) {
    return { ok: false, error: result?.error ?? "Approval failed" };
  }

  if (result.already_approved) {
    return { ok: true, alreadyApproved: true };
  }

  let invitationUrl: string | undefined;
  if (result.invitation_token) {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";
    invitationUrl = `${base}/activate?token=${encodeURIComponent(result.invitation_token)}`;
  }

  await writeAudit(founderId, "payment.approved", "payment_submission", submissionId, {
    payment_id: result.payment_id,
    invoice_id: result.invoice_id,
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