import { MembershipApplyFlow } from "@/components/membership/apply-flow";

export default function ApplyPage() {
  return (
    <div className="min-h-screen bg-[#090a0f] px-4 py-12 text-zinc-100">
      <div className="mx-auto max-w-lg">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#c5a15b]">African Mafia</p>
        <h1 className="mt-2 text-2xl font-medium">Membership application</h1>
        <p className="mt-2 text-sm text-zinc-500">
          No account is created until payment is verified and you receive an activation invitation.
        </p>
        <MembershipApplyFlow />
      </div>
    </div>
  );
}