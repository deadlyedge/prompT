import { WORKFLOW_PARSE_KEY } from './fields'

// ComfyUI workflow graph parsing
export const WORKFLOW_FIELD_PREFIX = `${WORKFLOW_PARSE_KEY}:`
export const WORKFLOW_KEY_SEPARATOR = '\u0000'
export const WORKFLOW_LABEL_INPUT_SEPARATOR = ' · '
export const WORKFLOW_LABEL_NODE_ID_PREFIX = ' #'
export const WORKFLOW_FALLBACK_NODE_NAME = 'Node'
export const WORKFLOW_STRING_TYPE = 'STRING'

export const WORKFLOW_IGNORED_NODE_TYPES: ReadonlySet<string> = new Set([
	'MarkdownNote',
	'Note',
	'Reroute',
	'PrimitiveNode',
])

export const WORKFLOW_IGNORED_NODE_MODES: ReadonlySet<number> = new Set([2, 4])

// Native nodes serialize their text widgets even when node.inputs carries no widget descriptor.
export const KNOWN_TEXT_WIDGETS: Readonly<Record<string, readonly string[]>> = {
	PrimitiveString: ['value'],
	PrimitiveStringMultiline: ['value'],
	CLIPTextEncode: ['text'],
	CLIPTextEncodeSDXL: ['text_g', 'text_l'],
	CLIPTextEncodeFlux: ['clip_l', 't5xxl'],
	TextEncodeSDXL: ['text_g', 'text_l'],
	TextEncodeFlux: ['clip_l', 't5xxl'],
	TextEncodeQwenImageEdit: ['prompt'],
	TextEncodeQwenImageEditPlus: ['prompt'],
	StringFormat: ['f_string'],
	StringConcatenate: ['string_a', 'string_b'],
	TextGenerateV2: ['prompt'],
}

// Older frontends only serialize widgets_values positionally; map the common text nodes best-effort.
export const KNOWN_WIDGET_INDEX: Readonly<
	Record<string, readonly { readonly index: number; readonly name: string }[]>
> = {
	PrimitiveString: [{ index: 0, name: 'value' }],
	PrimitiveStringMultiline: [{ index: 0, name: 'value' }],
	CLIPTextEncode: [{ index: 0, name: 'text' }],
	StringFormat: [{ index: 0, name: 'f_string' }],
	StringConcatenate: [
		{ index: 0, name: 'string_a' },
		{ index: 1, name: 'string_b' },
	],
}

export const API_TEXT_INPUT_NAMES: ReadonlySet<string> = new Set([
	'value',
	'text',
	'text_g',
	'text_l',
	'prompt',
	'negative_prompt',
	'f_string',
	'string_a',
	'string_b',
	'clip_l',
	't5xxl',
])

// Workflow copy payload
export const WORKFLOW_COPY_STATUS_OK = 'ok'
export const WORKFLOW_COPY_STATUS_NO_WORKFLOW = 'no-workflow'
export const NOTE_NODE_TYPE = 'Note'
export const NOTE_NODE_TITLE = 'Prompt'
export const NOTE_NODE_SIZE: readonly [number, number] = [560, 480]
export const NOTE_NODE_GAP = 80
export const NOTE_TEXT_PROMPT_PREFIX = 'Prompt:'
export const NOTE_TEXT_NEGATIVE_PROMPT_PREFIX = 'Negative Prompt:'
export const NOTE_TEXT_NEWLINE = '\n'
export const NOTE_TEXT_SECTION_SEPARATOR = '\n\n'
