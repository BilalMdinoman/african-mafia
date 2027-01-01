import { buildReyPlatformContext, type ReyChatTurn } from "@/lib/cult/rey-context";
import type { ReyConfig, ReyModelProvider } from "@/lib/cult/rey/config";

export type ReyProvider = "groq" | "xai" | "none";

export function envHasGroq(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

export function envHasXai(): boolean {
  return Boolean(process.env.XAI_API_KEY?.trim());
}

export function reyProvider(): ReyProvider {
  if (envHasGroq()) return "groq";
  if (envHasXai()) return "xai";
  return "none";
}

export function resolveReyProvider(config?: Pick<ReyConfig, "model_provider"> | null): ReyProvider {
  const pick = config?.model_provider ?? "auto";
  if (pick === "groq") return envHasGroq() ? "groq" : "none";
  if (pick === "xai") return envHasXai() ? "xai" : "none";
  return reyProvider();
}

export function resolveReyModelId(
  provider: ReyProvider,
  config?: Pick<ReyConfig, "model_id"> | null,
): string {
  const override = config?.model_id?.trim();
  if (override) return override;
  if (provider === "groq") return process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b";
  if (provider === "xai") return process.env.XAI_MODEL?.trim() || "grok-3-mini";
  return "";
}

function formatAssistantText(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const byParagraph = trimmed
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/\n/g, " ").trim())
    .filter(Boolean);

  if (byParagraph.length > 1) return byParagraph;

  const byLine = trimmed
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);

  if (byLine.length > 1 && byLine.every((l) => l.length < 220)) return byLine;

  return [trimmed];
}

async function chatCompletions(
  url: string,
  apiKey: string,
  model: string,
  messages: { role: string; content: string }[],
  temperature: number,
  maxTokens: number,
): Promise<string | null> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature,
      max_tokens: maxTokens,
      messages,
    }),
  });

  if (!res.ok) {
    console.error("REY model error", url, await res.text().catch(() => ""));
    return null;
  }

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content?.trim() ?? null;
}

export type ReyModelCallOpts = {
  temperature?: number;
  maxTokens?: number;
  provider?: ReyModelProvider;
  modelId?: string | null;
};

export async function callReyModel(
  question: string,
  history: ReyChatTurn[],
  systemOverride?: string,
  callOpts?: ReyModelCallOpts,
): Promise<string[] | null> {
  const provider = resolveReyProvider(
    callOpts?.provider ? { model_provider: callOpts.provider } : undefined,
  );
  if (provider === "none") return null;

  const model = resolveReyModelId(provider, { model_id: callOpts?.modelId ?? null });
  const temperature =
    callOpts?.temperature ??
    (provider === "xai" ? 0.35 : 0.55);
  const maxTokens = callOpts?.maxTokens ?? 2048;

  const system = systemOverride ?? (await buildReyPlatformContext());
  const messages = [
    { role: "system", content: system },
    ...history.slice(-18).map((h) => ({ role: h.role, content: h.content })),
    { role: "user", content: question },
  ];

  let text: string | null = null;

  if (provider === "groq") {
    text = await chatCompletions(
      "https://api.groq.com/openai/v1/chat/completions",
      process.env.GROQ_API_KEY!.trim(),
      model,
      messages,
      temperature,
      maxTokens,
    );
  } else {
    text = await chatCompletions(
      "https://api.x.ai/v1/chat/completions",
      process.env.XAI_API_KEY!.trim(),
      model,
      messages,
      temperature,
      maxTokens,
    );
  }

  if (!text) return null;
  const bullets = formatAssistantText(text);
  return bullets.length ? bullets : [text];
}