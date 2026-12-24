import * as BugTrack from '@bugtrack/node';
import { generateText } from 'ai';
import { MockLanguageModelV1 } from 'ai/test';

BugTrack.setConversationId('conv-a');

async function run() {
  await BugTrack.startSpan({ op: 'function', name: 'main' }, async () => {
    await generateText({
      experimental_telemetry: { isEnabled: true },
      model: new MockLanguageModelV1({
        doGenerate: async () => ({
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: 'stop',
          usage: { promptTokens: 10, completionTokens: 20 },
          text: 'Hello!',
          providerMetadata: {
            openai: { responseId: 'resp_should_not_overwrite' },
          },
        }),
      }),
      prompt: 'Say hello',
    });
  });
}

run();
