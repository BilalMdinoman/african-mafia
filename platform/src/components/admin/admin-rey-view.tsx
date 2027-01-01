"use client";

import { useEffect, useState } from "react";
import {
  AdminCard,
  AdminPageHeader,
  AdminPrimaryButton,
  adminInput,
} from "@/components/admin/admin-ui";

type ReyConfig = {
  enabled: boolean;
  participation_mode: "quiet" | "normal" | "social";
  cooldown_seconds: number;
  auto_max_per_channel_hour: number;
  personality_notes: string | null;
  model_provider: "auto" | "groq" | "xai";
  model_id: string | null;
  model_temperature: number;
  auto_memory_enabled: boolean;
  auto_memory_visibility: "house" | "founder_only";
  auto_join_threshold_normal: number;
  auto_join_threshold_social: number;
  knowledge_wire: boolean;
  knowledge_bagman: boolean;
  knowledge_meetings: boolean;
  knowledge_social: boolean;
};

type LogRow = {
  id: string;
  channel_id: string;
  trigger_type: string;
  ok: boolean;
  latency_ms: number | null;
  detail: string | null;
  created_at: string;
};

type MemoryRow = {
  id: string;
  scope: string;
  summary: string;
  visibility: string;
  origin: string;
  created_at: string;
};

export function AdminReyView() {
  const [config, setConfig] = useState<ReyConfig | null>(null);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [memories, setMemories] = useState<MemoryRow[]>([]);
  const [memoryDraft, setMemoryDraft] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [provider, setProvider] = useState<string>("none");
  const [effectiveModelId, setEffectiveModelId] = useState<string>("");
  const [envKeys, setEnvKeys] = useState({ groq: false, xai: false });
  const [stats, setStats] = useState<{
    responses24h: number;
    failures24h: number;
    avgLatencyMs: number | null;
    autoMemories24h?: number;
    estimatedCostUsd24h?: number;
  } | null>(null);

  async function load() {
    const res = await fetch("/api/admin/rey");
    if (!res.ok) return;
    const data = (await res.json()) as {
      config: ReyConfig;
      logs: LogRow[];
      memories: MemoryRow[];
      provider?: string;
      effectiveModelId?: string;
      envKeys?: { groq: boolean; xai: boolean };
      stats?: {
        responses24h: number;
        failures24h: number;
        avgLatencyMs: number | null;
        autoMemories24h?: number;
      };
    };
    setConfig(data.config);
    setLogs(data.logs);
    setMemories(data.memories);
    setProvider(data.provider ?? "none");
    setEffectiveModelId(data.effectiveModelId ?? "");
    setEnvKeys(data.envKeys ?? { groq: false, xai: false });
    setStats(data.stats ?? null);
  }

  useEffect(() => {
    void load();
  }, []);

  async function save() {
    if (!config) return;
    setMsg(null);
    const res = await fetch("/api/admin/rey", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    setMsg(res.ok ? "REY settings saved." : "Save failed.");
    if (res.ok) void load();
  }

  async function addMemory() {
    const summary = memoryDraft.trim();
    if (summary.length < 8) return;
    const res = await fetch("/api/admin/rey", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary, scope: "house", visibility: "house" }),
    });
    if (res.ok) {
      setMemoryDraft("");
      await load();
    }
  }

  if (!config) {
    return <p className="text-sm text-zinc-500">Loading REY controls…</p>;
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="REY · House Companion"
        description="Participation, model routing, auto-memory, and activity — Founder only."
        action={<AdminPrimaryButton onClick={() => void save()}>Save</AdminPrimaryButton>}
      />
      {msg ? <p className="text-sm text-emerald-400">{msg}</p> : null}

      <AdminCard title="AI model routing">
        <p className="text-sm text-zinc-400">
          Effective path:{" "}
          <span className="font-mono text-zinc-200">{provider}</span>
          {effectiveModelId ? (
            <>
              {" "}
              · <span className="font-mono text-zinc-300">{effectiveModelId}</span>
            </>
          ) : null}
        </p>
        <p className="mt-1 font-mono text-[10px] text-zinc-600">
          Env keys — groq: {envKeys.groq ? "yes" : "no"} · xai: {envKeys.xai ? "yes" : "no"}
        </p>
        {stats ? (
          <p className="mt-2 font-mono text-[10px] text-zinc-500">
            24h responses: {stats.responses24h} · failures: {stats.failures24h}
            {stats.avgLatencyMs != null ? ` · avg latency ${stats.avgLatencyMs}ms` : ""}
            {stats.autoMemories24h != null ? ` · auto memories ${stats.autoMemories24h}` : ""}
            {stats.estimatedCostUsd24h != null
              ? ` · est. cost 24h $${stats.estimatedCostUsd24h.toFixed(4)}`
              : ""}
          </p>
        ) : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-zinc-600">Provider</span>
            <select
              className={adminInput}
              value={config.model_provider}
              onChange={(e) =>
                setConfig({
                  ...config,
                  model_provider: e.target.value as ReyConfig["model_provider"],
                })
              }
            >
              <option value="auto">Auto — Groq then xAI</option>
              <option value="groq" disabled={!envKeys.groq}>
                Groq
              </option>
              <option value="xai" disabled={!envKeys.xai}>
                xAI
              </option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-zinc-600">Model ID override</span>
            <input
              className={adminInput}
              value={config.model_id ?? ""}
              onChange={(e) =>
                setConfig({ ...config, model_id: e.target.value.trim() || null })
              }
              placeholder="e.g. qwen/qwen3.8-27b or grok-3-mini"
            />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="font-mono text-[10px] uppercase text-zinc-600">Temperature</span>
            <input
              type="number"
              step={0.05}
              min={0}
              max={1.5}
              className={adminInput}
              value={config.model_temperature}
              onChange={(e) =>
                setConfig({ ...config, model_temperature: Number(e.target.value) || 0.55 })
              }
            />
          </label>
        </div>
      </AdminCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard title="Behaviour & auto-join">
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
            />
            REY enabled
          </label>
          <label className="mt-4 block space-y-1">
            <span className="font-mono text-[10px] uppercase text-zinc-600">Participation mode</span>
            <select
              className={adminInput}
              value={config.participation_mode}
              onChange={(e) =>
                setConfig({
                  ...config,
                  participation_mode: e.target.value as ReyConfig["participation_mode"],
                })
              }
            >
              <option value="quiet">Quiet — mentions & replies only</option>
              <option value="normal">Normal — occasional join</option>
              <option value="social">Social — more active debates</option>
            </select>
          </label>
          <p className="mt-2 text-xs text-zinc-500">
            Auto-join scores trading, meetings, debate, and questions. Tune minimum scores below (lower =
            more joins).
          </p>
          <label className="mt-3 block space-y-1">
            <span className="font-mono text-[10px] uppercase text-zinc-600">
              Normal mode min score
            </span>
            <input
              type="number"
              min={1}
              max={12}
              className={adminInput}
              value={config.auto_join_threshold_normal}
              onChange={(e) =>
                setConfig({
                  ...config,
                  auto_join_threshold_normal: Number(e.target.value) || 5,
                })
              }
            />
          </label>
          <label className="mt-3 block space-y-1">
            <span className="font-mono text-[10px] uppercase text-zinc-600">
              Social mode min score
            </span>
            <input
              type="number"
              min={1}
              max={12}
              className={adminInput}
              value={config.auto_join_threshold_social}
              onChange={(e) =>
                setConfig({
                  ...config,
                  auto_join_threshold_social: Number(e.target.value) || 3,
                })
              }
            />
          </label>
          <label className="mt-3 block space-y-1">
            <span className="font-mono text-[10px] uppercase text-zinc-600">Cooldown (seconds)</span>
            <input
              type="number"
              className={adminInput}
              value={config.cooldown_seconds}
              onChange={(e) =>
                setConfig({ ...config, cooldown_seconds: Number(e.target.value) || 90 })
              }
            />
          </label>
          <label className="mt-3 block space-y-1">
            <span className="font-mono text-[10px] uppercase text-zinc-600">Max auto replies / channel / hour</span>
            <input
              type="number"
              className={adminInput}
              value={config.auto_max_per_channel_hour}
              onChange={(e) =>
                setConfig({
                  ...config,
                  auto_max_per_channel_hour: Number(e.target.value) || 0,
                })
              }
            />
          </label>
        </AdminCard>

        <AdminCard title="Personality notes">
          <textarea
            className={`${adminInput} min-h-[140px]`}
            value={config.personality_notes ?? ""}
            onChange={(e) => setConfig({ ...config, personality_notes: e.target.value || null })}
            placeholder="Optional Founder tweaks appended to REY's system identity…"
          />
        </AdminCard>
      </div>

      <AdminCard title="Approved knowledge sources">
        <p className="mb-3 text-xs text-zinc-500">
          Controls which platform bundles REY may read on each invoke (server-enforced).
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["knowledge_wire", "Night Wire tokens"],
              ["knowledge_bagman", "Bagman + desk flags"],
              ["knowledge_meetings", "Meetings"],
              ["knowledge_social", "Social club + wallets"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={config[key]}
                onChange={(e) => setConfig({ ...config, [key]: e.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>
      </AdminCard>

      <AdminCard title="Long-term memory">
        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={config.auto_memory_enabled}
            onChange={(e) => setConfig({ ...config, auto_memory_enabled: e.target.checked })}
          />
          Auto-extract facts from Cult messages (model-backed)
        </label>
        <label className="mt-3 block space-y-1">
          <span className="font-mono text-[10px] uppercase text-zinc-600">Auto memory visibility</span>
          <select
            className={adminInput}
            value={config.auto_memory_visibility}
            onChange={(e) =>
              setConfig({
                ...config,
                auto_memory_visibility: e.target.value as ReyConfig["auto_memory_visibility"],
              })
            }
          >
            <option value="house">House — all cleared members via REY</option>
            <option value="founder_only">Founder-only review in context</option>
          </select>
        </label>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            className={adminInput}
            value={memoryDraft}
            onChange={(e) => setMemoryDraft(e.target.value)}
            placeholder="Add a curated fact manually…"
          />
          <AdminPrimaryButton onClick={() => void addMemory()}>Add curated</AdminPrimaryButton>
        </div>
        <ul className="mt-3 space-y-2 text-sm text-zinc-400">
          {memories.map((m) => (
            <li
              key={m.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-white/[0.06] px-3 py-2"
            >
              <span>
                {m.summary}
                <span className="ml-2 font-mono text-[9px] text-zinc-600">
                  {m.scope} · {m.origin}
                </span>
              </span>
              <button
                type="button"
                className="shrink-0 font-mono text-[9px] text-red-400/80 hover:text-red-300"
                onClick={() =>
                  void fetch(`/api/admin/rey?id=${m.id}`, { method: "DELETE" }).then(() => load())
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </AdminCard>

      <AdminCard title="Participation log (recent)">
        <ul className="max-h-64 space-y-1 overflow-y-auto font-mono text-[10px] text-zinc-500">
          {logs.map((l) => (
            <li key={l.id}>
              {l.created_at} · #{l.channel_id} · {l.trigger_type} ·{" "}
              {l.ok ? "ok" : "fail"}
              {l.latency_ms != null ? ` · ${l.latency_ms}ms` : ""}
              {l.detail ? ` · ${l.detail}` : ""}
            </li>
          ))}
        </ul>
      </AdminCard>
    </div>
  );
}