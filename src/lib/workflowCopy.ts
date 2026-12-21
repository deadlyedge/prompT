import {
	COMFY_KEYS,
	NOTE_NODE_GAP,
	NOTE_NODE_SIZE,
	NOTE_NODE_TITLE,
	NOTE_NODE_TYPE,
	NOTE_TEXT_NEGATIVE_PROMPT_PREFIX,
	NOTE_TEXT_NEWLINE,
	NOTE_TEXT_PROMPT_PREFIX,
	NOTE_TEXT_SECTION_SEPARATOR,
	WORKFLOW_COPY_STATUS_NO_WORKFLOW,
	WORKFLOW_COPY_STATUS_OK,
} from '../constants'
import { parseComfyParameters, readPngTextChunks } from './comfy'

export type WorkflowCopyResult =
	| { status: typeof WORKFLOW_COPY_STATUS_OK; text: string }
	| { status: typeof WORKFLOW_COPY_STATUS_NO_WORKFLOW }

interface Bounds {
	minX: number
	minY: number
	maxX: number
	maxY: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toNumber(value: unknown): number | null {
	if (typeof value === 'number' && Number.isFinite(value)) return value
	if (typeof value === 'string' && value.trim() !== '') {
		const parsed = Number(value)
		if (Number.isFinite(parsed)) return parsed
	}
	return null
}

function readPair(value: unknown): [number, number] | null {
	if (!Array.isArray(value) || value.length < 2) return null
	const first = toNumber(value[0])
	const second = toNumber(value[1])
	if (first === null || second === null) return null
	return [first, second]
}

function computeBounds(nodes: unknown[]): Bounds | null {
	let bounds: Bounds | null = null
	for (const node of nodes) {
		if (!isRecord(node)) continue
		const pos = readPair(node.pos)
		if (pos === null) continue
		const size = readPair(node.size) ?? [0, 0]
		const [x, y] = pos
		const [width, height] = size
		const left = Math.min(x, x + width)
		const top = Math.min(y, y + height)
		const right = Math.max(x, x + width)
		const bottom = Math.max(y, y + height)
		if (bounds === null) {
			bounds = { minX: left, minY: top, maxX: right, maxY: bottom }
		} else {
			bounds.minX = Math.min(bounds.minX, left)
			bounds.minY = Math.min(bounds.minY, top)
			bounds.maxX = Math.max(bounds.maxX, right)
			bounds.maxY = Math.max(bounds.maxY, bottom)
		}
	}
	return bounds
}

function readMaxNodeId(
	workflow: Record<string, unknown>,
	nodes: unknown[],
): number {
	let maxId = 0
	const lastNodeId = toNumber(workflow.last_node_id)
	if (lastNodeId !== null) maxId = Math.max(maxId, lastNodeId)
	for (const node of nodes) {
		if (!isRecord(node)) continue
		const id = toNumber(node.id)
		if (id !== null) maxId = Math.max(maxId, id)
	}
	return Math.floor(maxId)
}

function readNextOrder(nodes: unknown[]): number {
	let maxOrder = -1
	for (const node of nodes) {
		if (!isRecord(node)) continue
		const order = toNumber(node.order)
		if (order !== null) maxOrder = Math.max(maxOrder, order)
	}
	return Math.floor(maxOrder) + 1
}

function parseWorkflow(text: string): Record<string, unknown> | null {
	let parsed: unknown
	try {
		parsed = JSON.parse(text)
	} catch {
		return null
	}
	if (!isRecord(parsed) || !Array.isArray(parsed.nodes)) return null
	return parsed
}

function buildNoteText(
	prompt: string | undefined,
	negative: string | undefined,
): string {
	const sections: string[] = []
	if (prompt !== undefined) {
		sections.push(`${NOTE_TEXT_PROMPT_PREFIX}${NOTE_TEXT_NEWLINE}${prompt}`)
	}
	if (negative !== undefined) {
		sections.push(
			`${NOTE_TEXT_NEGATIVE_PROMPT_PREFIX}${NOTE_TEXT_NEWLINE}${negative}`,
		)
	}
	return sections.join(NOTE_TEXT_SECTION_SEPARATOR)
}

export function hasCopyableWorkflow(bytes: Uint8Array): boolean {
	const chunks = readPngTextChunks(bytes)
	return (
		chunks !== null &&
		chunks.workflow !== null &&
		parseWorkflow(chunks.workflow) !== null
	)
}

export function buildWorkflowCopy(bytes: Uint8Array): WorkflowCopyResult {
	const chunks = readPngTextChunks(bytes)
	if (chunks === null || chunks.workflow === null) {
		return { status: WORKFLOW_COPY_STATUS_NO_WORKFLOW }
	}
	const workflowText = chunks.workflow
	const root = parseWorkflow(workflowText)
	if (root === null) return { status: WORKFLOW_COPY_STATUS_NO_WORKFLOW }

	const parsedParams =
		chunks.parameters !== null ? parseComfyParameters(chunks.parameters) : {}
	const prompt = parsedParams[COMFY_KEYS.prompt]
	const negative = parsedParams[COMFY_KEYS.negativePrompt]
	if (prompt === undefined && negative === undefined) {
		return { status: WORKFLOW_COPY_STATUS_OK, text: workflowText }
	}

	const cloned: unknown = JSON.parse(JSON.stringify(root))
	if (!isRecord(cloned) || !Array.isArray(cloned.nodes)) {
		return { status: WORKFLOW_COPY_STATUS_NO_WORKFLOW }
	}
	const nodes = cloned.nodes
	const bounds = computeBounds(nodes)
	const position: [number, number] =
		bounds === null
			? [0, 0]
			: [Math.round(bounds.maxX + NOTE_NODE_GAP), Math.round(bounds.minY)]
	const newId = readMaxNodeId(cloned, nodes) + 1
	cloned.last_node_id = newId
	nodes.push({
		id: newId,
		type: NOTE_NODE_TYPE,
		pos: position,
		size: [...NOTE_NODE_SIZE],
		flags: {},
		order: readNextOrder(nodes),
		mode: 0,
		inputs: [],
		outputs: [],
		properties: {},
		title: NOTE_NODE_TITLE,
		widgets_values: [buildNoteText(prompt, negative)],
	})
	return { status: WORKFLOW_COPY_STATUS_OK, text: JSON.stringify(cloned) }
}
