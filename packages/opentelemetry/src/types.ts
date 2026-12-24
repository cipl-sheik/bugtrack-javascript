import type { Scope } from '@bugtrack/core';

export interface CurrentScopes {
  scope: Scope;
  isolationScope: Scope;
}
