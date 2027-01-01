import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { fetchUsdNgnRate } from "./fx";
import { getEmptyLedger } from "./empty-ledger";
import type { BagmanLedgerPayload, DisplayCurrency, FxQuote } from "./types";

export type BagmanPageData = {
  ledger: BagmanLedgerPayload;
  fx: FxQuote;
  savedCurrency: DisplayCurrency | null;
};

export async function getBagmanPageData(): Promise<BagmanPageData> {
  const fx = await fetchUsdNgnRate();
  let savedCurrency: DisplayCurrency | null = null;
  let currentMemberId = "local-member";

  if (hasSupabaseEnv()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        currentMemberId = user.id;
        const { data: prefs } = await supabase
          .from("bagman_user_prefs")
          .select("display_currency")
          .eq("user_id", user.id)
          .maybeSingle();
        if (prefs?.display_currency === "USD" || prefs?.display_currency === "NGN") {
          savedCurrency = prefs.display_currency;
        }
      }
    } catch {
      /* empty ledger */
    }
  }

  return {
    ledger: getEmptyLedger(currentMemberId),
    fx,
    savedCurrency,
  };
}