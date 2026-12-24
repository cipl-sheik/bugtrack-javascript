import { createWorkerGlobalSetup } from '@bugtrack-internal/test-utils/cloudflare';

export default createWorkerGlobalSetup({ workerPrefix: 'e2e-send-to-bugtrack' });
