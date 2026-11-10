# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Project site: plain static HTML/CSS/JS in a `/site` folder, no framework, deployed to GitHub Pages through GitHub Actions. The only build step copies or renders the existing `docs/*.md` guides. The library itself is TypeScript (ESM, Node >= 22, Bun-compatible), published to npm as `comfyui-node`.

## Users

Two primary audiences, weighted equally:

- **TypeScript/Node developers** building apps, pipelines, or multi-GPU render setups on top of a self-hosted ComfyUI server. They want a typed client they can trust in production: workflow tweaking, queueing, progress and previews, failover across instances.
- **Coding-agent users** (Claude Code, Codex, Cursor, Claude Desktop) who want their agent to discover nodes, build, validate, run, and review ComfyUI workflows through the bundled MCP server, without hand-editing graph JSON.

## Product Purpose

`comfyui-node` is a TypeScript SDK for the ComfyUI API: workflow construction (`Workflow`, `PromptBuilder`), execution with live WebSocket progress and preview frames, multi-instance scheduling (`WorkflowPool`, `MultiWorkflowPool`), and typed `api.ext.*` feature namespaces. Since v1.11 it also ships a local stdio MCP server (`npx -y comfyui-node`) with nine tools for coding agents. Success means a developer goes from install to a rendered image in minutes, and an agent user gets ComfyUI working in their agent with one command.

## Positioning

Two things a neighboring project cannot truthfully claim together: a fully typed client that tracks current ComfyUI server APIs (v1.12 targets ComfyUI v0.44: V3 `COMBO` schemas, the `/api/jobs` cancel endpoints that work whatever the job's state, Assets, userdata v2) and production orchestration (hash-based failover, per-host workflow variants), **plus** a bundled MCP server, in one package. It talks only to the ComfyUI URL the user gives it.

## Operating Context

- Users run their own ComfyUI (local GPU workstation, LAN box, or cluster). The SDK connects over HTTP and WebSocket.
- Agent users add the server with a one-liner (`claude mcp add comfyui -- npx -y comfyui-node --url … --workflow-dir …`) or a JSON/TOML config block.
- Workflows are API-format JSON exported from ComfyUI ("Save (API Format)"), optionally with `.sidecar.json` slot files.
- Evaluation happens on npm, GitHub, and the README; the site has to be at least as clear and as fast as the README.

## Capabilities and Constraints

- Real, current capabilities (v1.12.0): `Workflow` / `PromptBuilder`; `api.run()` jobs with `progress_pct`, `preview`, `preview_meta`; auto-randomized `seed: -1` and `noise_seed: -1`; `WorkflowPool` (health checks, profiling, timeouts, hash-based routing); `MultiWorkflowPool` (workflow affinity, `submitToVariants`); auth (basic, bearer, custom headers); the Jobs, Queue, History, Assets, Model, File/userdata v2, Node, and Misc feature namespaces; MCP tools `comfy_info`, `comfy_nodes`, `comfy_recipes`, `comfy_validate`, `comfy_workflows`, `comfy_generate`, `comfy_inspect`, `comfy_revise`, `comfy_job`.
- Requires Node.js >= 22. Works with Bun. MIT licensed.
- Terminology: "workflow" (API-format graph), "prompt" (the queued execution), "node", "output node", "pool", "affinity", "variant", "MCP tools".
- Existing long-form docs live in `docs/*.md` (getting started, workflow guide, PromptBuilder, WorkflowPool, hash routing, profiling, execution timeout, troubleshooting, migration, AI agent guide, and others). Some docs are internal design notes (`comfy-mcp-research.md`, `mcp-server-plan.md`); which ones are public is an open decision.

## Brand Commitments

- Name: `comfyui-node`, always lowercase in code form. README title is "ComfyUI SDK".
- No logo or visual identity exists yet.
- Upstream links point to `Comfy-Org/ComfyUI`.

## Evidence on Hand

- Real numbers from live testing against ComfyUI v0.44.0 (2026-11-10): 3,282 installed nodes parsed, 770 of their inputs V3 `COMBO`; 385 passing unit tests; type coverage 94.5%.
- Real MCP-produced renders in `test-output/mcp/` (`krea2_cat_girl.jpg`, `krea2_watchmaker.jpg`, `krea2_cat_crop.jpg`). The user asked for new imagery instead of these ("use your creativity to create new ones").
- No testimonials, adopters, download counts, or benchmarks are on hand. Do not invent them. npm and CI badges are live and may be shown.

## Product Principles

1. **Typed truth over magic.** Every claim on the site maps to a real API, type, or tool name the visitor can copy.
2. **Two front doors, one library.** Developers and agent users each get a direct path in; neither is a footnote to the other.
3. **Minutes to first image.** Install, connect, run, see output; the site should mirror that sequence.
4. **Tracks upstream.** Current ComfyUI compatibility is a feature to state plainly, with the version.

## Accessibility & Inclusion

No product-specific requirement established beyond WCAG 2.2 AA for the site.
