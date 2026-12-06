"use client";

import * as React from "react";
import { AppBanner, AppSection } from "@/components/app-banner";
import { Check, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PROVIDERS, type ProviderId, type VaultEntryView } from "@/lib/vault/providers";
import { connectKey, disconnect, useConnections } from "@/data/vault";
import { FallbackMatrix } from "@/components/vault/fallback-matrix";

const GROUPS = ["Model keys", "Accounts", "Infrastructure"] as const;

export default function VaultPage() {
  const data = useConnections();
  const byProvider = new Map((data ?? []).map((e) => [e.provider, e]));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
      <AppBanner
        src="/arctic/black-ice.jpg"
        kicker="Vault"
        title="Vault"
        line="Keys, kept *sealed*"
        stats={[
          { label: "Connected", value: `${String(data?.length ?? 0).padStart(2, "0")}/${PROVIDERS.length}`, tone: data?.length ? "accent" : undefined },
          ...GROUPS.map((g) => ({
            label: g,
            value: `${PROVIDERS.filter((p) => p.group === g && byProvider.has(p.id)).length}/${PROVIDERS.filter((p) => p.group === g).length}`,
          })),
        ]}
      >
        Connect the accounts and keys Corvane routes work to. Design preview: keys aren&apos;t stored, only their last four
        characters.
      </AppBanner>

      {GROUPS.map((group, i) => (
        <AppSection key={group} n={String(i + 1).padStart(2, "0")} title={group} className="mt-12">
          <ul className="divide-y divide-white/[0.08] border-b border-white/[0.08]">
            {PROVIDERS.filter((p) => p.group === group).map((p) => (
              <ProviderRow key={p.id} provider={p} entry={byProvider.get(p.id)} />
            ))}
          </ul>
        </AppSection>
      ))}

      <FallbackMatrix />
    </div>
  );
}

function ProviderRow({
  provider,
  entry,
}: {
  provider: (typeof PROVIDERS)[number];
  entry?: VaultEntryView;
}) {
  const [editing, setEditing] = React.useState(false);
  const [secret, setSecret] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    const res = await connectKey(provider.id, secret);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSecret("");
    setEditing(false);
  }

  async function remove(id: ProviderId) {
    if (!window.confirm(`Remove the ${provider.label} key?`)) return;
    setBusy(true);
    await disconnect(id);
    setBusy(false);
  }

  return (
    <li className="py-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-lg tracking-[-0.02em] text-[#f3efe6]">
            {provider.label}
            {entry && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-normal text-success">
                <Check className="size-3" /> Connected
              </span>
            )}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {entry ? (
              <>
                <span className="font-mono">••••{entry.last4}</span> · added {new Date(entry.addedAt).toLocaleDateString()}
              </>
            ) : (
              provider.hint
            )}
          </p>
        </div>
        {!editing && (
          <div className="flex gap-1.5">
            <Button size="sm" variant={entry ? "ghost" : "secondary"} onClick={() => setEditing(true)} disabled={busy}>
              {entry ? "Replace" : "Add key"}
            </Button>
            {entry && (
              <Button size="icon" variant="ghost" onClick={() => remove(provider.id)} disabled={busy} aria-label={`Remove ${provider.label} key`}>
                <Trash2 />
              </Button>
            )}
          </div>
        )}
      </div>
      {editing && (
        <form
          className="mt-3 flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <label className="flex h-9 min-w-60 flex-1 items-center gap-2 rounded-md border border-input bg-background px-3 focus-within:border-accent">
            <Lock className="size-3.5 text-muted-foreground" />
            <input
              type="password"
              autoComplete="off"
              autoFocus
              aria-label={`${provider.label} key`}
              placeholder={provider.placeholder}
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              className="h-full flex-1 bg-transparent font-mono text-sm outline-none placeholder:text-muted-foreground/60"
            />
          </label>
          <Button type="submit" size="sm" disabled={busy || secret.trim().length < 8}>
            Save
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditing(false);
              setSecret("");
              setError(null);
            }}
          >
            Cancel
          </Button>
          {error && <p className="w-full text-xs text-danger">{error}</p>}
        </form>
      )}
    </li>
  );
}
