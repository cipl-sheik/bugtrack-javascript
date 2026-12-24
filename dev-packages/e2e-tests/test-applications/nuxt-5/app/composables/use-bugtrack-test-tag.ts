// fixme: this needs to be imported from @bugtrack/core, not @bugtrack/nuxt in dev mode (because of import-in-the-middle error)
// This could also be a problem with the specific setup of the pnpm E2E test setup, because this could not be reproduced outside of the E2E test.
// Related to this: https://github.com/bugtrack/bugtrack-javascript/issues/15204#issuecomment-2948908130
import { setTag } from '@bugtrack/nuxt';

export default function useBugTrackTestTag(): void {
  setTag('test-tag', null);
}
