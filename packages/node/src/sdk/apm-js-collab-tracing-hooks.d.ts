declare module '@apm-js-collab/tracing-hooks' {
  import type { InstrumentationConfig } from '@bugtrack/server-utils';

  type PatchConfig = { instrumentations: InstrumentationConfig[] };

  /** Hooks require */
  export default class ModulePatch {
    public constructor(config: PatchConfig);
    public patch(): void;
  }
}
