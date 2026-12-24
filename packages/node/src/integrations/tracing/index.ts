import type { Integration } from '@bugtrack/core';
import { getTracingIntegrations } from '@bugtrack/server-utils';

export function getAutoPerformanceIntegrations(): Integration[] {
  return getTracingIntegrations();
}
