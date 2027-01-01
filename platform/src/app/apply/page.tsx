import Link from "next/link";
import { MembershipAuthShell } from "@/components/auth/membership-auth-shell";
import { MembershipApplyFlow } from "@/components/membership/apply-flow";

export default function ApplyPage() {
  return (
    <MembershipAuthShell
      index="ADMISSION — JOIN THE HOUSE"
      title="Request membership"
      lede="Founding seats are limited. Submit your application, receive an invoice, remit initiation and standing dues, then activate when the house confirms payment. ₦10,000 initiation · ₦5,000 monthly standing."
      footer={
        <p className="font-mono text-[10px] tracking-wider text-[#9299a3]">
          Already cleared?{" "}
          <Link href="/login" className="text-[#c5a15b] hover:text-[#e5e7eb]">
            Sign in
          </Link>
        </p>
      }
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#c5a15b]">Application</p>
      <p className="mt-1 text-lg font-medium">Join the house</p>
      <p className="mt-2 text-sm text-[#9299a3]">
        An account is created only after payment verification and your activation invitation.
      </p>
      <div className="mt-6">
        <MembershipApplyFlow />
      </div>
    </MembershipAuthShell>
  );
}