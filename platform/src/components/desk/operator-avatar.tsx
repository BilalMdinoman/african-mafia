"use client";

import { operatorInitials, type DeskOperator } from "@/lib/desk-operator";

export function OperatorAvatar({
  operator,
  size = 36,
  className = "",
  ring = false,
}: {
  operator: Pick<DeskOperator, "displayName" | "email" | "avatarUrl">;
  size?: number;
  className?: string;
  ring?: boolean;
}) {
  const initials = operatorInitials(operator as DeskOperator);
  const ringClass = ring ? "ring-1 ring-[var(--desk-accent-border)]" : "ring-1 ring-white/15";

  if (operator.avatarUrl) {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full bg-zinc-800 ${ringClass} ${className}`}
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={operator.avatarUrl} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-zinc-700 to-zinc-900 font-mono text-[10px] font-semibold text-[var(--desk-text,#F4F4F5)] ${ringClass} ${className}`}
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  );
}