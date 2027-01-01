import { SocialClubObsidianView } from "@/components/social-club/obsidian-view";
import { getSocialClubData } from "@/lib/social-club/server";

export default async function SocialClubPage() {
  const data = await getSocialClubData();
  return <SocialClubObsidianView data={data} />;
}