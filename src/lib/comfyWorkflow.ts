export const WORKFLOW_PARSE_KEY = 'ComfyWorkflow'

const WORKFLOW_FIELD_PREFIX = `${WORKFLOW_PARSE_KEY}:`

export interface WorkflowTextField {
	key: string
	label: string
	value: string
}

export interface WorkflowFieldMeta {
	key: string
	label: string
}

interface WidgetDescriptor {
	label: string | null
	type: string | null
	linked: boolean
}

interface SubgraphInfo {
	name: string
	nodes: unknown[]
}

interface RawField {
	nodeName: string
	nodeId: string
	widgetName: string
	label: string
	value: string
}

const IGNORED_NODE_TYPES = new Set([
	'MarkdownNote',
	'Note',
	'Reroute',
	'PrimitiveNode',
])

// Native nodes serialize their text widgets even when node.inputs carries no widget descriptor.
const KNOWN_TEXT_WIDGETS: Record<string, string[]> = {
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
const KNOWN_WIDGET_INDEX: Record<string, { index: number; name: string }[]> = {
	PrimitiveString: [{ index: 0, name: 'value' }],
	PrimitiveStringMultiline: [{ index: 0, name: 'value' }],
	CLIPTextEncode: [{ index: 0, name: 'text' }],
	StringFormat: [{ index: 0, name: 'f_string' }],
	StringConcatenate: [
		{ index: 0, name: 'string_a' },
		{ index: 1, name: 'string_b' },
	],
}

const API_TEXT_INPUT_NAMES = new Set([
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

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseJson(text: string | null): unknown {
	if (text === null) return null
	try {
		return JSON.parse(text)
	} catch {
		return null
	}
}

function looksLikeJson(value: string): boolean {
	const trimmed = value.trim()
	if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return false
	try {
		JSON.parse(trimmed)
		return true
	} catch {
		return false
	}
}

function readSubgraphs(
	root: Record<string, unknown>,
): Map<string, SubgraphInfo> {
	const subgraphs = new Map<string, SubgraphInfo>()
	const definitions = root.definitions
	if (!isRecord(definitions)) return subgraphs
	const list = definitions.subgraphs
	if (!Array.isArray(list)) return subgraphs
	for (const subgraph of list) {
		if (!isRecord(subgraph)) continue
		const id = subgraph.id
		if (typeof id !== 'string') continue
		const name = subgraph.name
		const nodes = subgraph.nodes
		subgraphs.set(id, {
			name: typeof name === 'string' && name.trim() !== '' ? name.trim() : id,
			nodes: Array.isArray(nodes) ? nodes : [],
		})
	}
	return subgraphs
}

function readNodeName(
	node: Record<string, unknown>,
	subgraphs: Map<string, SubgraphInfo>,
): string {
	const title = node.title
	if (typeof title === 'string' && title.trim() !== '') return title.trim()
	const type = node.type
	if (typeof type === 'string' && type.trim() !== '') {
		const subgraph = subgraphs.get(type)
		if (subgraph) return subgraph.name
		return type
	}
	return 'Node'
}

function readNodeId(node: Record<string, unknown>): string {
	const id = node.id
	if (typeof id === 'string') return id
	if (typeof id === 'number') return String(id)
	return ''
}

function extractNodeFields(
	node: unknown,
	subgraphs: Map<string, SubgraphInfo>,
): RawField[] {
	if (!isRecord(node)) return []
	const type = typeof node.type === 'string' ? node.type : ''
	if (IGNORED_NODE_TYPES.has(type)) return []
	const mode = node.mode
	if (mode === 2 || mode === 4) return []

	const nodeName = readNodeName(node, subgraphs)
	const nodeId = readNodeId(node)
	const fields: RawField[] = []
	const descriptors = new Map<string, WidgetDescriptor>()
	const linkedNames = new Set<string>()

	if (Array.isArray(node.inputs)) {
		for (const input of node.inputs) {
			if (!isRecord(input)) continue
			const inputName = typeof input.name === 'string' ? input.name : ''
			const linked = input.link !== null && input.link !== undefined
			if (inputName !== '' && linked) linkedNames.add(inputName)
			const widget = input.widget
			if (!isRecord(widget) || typeof widget.name !== 'string') continue
			const label = input.label
			const inputType = input.type
			descriptors.set(widget.name, {
				label:
					typeof label === 'string' && label.trim() !== ''
						? label.trim()
						: null,
				type: typeof inputType === 'string' ? inputType : null,
				linked,
			})
		}
	}

	const pushField = (
		widgetName: string,
		label: string,
		value: string,
	): void => {
		fields.push({ nodeName, nodeId, widgetName, label, value })
	}

	if (isRecord(node.widgets_values_named)) {
		for (const [widgetName, rawValue] of Object.entries(
			node.widgets_values_named,
		)) {
			if (typeof rawValue !== 'string') continue
			const trimmed = rawValue.trim()
			if (trimmed === '' || looksLikeJson(trimmed)) continue
			const descriptor = descriptors.get(widgetName)
			if (descriptor) {
				if (descriptor.linked) continue
				if (descriptor.type !== 'STRING') continue
				pushField(widgetName, descriptor.label ?? widgetName, rawValue)
				continue
			}
			if (linkedNames.has(widgetName)) continue
			const known = KNOWN_TEXT_WIDGETS[type]
			if (known?.includes(widgetName)) {
				pushField(widgetName, widgetName, rawValue)
			}
		}
		return fields
	}

	const values = node.widgets_values
	const indexMap = KNOWN_WIDGET_INDEX[type]
	if (!Array.isArray(values) || !indexMap) return fields
	for (const entry of indexMap) {
		if (linkedNames.has(entry.name)) continue
		const rawValue = values[entry.index]
		if (typeof rawValue !== 'string') continue
		const trimmed = rawValue.trim()
		if (trimmed === '' || looksLikeJson(trimmed)) continue
		pushField(entry.name, entry.name, rawValue)
	}
	return fields
}

function extractFromWorkflow(root: unknown): RawField[] {
	if (!isRecord(root)) return []
	const subgraphs = readSubgraphs(root)
	const fields: RawField[] = []
	if (Array.isArray(root.nodes)) {
		for (const node of root.nodes) {
			fields.push(...extractNodeFields(node, subgraphs))
		}
	}
	for (const subgraph of subgraphs.values()) {
		for (const node of subgraph.nodes) {
			fields.push(...extractNodeFields(node, subgraphs))
		}
	}
	return fields
}

function extractFromApiPrompt(root: unknown): RawField[] {
	if (!isRecord(root)) return []
	const fields: RawField[] = []
	for (const [nodeId, node] of Object.entries(root)) {
		if (!isRecord(node)) continue
		const classType = typeof node.class_type === 'string' ? node.class_type : ''
		const inputs = node.inputs
		if (classType === '' || !isRecord(inputs)) continue
		for (const [inputName, rawValue] of Object.entries(inputs)) {
			if (!API_TEXT_INPUT_NAMES.has(inputName)) continue
			if (typeof rawValue !== 'string') continue
			const trimmed = rawValue.trim()
			if (trimmed === '' || looksLikeJson(trimmed)) continue
			fields.push({
				nodeName: classType,
				nodeId,
				widgetName: inputName,
				label: inputName,
				value: rawValue,
			})
		}
	}
	return fields
}

function finalizeFields(raw: RawField[]): WorkflowTextField[] {
	const countByNode = new Map<string, number>()
	for (const item of raw) {
		const nodeKey = `${item.nodeName}\u0000${item.nodeId}`
		countByNode.set(nodeKey, (countByNode.get(nodeKey) ?? 0) + 1)
	}

	const seen = new Set<string>()
	const result: WorkflowTextField[] = []
	for (const item of raw) {
		const nodeKey = `${item.nodeName}\u0000${item.nodeId}`
		const multipleTextInputs = (countByNode.get(nodeKey) ?? 0) > 1
		const baseLabel = multipleTextInputs
			? `${item.nodeName} · ${item.label}`
			: item.nodeName
		const label =
			item.nodeId !== '' ? `${baseLabel} #${item.nodeId}` : baseLabel
		const dedupeKey = `${label}\u0000${item.value}`
		if (seen.has(dedupeKey)) continue
		seen.add(dedupeKey)
		result.push({
			key: `${WORKFLOW_FIELD_PREFIX}${result.length}`,
			label,
			value: item.value,
		})
	}
	return result
}

export function extractWorkflowTextFields(
	workflow: string | null,
	prompt: string | null,
): WorkflowTextField[] {
	const workflowRoot = parseJson(workflow)
	if (workflowRoot !== null) {
		const fields = finalizeFields(extractFromWorkflow(workflowRoot))
		if (fields.length > 0) return fields
	}
	const promptRoot = parseJson(prompt)
	if (promptRoot !== null) {
		return finalizeFields(extractFromApiPrompt(promptRoot))
	}
	return []
}
