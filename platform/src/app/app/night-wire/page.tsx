import { NightWireEmpty } from "@/components/night-wire/night-wire-empty";
import { NightWireObsidianView } from "@/components/night-wire/obsidian-view";
import { listWireTokensForDesk } from "@/lib/intelligence/list-wire-tokens";

export default async function NightWirePage() {
  const tokens = await listWireTokensForDesk();
  if (tokens.length === 0) {
    return (
      <div className="px-4 py-8">
        <NightWireEmpty />
      </div>
    );
  }
  return <NightWireObsidianView tokens={tokens} />;
}