import type { Mixins } from './tracing';
import type { Vue } from './types';
/**
 * Records the `Application Render` and root component mount spans by wrapping `app.mount()`, for
 * builds where the Options API is compiled out and `app.mixin()` is a silent no-op (Nuxt 5 default).
 *
 * Vue runs all `mounted` hooks before `mount()` returns, so the wrap covers the same window as the
 * mixin's root hooks. Late mounts extend the span only when mixins are used: they record render activity
 * from every component, while the `app.mount()` wrap only observes the root component.
 */
export declare function instrumentAppMountWithoutMixin(app: Vue, mixins: Mixins): void;
//# sourceMappingURL=rootInstrumentation.d.ts.map