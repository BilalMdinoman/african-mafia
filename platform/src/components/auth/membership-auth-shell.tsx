import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  index: string;
  title: string;
  lede: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function MembershipAuthShell({ index, title, lede, children, footer }: Props) {
  return (
    <div className="min-h-screen bg-[#090b0e] text-[#e5e7eb]">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(180deg,rgba(197,161,91,0.06)_0%,transparent_42%)]" />
      <header className="relative z-10 flex h-14 items-center justify-between border-b border-[#1e252e] px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="font-mono text-[10px] tracking-[0.2em] text-[#c5a15b]">AFRICAN MAFIA</span>
        </Link>
        <div className="flex items-center gap-4 font-mono text-[10px] tracking-wider uppercase text-[#9299a3]">
          <Link href="/" className="hidden hover:text-[#e5e7eb] sm:inline">
            Public house
          </Link>
          <Link href="/apply" className="hover:text-[#e5e7eb]">
            Join
          </Link>
          <Link href="/login" className="text-[#e5e7eb]">
            Sign in
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-[1080px] flex-col justify-center px-4 py-12 lg:flex-row lg:items-center lg:gap-16 lg:py-16">
        <div className="mb-10 max-w-md lg:mb-0 lg:flex-1">
          <p className="font-mono text-[11px] tracking-[0.16em] text-[#c5a15b]">{index}</p>
          <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-4 text-sm leading-relaxed text-[#9299a3]">{lede}</p>
          <ul className="mt-8 space-y-3 border-t border-[#1e252e] pt-6 font-mono text-[10px] uppercase tracking-wider text-[#9299a3]">
            <li className="flex gap-3">
              <span className="text-[#c5a15b]">01</span> Application &amp; invoice
            </li>
            <li className="flex gap-3">
              <span className="text-[#c5a15b]">02</span> Verified remittance
            </li>
            <li className="flex gap-3">
              <span className="text-[#c5a15b]">03</span> Activation &amp; private desk
            </li>
          </ul>
        </div>

        <div className="w-full max-w-md lg:flex-1">
          <div className="rounded-xl border border-[#1e252e] bg-[#11151a]/95 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm">
            {children}
          </div>
          {footer ? <div className="mt-6 text-center">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}