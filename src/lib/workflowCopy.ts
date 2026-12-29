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
import { readPngParameters, readPngTextChunks, readWorkflowRoot } from './comfy'
import { isRecord, toFiniteNumber } from './guards'

export type WorkflowCopyResult =
	| { status: typeof WORKFLOW_COPY_STATUS_OK; text: string }
	| { status: typeof WORKFLOW_COPY_STATUS_NO_WORKFLOW }

interface Bounds {
	minX: number
	minY: number
	maxX: number
	maxY: number
}

function readPair(value: unknown): [number, number] | null {
	if (!Array.isArray(value) || value.length < 2) return null
	const first = toFiniteNumber(value[0])
	const second = toFiniteNumber(value[1])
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
	const lastNodeId = toFiniteNumber(workflow.last_node_id)
	if (lastNodeId !== null) maxId = Math.max(maxId, lastNodeId)
	for (const node of nodes) {
		if (!isRecord(node)) continue
		const id = toFiniteNumber(node.id)
		if (id !== null) maxId = Math.max(maxId, id)
	}
	return Math.floor(maxId)
}

function readNextOrder(nodes: unknown[]): number {
	let maxOrder = -1
	for (const node of nodes) {
		if (!isRecord(node)) continue
		const order = toFiniteNumber(node.order)
		if (order !== null) maxOrder = Math.max(maxOrder, order)
	}
	return Math.floor(maxOrder) + 1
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
	return readWorkflowRoot(bytes) !== null
}

export function buildWorkflowCopy(bytes: Uint8Array): WorkflowCopyResult {
	const chunks = readPngTextChunks(bytes)
	const root = readWorkflowRoot(bytes)
	if (chunks === null || chunks.workflow === null || root === null) {
		return { status: WORKFLOW_COPY_STATUS_NO_WORKFLOW }
	}
	const workflowText = chunks.workflow

	const parsedParams = readPngParameters(bytes) ?? {}
	const prompt = parsedParams[COMFY_KEYS.prompt]
	const negative = parsedParams[COMFY_KEYS.negativePrompt]
	if (prompt === undefined && negative === undefined) {
		return { status: WORKFLOW_COPY_STATUS_OK, text: workflowText }
	}

	// The cached root is shared between reads, so clone it before injecting the note.
	const cloned = structuredClone(root)
	const nodes = cloned.nodes
	if (!Array.isArray(nodes)) {
		return { status: WORKFLOW_COPY_STATUS_NO_WORKFLOW }
	}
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
