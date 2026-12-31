export function gradeSquareClass(grade: string) {
  switch (grade) {
    case "A":
      return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
    case "B":
      return "border-cyan-500/40 bg-cyan-500/15 text-cyan-300";
    case "C":
      return "border-amber-500/40 bg-amber-500/15 text-amber-300";
    case "D":
      return "border-rose-500/40 bg-rose-500/15 text-rose-300";
    default:
      return "border-white/10 bg-white/5 text-zinc-400";
  }
}

export function stancePillClass(desk: string) {
  switch (desk) {
    case "BUY":
      return "border-emerald-500/35 bg-emerald-500/10 text-emerald-300 shadow-[0_0_20px_-8px_rgba(16,185,129,0.5)]";
    case "WATCH":
      return "border-amber-500/35 bg-amber-500/10 text-amber-200/90";
    case "PASS":
      return "border-zinc-500/30 bg-zinc-500/10 text-zinc-400";
    default:
      return "border-white/10 text-zinc-500";
  }
}

export function changePillClass(change: string) {
  return change.startsWith("+")
    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
    : "bg-rose-500/10 text-rose-400 border-rose-500/20";
}