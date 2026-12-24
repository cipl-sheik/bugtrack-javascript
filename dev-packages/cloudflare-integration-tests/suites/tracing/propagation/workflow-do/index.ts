import * as BugTrack from '@bugtrack/cloudflare';
import { DurableObject, WorkflowEntrypoint } from 'cloudflare:workers';
import type { WorkflowEvent, WorkflowStep } from 'cloudflare:workers';

interface Env {
  BUGTRACK_DSN: string;
  MY_DURABLE_OBJECT: DurableObjectNamespace;
  MY_WORKFLOW: Workflow;
}

class MyDurableObjectBase extends DurableObject<Env> {
  async fetch(_request: Request) {
    return new Response('DO is fine');
  }
}

export const MyDurableObject = BugTrack.instrumentDurableObjectWithBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
  }),
  MyDurableObjectBase,
);

class MyWorkflowBase extends WorkflowEntrypoint<Env> {
  async run(_event: WorkflowEvent<unknown>, step: WorkflowStep): Promise<void> {
    await step.do('workflow-env-test', async () => {
      const id = this.env.MY_DURABLE_OBJECT.idFromName('workflow-test');
      const stub = this.env.MY_DURABLE_OBJECT.get(id);
      const response = await stub.fetch(new Request('http://fake-host/workflow-test'));
      return response.text();
    });
  }
}

export const MyWorkflow = BugTrack.instrumentWorkflowWithBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
    // The workflow is itself a caller: `run` reaches the Durable Object through `this.env`.
    rpcTracePropagationBindings: ['MY_DURABLE_OBJECT'],
  }),
  MyWorkflowBase,
);

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
    rpcTracePropagationBindings: ['MY_WORKFLOW'],
  }),
  {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.pathname === '/workflow/trigger') {
        const instance = await env.MY_WORKFLOW.create();
        // Poll until workflow completes (or timeout after 15s)
        for (let i = 0; i < 15; i++) {
          try {
            const s = await instance.status();
            if (s.status === 'complete' || s.status === 'errored') {
              return new Response(JSON.stringify({ id: instance.id, ...s }), {
                headers: { 'content-type': 'application/json' },
              });
            }
          } catch {
            // status() may not be available in local dev
          }
          await new Promise(r => setTimeout(r, 1000));
        }
        return new Response(JSON.stringify({ id: instance.id, status: 'timeout' }), {
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response('Hello World!');
    },
  } satisfies ExportedHandler<Env>,
);
