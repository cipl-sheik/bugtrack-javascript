import { defineHandler } from 'nitro/h3';

export default defineHandler(() => {
  const orchestrion = (globalThis as { __BUGTRACK_ORCHESTRION__?: { runtime?: string[] } }).__BUGTRACK_ORCHESTRION__;
  return { runtimeInjection: Array.isArray(orchestrion?.runtime) };
});
