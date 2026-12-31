export type DeskOperator = {
  email: string | null;
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
  membershipNumber: string | null;
  role: string | null;
  standing: string | null;
};

export function operatorInitials(op: DeskOperator): string {
  const fromName = op.displayName?.trim();
  if (fromName) return fromName.slice(0, 2).toUpperCase();
  if (op.email) {
    const part = op.email.split("@")[0]?.slice(0, 2);
    if (part) return part.toUpperCase();
  }
  return "??";
}

export function operatorHeaderTitle(op: DeskOperator): string {
  const name = op.displayName?.trim() || op.email?.split("@")[0] || "Member";
  const standing = op.standing === "cleared" ? "Cleared" : op.standing ?? "Member";
  if (op.membershipNumber) return `${name} · #${op.membershipNumber} · ${standing}`;
  return `${name} · ${standing}`;
}

export function operatorCultName(op: DeskOperator): string {
  const name = op.displayName?.trim() || op.email?.split("@")[0] || "You";
  if (op.membershipNumber) return `You · #${op.membershipNumber}`;
  if (op.username) return `You · @${op.username}`;
  return `You · ${name}`;
}

export function operatorBadge(op: DeskOperator): string {
  if (op.role === "founder") return "FOUNDER";
  if (op.role === "admin") return "ADMIN";
  return "MEMBER";
}

export const EMPTY_DESK_OPERATOR: DeskOperator = {
  email: null,
  displayName: null,
  username: null,
  avatarUrl: null,
  membershipNumber: null,
  role: null,
  standing: null,
};