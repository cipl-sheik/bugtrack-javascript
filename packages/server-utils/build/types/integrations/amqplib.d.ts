/**
 * The default exchange has no name and binds every queue under a key equal to the queue's own name, so
 * a routing key used with it is the queue name. On a named exchange the routing key is per-message
 * (`order.created.12345`), so only the exchange is used.
 *
 * @see https://www.rabbitmq.com/docs/exchanges#default-exchange
 * @internal Exported for tests; every scenario publishes through `sendToQueue`.
 */
export declare function resolveDestination(exchange: string | undefined, routingKey: string | undefined): string | undefined;
/**
 * Adds tracing for messages published and consumed with RabbitMQ (`amqplib` >=0.5.5 <3). Requires the BugTrack runtime
 * hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const amqplibIntegration: () => import("@bugtrack/core").Integration & {
    name: "Amqplib";
};
//# sourceMappingURL=amqplib.d.ts.map