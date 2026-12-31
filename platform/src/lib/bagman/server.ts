import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { fetchUsdNgnRate } from "./fx";
import { getDemonstrationLedger } from "./demo-ledger";
import type { BagmanLedgerPayload, DisplayCurrency, FxQuote } from "./types";

export type BagmanPageData = {
  ledger: BagmanLedgerPayload;
  fx: FxQuote;
  savedCurrency: DisplayCurrency | null;
};

export async function getBagmanPageData(): Promise<BagmanPageData> {
  const fx = await fetchUsdNgnRate();
  let savedCurrency: DisplayCurrency | null = null;

  if (hasSupabaseEnv()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: prefs } = await supabase
          .from("bagman_user_prefs")
          .select("display_currency")
          .eq("user_id", user.id)
          .maybeSingle();
        if (prefs?.display_currency === "USD" || prefs?.display_currency === "NGN") {
          savedCurrency = prefs.display_currency;
        }
        // Live ledger queries will attach here when positions table is populated.
      }
    } catch {
      /* fall through to demonstration */
    }
  }

  return {
    ledger: getDemonstrationLedger(),
    fx,
    savedCurrency,
  };
}