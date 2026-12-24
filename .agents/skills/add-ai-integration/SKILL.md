---
name: add-ai-integration
description: Add a new AI provider integration to the BugTrack JavaScript SDK. Use when contributing a new AI instrumentation (OpenAI, Anthropic, Vercel AI, LangChain, etc.) or modifying an existing one.
argument-hint: <provider-name>
---

# Adding a New AI Integration

Use the BugTrack [gen-AI attributes](https://conventions.bugtrack.dev/attributes/gen_ai/) and [span ops](https://conventions.bugtrack.dev/ops/#gen_ai) as the authoritative conventions.

See [RFC 0153](https://github.com/bugtrack/rfcs/blob/main/text/0153-decoupling-bugtracks-generative-ai-conventions-from-open-telemetry.md) for BugTrack's intentional differences from OpenTelemetry's gen-AI conventions.

Prefer native instrumentation interfaces where available:

1. Diagnostics channels — `integrations/vercel-ai/vercel-ai-dc-subscriber.ts`
2. Other native interfaces, such as callback hooks (`ai/langchain/`) or exporters (`ai/mastra/`).
3. Otherwise, inject channels with Orchestrion — see OpenAI, Anthropic, and Google GenAI in `integrations/` and `orchestrion/config/`.

All example paths are relative to `packages/server-utils/src/`.

When in doubt, follow the pattern of the most similar existing integration.
