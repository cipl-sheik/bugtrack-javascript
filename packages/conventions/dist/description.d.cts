import { S as SpanTemplates, T as TemplateAttributes } from './shared/conventions.C0WobO4A.cjs';

/**
 * The span description templates of each group of span operations, as defined in `model/description`.
 */
declare const SPAN_DESCRIPTION_TEMPLATES: readonly SpanTemplates[];
/**
 * Builds the span description of a span with operation `op` from its attributes, the same way Relay does.
 *
 * Returns `undefined` if there are no templates for `op`, or none of them can be filled from `attributes`.
 */
declare function getSpanDescription(op: string, attributes: TemplateAttributes): string | undefined;

export { SPAN_DESCRIPTION_TEMPLATES, SpanTemplates, TemplateAttributes, getSpanDescription };
