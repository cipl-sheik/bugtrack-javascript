import { captureFeedback, getClient } from '@bugtrack/core';
import { wrapMcpServerWithBugTrack } from '@bugtrack/core/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addFeedbackTool } from '../../src/feedback/addFeedbackTool';
import type { FeedbackToolDefinition } from '../../src/feedback/createFeedbackTool';
import { feedbackHint, feedbackInputSchema, withFeedbackHint } from '../../src/feedback/captureFeedback';

vi.mock('@bugtrack/core', async importOriginal => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, captureFeedback: vi.fn(() => 'event-id'), getClient: vi.fn() };
});

vi.mock('@bugtrack/core/server', () => ({ wrapMcpServerWithBugTrack: vi.fn((server: object) => server) }));

// Like an MCP SDK `McpServer`: `registerTool` stores the tool in `_registeredTools`.
function createServer() {
  const _registeredTools: Record<string, object> = {};
  const registerTool = vi.fn(
    (name: string, _config: unknown, _handler: FeedbackToolDefinition['handler']) => (_registeredTools[name] = {}),
  );

  return { _registeredTools, registerTool };
}

const report = {
  task: 'find slow endpoints',
  kind: 'missing',
  impact: 'blocked',
  description: 'No p95 tool.',
} as const;

describe('addFeedbackTool', () => {
  beforeEach(() => {
    vi.mocked(getClient).mockReturnValue({
      getDsn: () => ({}),
      getDataCollectionOptions: () => ({ userInfo: true }),
    } as unknown as ReturnType<typeof getClient>);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('wraps the server with wrapMcpServerWithBugTrack before it registers the tool', () => {
    const server = createServer();
    const { registerTool } = server;

    addFeedbackTool(server);

    expect(wrapMcpServerWithBugTrack).toHaveBeenCalledWith(server);
    expect(vi.mocked(wrapMcpServerWithBugTrack).mock.invocationCallOrder[0]).toBeLessThan(
      registerTool.mock.invocationCallOrder[0]!,
    );
  });

  it('skips its tool when wrapping registered one with the same name, as mcpFeedbackIntegration does', () => {
    const server = createServer();
    const { registerTool } = server;
    vi.mocked(wrapMcpServerWithBugTrack).mockImplementationOnce(wrapped => {
      registerTool('submit_feedback', {}, () => ({ isError: true, content: [] }));

      return wrapped;
    });

    addFeedbackTool(server, { serverName: 'Acme' });

    expect(registerTool).toHaveBeenCalledOnce();
  });

  it('registers the tool with registerTool and sends reports', () => {
    const server = { ...createServer(), server: { getClientVersion: () => ({ name: 'cursor' }) } };
    const { registerTool } = server;

    addFeedbackTool(server, { serverName: 'Acme' });

    expect(registerTool).toHaveBeenCalledWith(
      'submit_feedback',
      expect.objectContaining({
        description: expect.stringContaining('the Acme server'),
        inputSchema: feedbackInputSchema,
      }),
      expect.any(Function),
    );

    const handler = registerTool.mock.lastCall![2];
    expect(handler(report)).toEqual({
      content: [{ type: 'text', text: 'Feedback sent (ID event-id).' }],
      structuredContent: { feedbackId: 'event-id' },
    });
    expect(captureFeedback).toHaveBeenCalledWith(expect.objectContaining({ name: 'MCP agent (cursor)' }));
  });

  it.each([
    ['title', { name: 'acme', title: 'Acme MCP' }, 'the Acme MCP server'],
    ['name', { name: 'acme' }, 'the acme server'],
  ])("defaults serverName to the server's %s", (_, serverInfo, description) => {
    const server = { ...createServer(), server: { _serverInfo: serverInfo } };
    const { registerTool } = server;

    addFeedbackTool(server);

    expect(registerTool).toHaveBeenCalledWith(
      'submit_feedback',
      expect.objectContaining({ description: expect.stringContaining(description) }),
      expect.any(Function),
    );
  });

  it('withFeedbackHint uses the tool from the last addFeedbackTool call', () => {
    addFeedbackTool(createServer(), { serverName: 'Acme' });
    addFeedbackTool(createServer(), { name: 'submit_feedback_to_orders', serverName: 'Orders' });
    const result = { content: [{ type: 'text', text: '[]' }], structuredContent: { orders: [] } };

    expect(withFeedbackHint(result, 'If this stays empty after you broaden the query')).toEqual({
      content: [
        { type: 'text', text: '[]' },
        {
          type: 'text',
          text: 'If this stays empty after you broaden the query, report it to the Orders team with `submit_feedback_to_orders`.',
        },
      ],
      structuredContent: { orders: [] },
    });
  });

  it('withFeedbackHint returns the result unchanged before a tool is registered or while BugTrack has no client', async () => {
    const result = { content: [{ type: 'text', text: '[]' }] };
    vi.resetModules();
    const fresh = {
      ...(await import('../../src/feedback/addFeedbackTool')),
      ...(await import('../../src/feedback/captureFeedback')),
    };

    expect(fresh.withFeedbackHint(result)).toBe(result);

    fresh.addFeedbackTool({});
    expect(fresh.withFeedbackHint(result)).toBe(result);

    fresh.addFeedbackTool(createServer());
    vi.mocked(getClient).mockReturnValue(undefined);
    expect(fresh.withFeedbackHint(result)).toBe(result);
  });

  it('feedbackHint defaults to the tool from the last addFeedbackTool call', () => {
    addFeedbackTool(createServer(), { name: 'submit_feedback_to_orders', serverName: 'Orders' });

    expect(feedbackHint('If retrying does not help')).toBe(
      'If retrying does not help, report it to the Orders team with `submit_feedback_to_orders`.',
    );
  });

  it('does not register the tool on servers without registerTool', () => {
    const tool = vi.fn();

    addFeedbackTool({ tool });

    expect(tool).not.toHaveBeenCalled();
  });

  it('does not call a registerTool that is not the MCP SDK one', () => {
    // Like @rekog/mcp-nest: `registerTool(definition)` takes one object, so our arguments would add a nameless tool.
    const registerTool = vi.fn();

    addFeedbackTool({ registerTool });

    expect(registerTool).not.toHaveBeenCalled();
  });

  it('returns a tool error for filler reports', () => {
    const server = createServer();
    const { registerTool } = server;
    addFeedbackTool(server);

    const handler = registerTool.mock.lastCall![2];
    expect(handler({ ...report, description: 'N/A' })).toEqual({
      isError: true,
      content: [{ type: 'text', text: expect.stringContaining('`description` is a placeholder') }],
    });
    expect(captureFeedback).not.toHaveBeenCalled();
  });

  // On Cloudflare the client only exists inside a request, so the tool can be added before it.
  it('registers the tool before BugTrack has a client and sends reports once it has one', () => {
    const client = getClient();
    vi.mocked(getClient).mockReturnValue(undefined);
    const server = createServer();
    const { registerTool } = server;

    addFeedbackTool(server);
    const handler = registerTool.mock.lastCall![2];

    expect(handler(report)).toEqual({
      isError: true,
      content: [{ type: 'text', text: "Feedback isn't available on this server." }],
    });
    expect(captureFeedback).not.toHaveBeenCalled();

    vi.mocked(getClient).mockReturnValue(client);

    expect(handler(report)).toEqual({
      content: [{ type: 'text', text: 'Feedback sent (ID event-id).' }],
      structuredContent: { feedbackId: 'event-id' },
    });
    expect(captureFeedback).toHaveBeenCalledTimes(1);
  });
});
