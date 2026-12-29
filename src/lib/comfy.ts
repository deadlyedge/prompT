import {
	COMFY_KEYS,
	COMFY_MODEL_INFO_FIELD_KEYS,
	COMFY_NEGATIVE_PROMPT_PREFIX,
	COMFY_PARAMETER_CRLF,
	COMFY_PARAMETER_FIELD_MAP,
	COMFY_PARAMETER_KEY_VALUE_SEPARATOR,
	COMFY_PARAMETER_LF,
	COMFY_PARAMETER_SEPARATOR,
	COMFY_STEPS_PREFIX,
	PNG_CHUNK_CRC_SIZE,
	PNG_CHUNK_DATA_OFFSET,
	PNG_CHUNK_HEADER_SIZE,
	PNG_CHUNK_IEND,
	PNG_CHUNK_ITXT,
	PNG_CHUNK_TEXT,
	PNG_CHUNK_TYPE_LENGTH,
	PNG_CHUNK_TYPE_OFFSET,
	PNG_ITXT_COMPRESSION_HEADER_SIZE,
	PNG_SIGNATURE,
	PNG_TEXT_KEY_PARAMETERS,
	PNG_TEXT_KEY_PROMPT,
	PNG_TEXT_KEY_WORKFLOW,
	PNG_TEXT_SEPARATOR,
	TEXT_ENCODING_LATIN1,
	TEXT_ENCODING_UTF8,
	TRAILING_NULL_PATTERN,
	UTF8_BOM_PATTERN,
	WORKFLOW_PARSE_KEY,
} from '../constants'
import {
	extractWorkflowTextFieldsFromRoot,
	type WorkflowFieldMeta,
} from './comfyWorkflow'
import { isRecord } from './guards'
import { parseModelInfo } from './modelInfo'

const utf8StrictDecoder = new TextDecoder(TEXT_ENCODING_UTF8, { fatal: true })
const latin1Decoder = new TextDecoder(TEXT_ENCODING_LATIN1)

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
	return value.replace(UTF8_BOM_PATTERN, '').replace(TRAILING_NULL_PATTERN, '')
}

function decodeITxt(chunk: Uint8Array, separator: number): string | null {
	const compressionFlagIndex = separator + 1
	if (compressionFlagIndex + PNG_ITXT_COMPRESSION_HEADER_SIZE > chunk.length) {
		return null
	}
	if (chunk[compressionFlagIndex] !== PNG_TEXT_SEPARATOR) return null
	let position = compressionFlagIndex + PNG_ITXT_COMPRESSION_HEADER_SIZE
	const languageEnd = chunk.indexOf(PNG_TEXT_SEPARATOR, position)
	if (languageEnd < 0) return null
	position = languageEnd + 1
	const translatedEnd = chunk.indexOf(PNG_TEXT_SEPARATOR, position)
	if (translatedEnd < 0) return null
	return normalizeChunkText(decodeText(chunk.subarray(translatedEnd + 1)))
}

export interface PngTextChunks {
	parameters: string | null
	prompt: string | null
	workflow: string | null
}

const pngTextChunkCache = new WeakMap<Uint8Array, PngTextChunks | null>()

export function readPngTextChunks(bytes: Uint8Array): PngTextChunks | null {
	const cached = pngTextChunkCache.get(bytes)
	if (cached !== undefined) return cached
	const chunks = parsePngTextChunks(bytes)
	pngTextChunkCache.set(bytes, chunks)
	return chunks
}

const workflowRootCache = new WeakMap<
	Uint8Array,
	Record<string, unknown> | null
>()
const pngParametersCache = new WeakMap<
	Uint8Array,
	Record<string, string> | null
>()

function parseWorkflowRoot(text: string): Record<string, unknown> | null {
	try {
		const parsed: unknown = JSON.parse(text)
		if (!isRecord(parsed) || !Array.isArray(parsed.nodes)) return null
		return parsed
	} catch {
		return null
	}
}

// Parsed UI workflow root shared by metadata display, copy-row visibility, and
// workflow copy. Null means the image has no valid UI workflow.
export function readWorkflowRoot(
	bytes: Uint8Array,
): Record<string, unknown> | null {
	const cached = workflowRootCache.get(bytes)
	if (cached !== undefined) return cached
	const chunks = readPngTextChunks(bytes)
	const root =
		chunks !== null && chunks.workflow !== null
			? parseWorkflowRoot(chunks.workflow)
			: null
	workflowRootCache.set(bytes, root)
	return root
}

// Parsed "parameters" chunk shared by metadata display and workflow copy.
export function readPngParameters(
	bytes: Uint8Array,
): Record<string, string> | null {
	const cached = pngParametersCache.get(bytes)
	if (cached !== undefined) return cached
	const chunks = readPngTextChunks(bytes)
	const parsed =
		chunks !== null && chunks.parameters !== null
			? parseComfyParameters(chunks.parameters)
			: null
	pngParametersCache.set(bytes, parsed)
	return parsed
}

function parsePngTextChunks(bytes: Uint8Array): PngTextChunks | null {
	if (bytes.length < PNG_SIGNATURE.length) return null
	for (let i = 0; i < PNG_SIGNATURE.length; i++) {
		if (bytes[i] !== PNG_SIGNATURE[i]) return null
	}

	const chunks: PngTextChunks = {
		parameters: null,
		prompt: null,
		workflow: null,
	}
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
	let offset = PNG_SIGNATURE.length
	while (offset + PNG_CHUNK_HEADER_SIZE <= bytes.length) {
		const length = view.getUint32(offset)
		const typeOffset = offset + PNG_CHUNK_TYPE_OFFSET
		let type = ''
		for (let i = 0; i < PNG_CHUNK_TYPE_LENGTH; i++) {
			const byte = bytes[typeOffset + i]
			if (byte === undefined) return null
			type += String.fromCharCode(byte)
		}
		const dataStart = offset + PNG_CHUNK_DATA_OFFSET
		const dataEnd = dataStart + length
		if (dataEnd + PNG_CHUNK_CRC_SIZE > bytes.length) break
		if (type === PNG_CHUNK_TEXT || type === PNG_CHUNK_ITXT) {
			const chunk = bytes.subarray(dataStart, dataEnd)
			const separator = chunk.indexOf(PNG_TEXT_SEPARATOR)
			if (separator > 0) {
				const keyword = decodeText(chunk.subarray(0, separator))
				if (
					keyword === PNG_TEXT_KEY_PARAMETERS ||
					keyword === PNG_TEXT_KEY_PROMPT ||
					keyword === PNG_TEXT_KEY_WORKFLOW
				) {
					// An empty placeholder chunk must not hide a later non-empty one.
					const existing = chunks[keyword]
					if (existing === null || existing === '') {
						chunks[keyword] =
							type === PNG_CHUNK_TEXT
								? normalizeChunkText(decodeText(chunk.subarray(separator + 1)))
								: decodeITxt(chunk, separator)
					}
				}
			}
		}
		if (type === PNG_CHUNK_IEND) break
		offset = dataEnd + PNG_CHUNK_CRC_SIZE
	}
	return chunks
}

export function parseComfyParameters(
	parameters: string,
): Record<string, string> {
	const normalized = parameters.replaceAll(
		COMFY_PARAMETER_CRLF,
		COMFY_PARAMETER_LF,
	)
	let body = normalized
	let paramLine = ''
	if (normalized.startsWith(COMFY_STEPS_PREFIX)) {
		body = ''
		paramLine = normalized
	} else {
		const stepsMarker = `${COMFY_PARAMETER_LF}${COMFY_STEPS_PREFIX}`
		const markerIndex = normalized.lastIndexOf(stepsMarker)
		if (markerIndex >= 0) {
			body = normalized.slice(0, markerIndex)
			paramLine = normalized.slice(markerIndex + 1)
		}
	}

	let prompt = body
	let negative = ''
	const negativeMarker = `${COMFY_PARAMETER_LF}${COMFY_NEGATIVE_PROMPT_PREFIX}`
	const negativeIndex = body.indexOf(negativeMarker)
	if (negativeIndex >= 0) {
		prompt = body.slice(0, negativeIndex)
		negative = body.slice(negativeIndex + negativeMarker.length)
	} else if (body.startsWith(COMFY_NEGATIVE_PROMPT_PREFIX)) {
		negative = body.slice(COMFY_NEGATIVE_PROMPT_PREFIX.length)
		prompt = ''
	}

	const values: Record<string, string> = {}
	if (paramLine !== '') {
		for (const part of paramLine.split(COMFY_PARAMETER_SEPARATOR)) {
			const colonIndex = part.indexOf(COMFY_PARAMETER_KEY_VALUE_SEPARATOR)
			if (colonIndex <= 0) continue
			const key = part.slice(0, colonIndex).trim().toLowerCase()
			const value = part.slice(colonIndex + 1).trim()
			if (key !== '' && value !== '') values[key] = value
		}
	}

	const result: Record<string, string> = {}
	const promptText = prompt.trim()
	const negativeText = negative.trim()
	if (promptText !== '') result[COMFY_KEYS.prompt] = promptText
	if (negativeText !== '') result[COMFY_KEYS.negativePrompt] = negativeText
	for (const [sourceKey, fieldKey] of COMFY_PARAMETER_FIELD_MAP) {
		const value = values[sourceKey]
		if (value !== undefined) result[fieldKey] = value
	}
	return result
}

export function readComfyMetadata(
	bytes: Uint8Array,
	keys: readonly string[],
): Record<string, unknown> | null {
	const chunks = readPngTextChunks(bytes)
	if (chunks === null) return null
	const record: Record<string, unknown> = {}

	if (chunks.parameters !== null) {
		const parsed = readPngParameters(bytes)
		if (parsed !== null) {
			for (const key of keys) {
				const value = parsed[key]
				if (value !== undefined) record[key] = value
			}
		}
	}

	if (chunks.prompt !== null) {
		const wantsModelInfo = COMFY_MODEL_INFO_FIELD_KEYS.some((key) =>
			keys.includes(key),
		)
		if (wantsModelInfo) {
			const modelInfo = parseModelInfo(chunks.prompt)
			if (modelInfo !== null) {
				for (const key of keys) {
					const value = modelInfo[key]
					if (value !== undefined) record[key] = value
				}
			}
		}
	}

	if (keys.includes(WORKFLOW_PARSE_KEY)) {
		const workflowFields = extractWorkflowTextFieldsFromRoot(
			readWorkflowRoot(bytes),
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
