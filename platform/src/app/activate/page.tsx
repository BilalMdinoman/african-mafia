import { ActivateAccountForm } from "@/components/membership/activate-form";

export default async function ActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div className="min-h-screen bg-[#090a0f] px-4 py-12 text-zinc-100">
      <div className="mx-auto max-w-md">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#c5a15b]">African Mafia</p>
        <h1 className="mt-2 text-2xl font-medium">Activate membership</h1>
        <p className="mt-2 text-sm text-zinc-500">Set your password. This link works once.</p>
        <ActivateAccountForm tokenFromUrl={token ?? ""} />
      </div>
    </div>
  );
}