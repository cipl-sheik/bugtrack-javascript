/**
 * Traces messages published and consumed with `amqplib`.
 *
 * @deprecated Use `amqplibIntegration` instead. This alias will be
 * removed in a future major.
 */
export declare const denoAmqplibIntegration: () => import("@bugtrack/core").Integration & {
    name: "Amqplib";
};
