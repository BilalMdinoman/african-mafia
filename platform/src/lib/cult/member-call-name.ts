/** How REY and Cult should refer to a member in speech (no @, no role titles). */
export function profileCallName(opts: {
  username?: string | null;
  display_name?: string | null;
  author_label?: string | null;
}): string {
  const user = opts.username?.trim();
  if (user) return user.replace(/^@+/, "");
  const display = opts.display_name?.trim();
  if (display) {
    const parts = display.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const last = parts[parts.length - 1]!;
      if (/^[A-Za-z][A-Za-z0-9._-]{2,}$/.test(last)) return last;
    }
    return display;
  }
  const label = opts.author_label?.trim();
  if (label) return normalizeAuthorLabel(label);
  return "Member";
}

export function normalizeAuthorLabel(label: string): string {
  let s = label.trim();
  s = s.replace(/^you\s*·\s*/i, "");
  s = s.replace(/\s*·\s*@[\w.-]+$/i, "");
  s = s.replace(/\s*·\s*#\d+.*$/i, "");
  if (s.startsWith("@")) s = s.slice(1);
  return s.trim() || label.trim();
}