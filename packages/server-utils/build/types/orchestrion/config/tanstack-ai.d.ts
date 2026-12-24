export declare const tanstackAiConfig: ({
    channelName: string;
    module: {
        name: string;
        versionRange: string;
        filePath: string;
    };
    functionQuery: {
        functionName: string;
        kind: "Sync";
    };
} | {
    channelName: string;
    module: {
        name: string;
        versionRange: string;
        filePath: string;
    };
    functionQuery: {
        functionName: string;
        kind: "Async";
    };
})[];
export declare const tanstackAiModuleNames: string[];
export declare const tanstackAiChannels: {
    readonly TANSTACK_AI_CHAT: 'orchestrion:@tanstack/ai:chat';
    readonly TANSTACK_AI_EMBED: 'orchestrion:@tanstack/ai:embed';
    readonly TANSTACK_AI_DECIDE: 'orchestrion:@tanstack/ai:decide';
    readonly TANSTACK_AI_SUMMARIZE: 'orchestrion:@tanstack/ai:summarize';
    readonly TANSTACK_AI_SUMMARIZE_STREAM: 'orchestrion:@tanstack/ai:summarizeStream';
    readonly TANSTACK_AI_GENERATE_IMAGE: 'orchestrion:@tanstack/ai:generateImage';
    readonly TANSTACK_AI_GENERATE_SPEECH: 'orchestrion:@tanstack/ai:generateSpeech';
    readonly TANSTACK_AI_GENERATE_TRANSCRIPTION: 'orchestrion:@tanstack/ai:generateTranscription';
    readonly TANSTACK_AI_GENERATE_AUDIO: 'orchestrion:@tanstack/ai:generateAudio';
};
//# sourceMappingURL=tanstack-ai.d.ts.map