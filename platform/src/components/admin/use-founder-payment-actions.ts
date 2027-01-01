"use client";

import { useCallback, useState } from "react";

export function useFounderPaymentActions(onDone?: () => void) {
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const approve = useCallback(
    async (submissionId: string) => {
      setBusyId(submissionId);
      setInviteLink(null);
      const res = await fetch("/api/admin/payments/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        invitationUrl?: string;
      };
      setBusyId(null);
      if (!res.ok) {
        alert(data.error ?? "Approve failed");
        return;
      }
      if (data.invitationUrl) setInviteLink(data.invitationUrl);
      onDone?.();
    },
    [onDone],
  );

  const reject = useCallback(
    async (submissionId: string) => {
      const reason = window.prompt("Rejection reason (saved to audit log):");
      if (!reason?.trim()) return;
      setBusyId(submissionId);
      const res = await fetch("/api/admin/payments/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, reason: reason.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setBusyId(null);
      if (!res.ok) {
        alert(data.error ?? "Reject failed");
        return;
      }
      onDone?.();
    },
    [onDone],
  );

  return { approve, reject, inviteLink, clearInvite: () => setInviteLink(null), busyId };
}