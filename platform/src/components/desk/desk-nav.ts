import { Briefcase, LayoutGrid, Radio, Users, type LucideIcon } from "lucide-react";

export const DESK_NAV = [
  { href: "/app", title: "Social Club", index: "00", icon: LayoutGrid },
  { href: "/app/night-wire", title: "Night Wire", index: "01", icon: Radio },
  { href: "/app/cult", title: "Cult", index: "02", icon: Users },
  { href: "/app/bagman", title: "Bagman", index: "03", icon: Briefcase },
] as const satisfies ReadonlyArray<{
  href: string;
  title: string;
  index: string;
  icon: LucideIcon;
}>;

export function isExactNav(href: string) {
  return href === "/app";
}

export function navActive(pathname: string, href: string) {
  return isExactNav(href) ? pathname === href : pathname.startsWith(href);
}

export function currentDeskTitle(pathname: string) {
  const item = DESK_NAV.find((n) => navActive(pathname, n.href));
  return item?.title ?? "Desk";
}

export const DEMO_NOTICES = [
  { id: "n1", time: "04:12", title: "Clearance", body: "New inquiry from @delta_ops." },
  { id: "n2", time: "03:58", title: "Night Wire", body: "Agent surfaced $WIF variant." },
  { id: "n3", time: "03:41", title: "Member", body: "Operator #7 marked cleared." },
] as const;