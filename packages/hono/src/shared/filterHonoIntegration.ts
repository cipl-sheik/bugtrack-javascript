import type { Integration } from '@bugtrack/core';

export const filterHonoIntegration = (integration: Integration): boolean => integration.name !== 'Hono';
