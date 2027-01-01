const DEFAULT_RPC = "https://api.mainnet-beta.solana.com";

export function solanaRpcUrl() {
  return process.env.SOLANA_RPC_URL?.trim() || DEFAULT_RPC;
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(solanaRpcUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    next: { revalidate: 30 },
  });
  const json = (await res.json()) as { result?: T; error?: { message?: string } };
  if (json.error) throw new Error(json.error.message ?? "RPC error");
  return json.result as T;
}

export async function fetchSolBalanceLamports(pubkey: string): Promise<number> {
  const result = await rpc<{ value: number }>("getBalance", [pubkey, { commitment: "confirmed" }]);
  return result.value;
}

export type SplHolding = {
  mint: string;
  amount: string;
  decimals: number;
  uiAmount: number | null;
};

export async function fetchSplHoldings(pubkey: string): Promise<SplHolding[]> {
  const result = await rpc<{
    value: {
      account: { data: { parsed: { info: { mint: string; tokenAmount: { amount: string; decimals: number; uiAmount: number | null } } } } };
    }[];
  }>("getTokenAccountsByOwner", [
    pubkey,
    { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
    { encoding: "jsonParsed", commitment: "confirmed" },
  ]);

  return (result.value ?? []).map((v) => ({
    mint: v.account.data.parsed.info.mint,
    amount: v.account.data.parsed.info.tokenAmount.amount,
    decimals: v.account.data.parsed.info.tokenAmount.decimals,
    uiAmount: v.account.data.parsed.info.tokenAmount.uiAmount,
  }));
}

export type SolanaSignatureRow = {
  signature: string;
  slot: number;
  blockTime: number | null;
  err: unknown;
  memo: string | null;
};

export async function fetchRecentSignatures(
  pubkey: string,
  limit = 20,
): Promise<SolanaSignatureRow[]> {
  const result = await rpc<
    {
      signature: string;
      slot: number;
      blockTime: number | null;
      err: unknown;
      memo: string | null;
    }[]
  >("getSignaturesForAddress", [pubkey, { limit, commitment: "confirmed" }]);

  return result ?? [];
}