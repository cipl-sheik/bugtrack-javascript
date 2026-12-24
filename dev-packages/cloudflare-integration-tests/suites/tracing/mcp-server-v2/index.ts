import * as BugTrack from '@bugtrack/cloudflare';
import { addFeedbackTool } from '@bugtrack/mcp';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

interface Env {
  BUGTRACK_DSN: string;
}

const mcpHandler = createMcpHandler(() => {
  const server = BugTrack.wrapMcpServerWithBugTrack(new McpServer({ name: 'mcp-server-v2', version: '2.0.0' }));

  server.registerTool('my-tool', { inputSchema: z.object({ message: z.string() }) }, async ({ message }) => ({
    content: [{ type: 'text' as const, text: `Tool my-tool: ${message}` }],
  }));
  addFeedbackTool(server);

  return server;
});

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
  }),
  {
    async fetch(request) {
      return mcpHandler.fetch(request);
    },
  } satisfies ExportedHandler<Env>,
);
