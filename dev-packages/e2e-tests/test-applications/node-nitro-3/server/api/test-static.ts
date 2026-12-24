import { defineHandler } from 'nitro/h3';

// SOURCEMAP_MARKER_SERVER: the source maps that `bugtrackVitePlugin` uploads must carry this file's source.
export default defineHandler(() => {
  return { status: 'ok' };
});
