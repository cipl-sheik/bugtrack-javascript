/**
 * Adds tracing for Firestore operations (`@firebase/firestore` >=3 <5) and Cloud Functions for Firebase
 * (`firebase-functions` >=6 <7). Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const firebaseIntegration: () => import("@bugtrack/core").Integration & {
    name: "Firebase";
};
//# sourceMappingURL=index.d.ts.map