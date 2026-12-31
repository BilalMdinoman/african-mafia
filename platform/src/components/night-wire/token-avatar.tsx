"use client";

import { useState } from "react";

const SYMBOL_GRADIENT: Record<string, string> = {
  BONK: "from-orange-500 via-amber-400 to-yellow-300",
  JUP: "from-emerald-600 via-teal-500 to-cyan-400",
  MOB: "from-violet-600 via-fuchsia-500 to-pink-400",
  PYTH: "from-indigo-600 via-blue-500 to-sky-400",
  NUIT: "from-slate-600 via-zinc-500 to-violet-400",
  WIF: "from-pink-500 via-rose-400 to-orange-300",
};

export function TokenAvatar({
  symbol,
  logoUrl,
  size = 36,
}: {
  symbol: string;
  logoUrl?: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const grad = SYMBOL_GRADIENT[symbol] ?? "from-zinc-600 to-zinc-800";
  const showImg = Boolean(logoUrl) && !failed;

  return (
    <div
      className="relative shrink-0 rounded-full ring-1 ring-white/10"
      style={{ width: size, height: size }}
    >
      {showImg ? (
        <img
          src={logoUrl}
          alt=""
          width={size}
          height={size}
          className="h-full w-full rounded-full object-cover"
          onError={() => setFailed(true)}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span
          className={`flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br ${grad} text-[10px] font-bold tracking-tight text-white shadow-inner`}
        >
          {symbol.slice(0, 3)}
        </span>
      )}
      <span
        className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0B0D12] bg-gradient-to-br from-purple-400 to-emerald-400"
        title="Solana"
      />
    </div>
  );
}