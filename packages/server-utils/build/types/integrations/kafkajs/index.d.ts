/**
 * Adds tracing for messages produced and consumed with KafkaJS (`kafkajs` >=2 <3). Sends inside a Kafka transaction are
 * traced, but the transaction itself isn't. Requires the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const kafkaIntegration: () => import("@bugtrack/core").Integration & {
    name: "Kafka";
};
//# sourceMappingURL=index.d.ts.map