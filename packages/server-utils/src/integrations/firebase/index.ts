import type { IntegrationFn } from '@bugtrack/core';
import { defineIntegration } from '@bugtrack/core';
import { firebaseModuleNames } from '../../orchestrion/config/firebase';
import { invokeOrchestrionInstrumentation } from '../../orchestrion/instrumentation';
import { instrumentFirebase } from './instrumentation';

const INTEGRATION_NAME = 'Firebase' as const;

const _firebaseIntegration = (() => {
  return {
    name: INTEGRATION_NAME,
    setup(client) {
      invokeOrchestrionInstrumentation(client, firebaseModuleNames, instrumentFirebase, []);
    },
  };
}) satisfies IntegrationFn;

/**
 * Adds tracing for Firestore operations (`@firebase/firestore` >=3 <5) and Cloud Functions for Firebase
 * (`firebase-functions` >=6 <7). Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export const firebaseIntegration = /* @__PURE__ */ defineIntegration(_firebaseIntegration);
