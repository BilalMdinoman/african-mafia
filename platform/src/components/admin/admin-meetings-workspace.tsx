"use client";

import { AdminMeetingsManager } from "@/components/settings/admin-meetings-manager";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export function AdminMeetingsWorkspace({ defaultHostId }: { defaultHostId: string }) {
  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Meetings"
        description="Schedule house meetings, guest invitations, and desk visibility rules."
      />
      <div className="rounded-2xl border border-white/[0.07] bg-[#0B0D12]/90 p-4 md:p-5">
        <AdminMeetingsManager defaultHostId={defaultHostId} embedded />
      </div>
    </div>
  );
}