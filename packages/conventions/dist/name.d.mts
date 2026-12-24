import { S as SpanTemplates, T as TemplateAttributes } from './shared/conventions.C0WobO4A.mjs';

/**
 * The span name templates of each group of span operations, as defined in `model/name`.
 */
declare const SPAN_NAME_TEMPLATES: readonly SpanTemplates[];
/**
 * Builds the span name of a span with operation `op` from its attributes, the same way Relay does.
 *
 * Returns `undefined` if there are no templates for `op`, or none of them can be filled from `attributes`.
 */
declare function getSpanName(op: string, attributes: TemplateAttributes): string | undefined;

export { SPAN_NAME_TEMPLATES, SpanTemplates, TemplateAttributes, getSpanName };
