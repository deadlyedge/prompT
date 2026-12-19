import {
	extractWorkflowTextFields,
	WORKFLOW_PARSE_KEY,
	type WorkflowFieldMeta,
} from './comfyWorkflow'
import type { ExifField } from './exif'

export const COMFY_FIELDS: ExifField[] = [
	{ key: 'ComfyPrompt', label: 'Prompt' },
	{ key: 'ComfyNegativePrompt', label: 'Negative Prompt' },
	{ key: 'ComfySteps', label: 'Steps' },
	{ key: 'ComfySampler', label: 'Sampler' },
	{ key: 'ComfySchedule', label: 'Schedule Type' },
	{ key: 'ComfyCfg', label: 'CFG Scale' },
	{ key: 'ComfySeed', label: 'Seed' },
	{ key: 'ComfySize', label: 'Size' },
	{ key: WORKFLOW_PARSE_KEY, label: 'Workflow Parse' },
]

export const COMFY_FIELD_KEYS: string[] = COMFY_FIELDS.map((field) => field.key)

const COMFY_FIELD_KEY_SET = new Set(COMFY_FIELD_KEYS)

export function isComfyField(key: string): boolean {
	return COMFY_FIELD_KEY_SET.has(key)
}

const utf8StrictDecoder = new TextDecoder('utf-8', { fatal: true })
const latin1Decoder = new TextDecoder('iso-8859-1')

// ComfyUI writes UTF-8 into tEXt chunks even though the PNG spec expects Latin-1.
function decodeText(bytes: Uint8Array): string | null {
	try {
		return utf8StrictDecoder.decode(bytes)
	} catch {
		try {
			return latin1Decoder.decode(bytes)
		} catch {
			return null
		}
	}
}

function normalizeChunkText(value: string | null): string | null {
	if (value === null) return null
	return value.replace(/^\uFEFF/, '').replace(/\0+$/, '')
}

function decodeITxt(chunk: Uint8Array, separator: number): string | null {
	const compressionFlagIndex = separator + 1
	if (compressionFlagIndex + 2 > chunk.length) return null
	if (chunk[compressionFlagIndex] !== 0) return null
	let position = compressionFlagIndex + 2
	const languageEnd = chunk.indexOf(0, position)
	if (languageEnd < 0) return null
	position = languageEnd + 1
	const translatedEnd = chunk.indexOf(0, position)
	if (translatedEnd < 0) return null
	return normalizeChunkText(decodeText(chunk.subarray(translatedEnd + 1)))
}

export interface PngTextChunks {
	parameters: string | null
	prompt: string | null
	workflow: string | null
}

export function readPngTextChunks(bytes: Uint8Array): PngTextChunks | null {
	if (bytes.length < 8) return null
	const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
	for (let i = 0; i < signature.length; i++) {
		if (bytes[i] !== signature[i]) return null
	}

	const chunks: PngTextChunks = {
		parameters: null,
		prompt: null,
		workflow: null,
	}
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
	let offset = 8
	while (offset + 12 <= bytes.length) {
		const length = view.getUint32(offset)
		const type = String.fromCharCode(
			bytes[offset + 4],
			bytes[offset + 5],
			bytes[offset + 6],
			bytes[offset + 7],
		)
		const dataStart = offset + 8
		const dataEnd = dataStart + length
		if (dataEnd + 4 > bytes.length) break
		if (type === 'tEXt' || type === 'iTXt') {
			const chunk = bytes.subarray(dataStart, dataEnd)
			const separator = chunk.indexOf(0)
			if (separator > 0) {
				const keyword = decodeText(chunk.subarray(0, separator))
				if (
					keyword === 'parameters' ||
					keyword === 'prompt' ||
					keyword === 'workflow'
				) {
					if (chunks[keyword] === null) {
						chunks[keyword] =
							type === 'tEXt'
								? normalizeChunkText(decodeText(chunk.subarray(separator + 1)))
								: decodeITxt(chunk, separator)
					}
				}
			}
		}
		if (type === 'IEND') break
		offset = dataEnd + 4
	}
	return chunks
}

export function parseComfyParameters(
	parameters: string,
): Record<string, string> {
	const normalized = parameters.replace(/\r\n/g, '\n')
	let body = normalized
	let paramLine = ''
	if (normalized.startsWith('Steps:')) {
		body = ''
		paramLine = normalized
	} else {
		const markerIndex = normalized.lastIndexOf('\nSteps:')
		if (markerIndex >= 0) {
			body = normalized.slice(0, markerIndex)
			paramLine = normalized.slice(markerIndex + 1)
		}
	}

	let prompt = body
	let negative = ''
	const negativeMarker = '\nNegative prompt:'
	const negativeIndex = body.indexOf(negativeMarker)
	if (negativeIndex >= 0) {
		prompt = body.slice(0, negativeIndex)
		negative = body.slice(negativeIndex + negativeMarker.length)
	} else if (body.startsWith('Negative prompt:')) {
		negative = body.slice('Negative prompt:'.length)
		prompt = ''
	}

	const values: Record<string, string> = {}
	if (paramLine !== '') {
		for (const part of paramLine.split(',')) {
			const colonIndex = part.indexOf(':')
			if (colonIndex <= 0) continue
			const key = part.slice(0, colonIndex).trim().toLowerCase()
			const value = part.slice(colonIndex + 1).trim()
			if (key !== '' && value !== '') values[key] = value
		}
	}

	const result: Record<string, string> = {}
	const promptText = prompt.trim()
	const negativeText = negative.trim()
	if (promptText !== '') result.ComfyPrompt = promptText
	if (negativeText !== '') result.ComfyNegativePrompt = negativeText
	const mapping: [string, string][] = [
		['steps', 'ComfySteps'],
		['sampler', 'ComfySampler'],
		['schedule type', 'ComfySchedule'],
		['cfg scale', 'ComfyCfg'],
		['seed', 'ComfySeed'],
		['size', 'ComfySize'],
	]
	for (const [sourceKey, fieldKey] of mapping) {
		const value = values[sourceKey]
		if (value !== undefined) result[fieldKey] = value
	}
	return result
}

export function readComfyMetadata(
	bytes: Uint8Array,
	keys: string[],
): Record<string, unknown> | null {
	const chunks = readPngTextChunks(bytes)
	if (chunks === null) return null
	const record: Record<string, unknown> = {}

	if (chunks.parameters !== null) {
		const parsed = parseComfyParameters(chunks.parameters)
		for (const key of keys) {
			const value = parsed[key]
			if (value !== undefined) record[key] = value
		}
	}

	if (keys.includes(WORKFLOW_PARSE_KEY)) {
		const workflowFields = extractWorkflowTextFields(
			chunks.workflow,
			chunks.prompt,
		)
		if (workflowFields.length > 0) {
			const meta: WorkflowFieldMeta[] = workflowFields.map(
				({ key, label }) => ({ key, label }),
			)
			record[WORKFLOW_PARSE_KEY] = meta
			for (const field of workflowFields) {
				record[field.key] = field.value
			}
		}
	}

	return Object.keys(record).length > 0 ? record : null
}
