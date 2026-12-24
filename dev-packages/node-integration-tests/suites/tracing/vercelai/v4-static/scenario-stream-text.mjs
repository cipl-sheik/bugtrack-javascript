import * as BugTrack from '@bugtrack/node';
import { streamText } from 'ai';
import { convertArrayToReadableStream, MockLanguageModelV1 } from 'ai/test';

async function run() {
  await BugTrack.startSpan({ op: 'function', name: 'main' }, async () => {
    const result = streamText({
      experimental_telemetry: { isEnabled: true, recordInputs: true, recordOutputs: true },
      model: new MockLanguageModelV1({
        doStream: async () => ({
          stream: convertArrayToReadableStream([
            { type: 'response-metadata', id: 'resp-1', modelId: 'mock-model-id' },
            { type: 'text-delta', textDelta: 'Stream ' },
            { type: 'text-delta', textDelta: 'response!' },
            {
              type: 'finish',
              finishReason: 'stop',
              usage: { promptTokens: 10, completionTokens: 20 },
            },
          ]),
          rawCall: { rawPrompt: null, rawSettings: {} },
        }),
      }),
      prompt: 'Stream me a response',
    });

    // streamText returns synchronously; drive the lazy stream to completion so the spans finish.
    for await (const _part of result.textStream) {
      void _part;
    }
  });
}

run();
