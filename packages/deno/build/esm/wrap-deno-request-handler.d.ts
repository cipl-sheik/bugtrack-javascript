import type { Client } from '@bugtrack/core';
import type { ServerRequestOptions } from '@bugtrack/core/server';
export type RequestHandlerWrapperOptions<Addr extends Deno.Addr> = {
    request: Request;
    info: Deno.ServeHandlerInfo<Addr>;
    serveOptions?: Deno.ServeOptions<Addr>;
    /** Reads the incoming request options from the client's `denoServeIntegration`. */
    getRequestOptions: (client: Client) => ServerRequestOptions<Request, Response> | undefined;
};
export declare const wrapDenoRequestHandler: <Addr extends Deno.Addr = Deno.Addr>(wrapperOptions: RequestHandlerWrapperOptions<Addr>, handler: () => Promise<Response> | Response) => Response | Promise<Response>;
