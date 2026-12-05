# Site audit against the brief (2026-12-05)

Status key: **Done** already meets the brief · **This pass** fixed now · **Next** still to do.

## Home / command center

| Brief asks for | State | Notes |
| --- | --- | --- |
| Clean, spacious, calm first load | Done | Hero is bird + headline + one input. |
| Single-prompt input, Free/Hybrid/Paid, hard budget cap | Done | Magnetic prompt bar. |
| Interactive routing previews | **This pass** | Was a static constellation; now click any AI to watch a messenger bird carry the right packet there along a glowing path with a motion trail. |
| All nine AIs (Base44, Lovable, Figma, Claude Code, ChatGPT, Gemini, Cursor, Windsurf, DeepSeek) | **This pass** | Cursor and Windsurf were missing from the tool registry. |
| Launch: bird spreads wings and flies between nodes | Done | Flight path, node lighting; now also leaves a motion trail. |

## The bird

| Brief asks for | State | Notes |
| --- | --- | --- |
| Living centerpiece, breathing, feather/wing shifts, eye and head tracking | Done | rAF controller + CSS moods. |
| Metallic, lightly iridescent finish catching pointer light | **This pass** | Now a black silhouette (per Rex) whose rim light and faint sheen turn toward the pointer. |
| Realistic flight | Done | Arm-and-feather wing rig. |
| Moods: attentive/listening, planning, negotiating, alert, calm | **This pass** for "listening" | Added. Planning, negotiating, alert, perched existed. |
| Bird reacts to build state inside the workspace | **Next** | Moods exist; the workspace doesn't drive them yet. |

## Visual environment

| Brief asks for | State | Notes |
| --- | --- | --- |
| Obsidian surfaces, pointer-reactive lighting | Done | |
| Rich depth, soft ambient shadows | **This pass** | Layered ambient shadows on panels, vignette. |
| Subtle surface grain | **This pass** | Fixed noise layer, ~3% opacity. |
| Optical glass panels | **This pass** | Edge refraction, top specular line, inner shade. |
| Inner pages on the new system | **Next** | Workspace, Vault, Projects, legal still use older card styling (colours updated, depth not). |

## Workspace and app

| Brief asks for | State | Notes |
| --- | --- | --- |
| Three panes: subtask graph, AI-to-AI conversation + critiques, preview + diffs | Done | Needs the Obsidian restyle. |
| Mid-run steering input | Done | Floating bar. |
| Three-strike debugging circuit breaker | **Next** | Demo currently auto-changes strategy after 3 strikes; brief wants a pause with a plain-English diagnosis and approval. `loop_escalation` approval kind exists in the contract. |
| Human approval before live deployment | Done | Slide-to-deploy gate. |
| Human approval before real payments | **Next** | Needs a `live_payments` approval kind in the contract and a card. |
| Vault with keys, accounts and fallback order | Done | Restyle next. |
| Past builds with step-by-step replay scrubber | Done (in workspace) | Projects page could preview the replay. |
| Legal, privacy, acceptable use, AI ethics, security pages | Done | Drafts with placeholders. |

## Performance and motion

| Brief asks for | State | Notes |
| --- | --- | --- |
| High frame rates | Done | Transform/opacity only; rAF loops pause off-screen and in hidden tabs. |
| Clean cleanup | Done | Every loop/observer/listener removed on unmount. |
| Reduced motion | Done | Global CSS clamp, MotionConfig, static frames for canvas and bird, intro skipped. |
| Decoupled from live data | Done | Visuals read state; data seam in `src/data/`; list hooks throttle to one update per frame. |
| Known issue | Fixed earlier | Two dev servers sharing `.next` corrupted the cache; preview now attaches to one server. |
