/**
 * The span name or description templates of a group of span operations.
 */
interface SpanTemplates {
    /** The span operations the templates apply to. */
    readonly ops: readonly string[];
    /**
     * Templates in order of preference. `{{key}}` stands for the value of the attribute `key`.
     * A template without placeholders is a static fallback.
     */
    readonly templates: readonly string[];
}
/** Span attributes by attribute key. */
type TemplateAttributes = Readonly<Record<string, unknown>>;

export type { SpanTemplates as S, TemplateAttributes as T };
