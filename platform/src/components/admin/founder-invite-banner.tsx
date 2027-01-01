"use client";

import { AdminCard } from "@/components/admin/admin-ui";

export function FounderInviteBanner({
  inviteLink,
  onDismiss,
}: {
  inviteLink: string | null;
  onDismiss?: () => void;
}) {
  if (!inviteLink) return null;
  return (
    <AdminCard title="Send this activation link to the newcomer">
      <p className="text-sm text-zinc-400">
        Payment verified. They use this link once to set a password — then they can sign in to the desk.
      </p>
      <p className="mt-2 break-all rounded-xl border border-white/[0.08] bg-black/40 p-3 font-mono text-xs text-zinc-200">
        {inviteLink}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-full border border-[var(--am-gold)]/45 bg-[var(--am-gold)]/15 px-4 py-2 font-mono text-[10px] uppercase text-[var(--am-gold)]"
          onClick={() => void navigator.clipboard.writeText(inviteLink)}
        >
          Copy link
        </button>
        {onDismiss ? (
          <button
            type="button"
            className="font-mono text-[10px] uppercase text-zinc-500"
            onClick={onDismiss}
          >
            Dismiss
          </button>
        ) : null}
      </div>
    </AdminCard>
  );
}