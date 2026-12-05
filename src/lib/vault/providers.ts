/** Credentials Corvane can use. Safe to import on the client: no secrets here. */
export const PROVIDERS = [
  { id: "anthropic", label: "Anthropic", group: "Model keys", hint: "Claude models and Claude Code", placeholder: "sk-ant-…" },
  { id: "openai", label: "OpenAI", group: "Model keys", hint: "ChatGPT / GPT models", placeholder: "sk-…" },
  { id: "google", label: "Google AI", group: "Model keys", hint: "Gemini models", placeholder: "AIza…" },
  { id: "deepseek", label: "DeepSeek", group: "Model keys", hint: "DeepSeek models direct", placeholder: "sk-…" },
  { id: "openrouter", label: "OpenRouter", group: "Model keys", hint: "Open-source models (DeepSeek, Llama)", placeholder: "sk-or-…" },
  { id: "github", label: "GitHub", group: "Accounts", hint: "Push generated repos (personal access token)", placeholder: "github_pat_…" },
  { id: "lovable", label: "Lovable", group: "Accounts", hint: "App builder access token", placeholder: "Token" },
  { id: "base44", label: "Base44", group: "Accounts", hint: "App builder API key", placeholder: "Key" },
  { id: "figma", label: "Figma", group: "Accounts", hint: "Personal access token for design files", placeholder: "figd_…" },
  { id: "e2b", label: "E2B", group: "Infrastructure", hint: "Sandboxes for running code and tests", placeholder: "e2b_…" },
  { id: "vercel", label: "Vercel", group: "Infrastructure", hint: "Deploy live previews", placeholder: "Token" },
] as const;

export type ProviderId = (typeof PROVIDERS)[number]["id"];
export const PROVIDER_IDS = PROVIDERS.map((p) => p.id) as [ProviderId, ...ProviderId[]];

export type VaultEntryView = { provider: ProviderId; last4: string; addedAt: string };
