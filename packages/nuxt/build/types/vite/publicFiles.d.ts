import type { Nuxt } from '@nuxt/schema';
import type { Nitro } from 'nitropack';
/** Returns the paths of the files Nitro serves from its public asset dirs, without the client build. */
export declare function getNitroPublicFilePaths(nitro: Nitro, nuxt: Nuxt): string[];
/** Returns the paths of the files in the `public/` dirs of all layers, which the Vite server serves. */
export declare function getLayerPublicFilePaths(nuxt: Nuxt): string[];
//# sourceMappingURL=publicFiles.d.ts.map