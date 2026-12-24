/**
 * @bugtrack/ember - Official BugTrack SDK for Ember.js
 *
 * @see {@link https://docs.bugtrack.io/platforms/javascript/guides/ember/ BugTrack Ember Documentation}
 */

// Re-export everything from @bugtrack/browser
export * from '@bugtrack/browser';

// BugTrack-specific utilities
export { init } from './init.ts';
export { instrumentRoutePerformance } from './utils/instrumentRoutePerformance.ts';
export { browserTracingIntegration, instrumentAppInstancePerformance } from './utils/browserTracingIntegration.ts';
