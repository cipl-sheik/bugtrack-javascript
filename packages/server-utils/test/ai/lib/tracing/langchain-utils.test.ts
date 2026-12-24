import { GEN_AI_CONVERSATION_ID, GEN_AI_RESPONSE_FINISH_REASONS } from '@bugtrack/conventions/attributes';
import { describe, expect, it, vi } from 'vitest';
import type { LangChainMessage } from '../../../../src/ai/langchain/types';
import {
  _INTERNAL_addLangChainCallbackHandler,
  _INTERNAL_mergeLangChainCallbackHandler,
  extractLlmResponseAttributes,
  getConversationIdFromMetadata,
  getConversationIdMetadataFromConfig,
  normalizeLangChainMessages,
} from '../../../../src/ai/langchain/utils';

describe('normalizeLangChainMessages', () => {
  it('normalizes messages with _getType()', () => {
    const messages = [
      {
        _getType: () => 'human',
        content: 'Hello',
      },
      {
        _getType: () => 'ai',
        content: 'Hi there!',
      },
    ] as unknown as LangChainMessage[];

    const result = normalizeLangChainMessages(messages);
    expect(result).toEqual([
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi there!' },
    ]);
  });

  it('normalizes messages with type property', () => {
    const messages: LangChainMessage[] = [
      { type: 'human', content: 'Hello' },
      { type: 'ai', content: 'Hi!' },
    ];

    const result = normalizeLangChainMessages(messages);
    expect(result).toEqual([
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi!' },
    ]);
  });

  it('normalizes messages with role property', () => {
    const messages: LangChainMessage[] = [
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi!' },
    ];

    const result = normalizeLangChainMessages(messages);
    expect(result).toEqual([
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi!' },
    ]);
  });

  it('normalizes serialized LangChain format', () => {
    const messages: LangChainMessage[] = [
      {
        lc: 1,
        id: ['langchain_core', 'messages', 'HumanMessage'],
        kwargs: { content: 'Hello from serialized' },
      },
    ];

    const result = normalizeLangChainMessages(messages);
    expect(result).toEqual([{ role: 'user', content: 'Hello from serialized' }]);
  });
});

describe('_INTERNAL_addLangChainCallbackHandler', () => {
  const bugtrackHandler = { name: 'BugTrackCallbackHandler' };
  const listener = { name: 'Listener' };

  it('appends even when the bugtrack handler is already present', () => {
    expect(_INTERNAL_addLangChainCallbackHandler([bugtrackHandler], listener)).toStrictEqual([bugtrackHandler, listener]);
    expect(_INTERNAL_addLangChainCallbackHandler(bugtrackHandler, listener)).toStrictEqual([bugtrackHandler, listener]);
    expect(_INTERNAL_addLangChainCallbackHandler(undefined, listener)).toStrictEqual([listener]);
  });

  it('adds to a copy of a callback manager that already holds the bugtrack handler', () => {
    const manager = {
      handlers: [bugtrackHandler] as unknown[],
      addHandler: vi.fn(function (this: { handlers: unknown[] }, handler: unknown) {
        this.handlers.push(handler);
      }),
      copy: vi.fn(() => ({ ...manager, handlers: [...manager.handlers] })),
    };

    const result = _INTERNAL_addLangChainCallbackHandler(manager, listener) as typeof manager;

    expect(result).not.toBe(manager);
    expect(manager.handlers).toEqual([bugtrackHandler]);
    expect(result.handlers).toEqual([bugtrackHandler, listener]);
    expect(result.addHandler).toHaveBeenCalledWith(listener, true);
  });
});

describe('_INTERNAL_mergeLangChainCallbackHandler', () => {
  const bugtrackHandler = { name: 'BugTrackCallbackHandler' };

  function makeFakeCallbackManager(existingHandlers: unknown[] = []) {
    const manager = {
      handlers: [...existingHandlers],
      inheritableHandlers: [...existingHandlers],
      addHandler: vi.fn(function (this: any, handler: unknown, inherit?: boolean) {
        this.handlers.push(handler);
        if (inherit !== false) {
          this.inheritableHandlers.push(handler);
        }
      }),
      copy: vi.fn(function (this: any) {
        return makeFakeCallbackManager(this.handlers);
      }),
    };
    return manager;
  }

  it('returns a fresh array when no existing callbacks are present', () => {
    expect(_INTERNAL_mergeLangChainCallbackHandler(undefined, bugtrackHandler)).toStrictEqual([bugtrackHandler]);
    expect(_INTERNAL_mergeLangChainCallbackHandler(null, bugtrackHandler)).toStrictEqual([bugtrackHandler]);
  });

  it('appends to an existing callbacks array', () => {
    const userA = { _user: 'A' };
    const userB = { _user: 'B' };
    expect(_INTERNAL_mergeLangChainCallbackHandler([userA, userB], bugtrackHandler)).toStrictEqual([
      userA,
      userB,
      bugtrackHandler,
    ]);
  });

  it('does not duplicate when the bugtrack handler is already in the array', () => {
    const userA = { _user: 'A' };
    const existing = [userA, bugtrackHandler];
    expect(_INTERNAL_mergeLangChainCallbackHandler(existing, bugtrackHandler)).toBe(existing);
  });

  it('preserves inheritable handlers when callbacks is a CallbackManager', () => {
    // Reproduces the LangGraph `streamMode: ['messages']` setup: a
    // CallbackManager carrying a StreamMessagesHandler is passed via
    // options.callbacks. Wrapping it as `[manager, bugtrackHandler]` would
    // drop the manager's inheritable children — instead we register
    // BugTrack on a copy and keep the existing handler chain intact.
    const streamMessagesHandler = { name: 'StreamMessagesHandler', lc_prefer_streaming: true };
    const manager = makeFakeCallbackManager([streamMessagesHandler]);
    const result = _INTERNAL_mergeLangChainCallbackHandler(manager, bugtrackHandler) as { handlers: unknown[] };
    expect(Array.isArray(result)).toBe(false);
    expect(result.handlers).toEqual([streamMessagesHandler, bugtrackHandler]);
  });

  it('copies the manager and registers BugTrack as an inheritable handler', () => {
    const manager = makeFakeCallbackManager([]);
    const result = _INTERNAL_mergeLangChainCallbackHandler(manager, bugtrackHandler) as {
      addHandler: ReturnType<typeof vi.fn>;
      inheritableHandlers: unknown[];
    };
    expect(manager.copy).toHaveBeenCalledTimes(1);
    expect(manager.handlers).toEqual([]);
    expect(result.addHandler).toHaveBeenCalledWith(bugtrackHandler, true);
    expect(result.inheritableHandlers).toEqual([bugtrackHandler]);
  });

  it('returns the manager unchanged without copying when it already contains the handler', () => {
    const manager = makeFakeCallbackManager([bugtrackHandler]);
    const result = _INTERNAL_mergeLangChainCallbackHandler(manager, bugtrackHandler);
    expect(result).toBe(manager);
    expect(manager.copy).not.toHaveBeenCalled();
    expect(manager.addHandler).not.toHaveBeenCalled();
  });

  it('wraps a lone callback object into an array with the bugtrack handler', () => {
    const opaque = { name: 'NotAManager' };
    expect(_INTERNAL_mergeLangChainCallbackHandler(opaque, bugtrackHandler)).toStrictEqual([opaque, bugtrackHandler]);
  });

  it('returns unchanged when the lone callback object is already a bugtrack handler', () => {
    const existing = { name: 'BugTrackCallbackHandler' };
    expect(_INTERNAL_mergeLangChainCallbackHandler(existing, bugtrackHandler)).toBe(existing);
  });
});

describe('getConversationIdFromMetadata', () => {
  it('reads thread_id', () => {
    expect(getConversationIdFromMetadata({ thread_id: 'thread-1' })).toEqual({
      [GEN_AI_CONVERSATION_ID]: 'thread-1',
    });
  });

  it('falls back to session_id, then sessionId', () => {
    expect(getConversationIdFromMetadata({ session_id: 'session-1' })).toEqual({
      [GEN_AI_CONVERSATION_ID]: 'session-1',
    });
    expect(getConversationIdFromMetadata({ sessionId: 'session-2' })).toEqual({
      [GEN_AI_CONVERSATION_ID]: 'session-2',
    });
  });

  it('prefers thread_id over the session keys', () => {
    expect(
      getConversationIdFromMetadata({ sessionId: 'session-1', session_id: 'session-2', thread_id: 'thread-1' }),
    ).toEqual({ [GEN_AI_CONVERSATION_ID]: 'thread-1' });
  });

  it('stringifies a numeric id', () => {
    expect(getConversationIdFromMetadata({ thread_id: 42 })).toEqual({ [GEN_AI_CONVERSATION_ID]: '42' });
  });

  it('ignores empty, non-primitive and missing values', () => {
    expect(getConversationIdFromMetadata({ thread_id: '' })).toEqual({});
    expect(getConversationIdFromMetadata({ thread_id: { id: 'x' } })).toEqual({});
    expect(getConversationIdFromMetadata({ thread_id: null })).toEqual({});
    expect(getConversationIdFromMetadata({ thread_id: NaN })).toEqual({});
    expect(getConversationIdFromMetadata({ thread_id: Infinity })).toEqual({});
    expect(getConversationIdFromMetadata({})).toEqual({});
    expect(getConversationIdFromMetadata(undefined)).toEqual({});
  });

  it('skips an empty thread_id and uses the next key', () => {
    expect(getConversationIdFromMetadata({ thread_id: '', sessionId: 'session-1' })).toEqual({
      [GEN_AI_CONVERSATION_ID]: 'session-1',
    });
  });
});

describe('getConversationIdMetadataFromConfig', () => {
  it('picks the first conversation id key out of configurable', () => {
    expect(
      getConversationIdMetadataFromConfig({
        configurable: { thread_id: 'thread-1', sessionId: 42, model: 'gpt-4o' },
      }),
    ).toEqual({ thread_id: 'thread-1' });
  });

  it('skips values that are not a valid id', () => {
    expect(
      getConversationIdMetadataFromConfig({ configurable: { thread_id: '', session_id: { id: 'x' }, sessionId: 42 } }),
    ).toEqual({ sessionId: 42 });
  });

  it('returns nothing without configurable', () => {
    expect(getConversationIdMetadataFromConfig({})).toEqual({});
  });
});

describe('extractLlmResponseAttributes finish reasons', () => {
  it('reads the finish reason from message response_metadata for the OpenAI Responses API', () => {
    const result = {
      generations: [
        [
          {
            text: 'hi',
            message: { response_metadata: { finish_reason: 'completed', normalized_finish_reason: 'stop' } },
          },
        ],
      ],
    };

    expect(extractLlmResponseAttributes(result, false)).toMatchObject({
      [GEN_AI_RESPONSE_FINISH_REASONS]: '["completed"]',
    });
  });

  it('prefers generationInfo over message response_metadata', () => {
    const result = {
      generations: [
        [
          {
            text: 'hi',
            generationInfo: { finish_reason: 'stop' },
            message: { response_metadata: { finish_reason: 'other' } },
          },
        ],
      ],
    };

    expect(extractLlmResponseAttributes(result, false)).toMatchObject({
      [GEN_AI_RESPONSE_FINISH_REASONS]: '["stop"]',
    });
  });
});
