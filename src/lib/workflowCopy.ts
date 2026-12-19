import { parseComfyParameters, readPngTextChunks } from './comfy'

export type WorkflowCopyResult =
	{ status: 'ok'; text: string } | { status: 'no-workflow' }

const NOTE_NODE_TITLE = 'Prompt'
const NOTE_NODE_SIZE: [number, number] = [560, 480]
const NOTE_NODE_GAP = 80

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
	if (prompt !== undefined) sections.push(`Prompt:\n${prompt}`)
	if (negative !== undefined) sections.push(`Negative Prompt:\n${negative}`)
	return sections.join('\n\n')
}

export function buildWorkflowCopy(bytes: Uint8Array): WorkflowCopyResult {
	const chunks = readPngTextChunks(bytes)
	if (chunks === null || chunks.workflow === null) {
		return { status: 'no-workflow' }
	}
	const workflowText = chunks.workflow
	const root = parseWorkflow(workflowText)
	if (root === null) return { status: 'no-workflow' }

	const parsedParams =
		chunks.parameters !== null ? parseComfyParameters(chunks.parameters) : {}
	const prompt = parsedParams.ComfyPrompt
	const negative = parsedParams.ComfyNegativePrompt
	if (prompt === undefined && negative === undefined) {
		return { status: 'ok', text: workflowText }
	}

	const cloned: unknown = JSON.parse(JSON.stringify(root))
	if (!isRecord(cloned) || !Array.isArray(cloned.nodes)) {
		return { status: 'no-workflow' }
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
		type: 'Note',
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
	return { status: 'ok', text: JSON.stringify(cloned) }
}
