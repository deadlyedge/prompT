import {
	COMFY_GENERATION_PARAMETER_FIELDS,
	COMFY_MODEL_INFO_FIELD_KEYS,
	COMFY_PARAMETER_DATA_KEYS,
	COMFY_PARSE_KEYS,
	COMFY_PROMPT_FIELDS,
	EXIF_FIELD_KEYS,
	EXIF_FIELDS,
	GENERATION_PARAMS_KEY,
	type MetadataField,
	WORKFLOW_PARSE_KEY,
} from '../constants'
import { readComfyMetadata } from './comfy'
import { readExif } from './exif'

interface MetadataCacheEntry {
	readonly promise: Promise<Record<string, unknown> | null>
	readonly resolved: boolean
	readonly value: Record<string, unknown> | null
}

const metadataCache = new WeakMap<Uint8Array, MetadataCacheEntry>()

function hasFieldValue(record: Record<string, unknown>, key: string): boolean {
	const value = record[key]
	return value !== undefined && value !== null
}

function getWorkflowFields(record: Record<string, unknown>): MetadataField[] {
	const meta = record[WORKFLOW_PARSE_KEY]
	if (!Array.isArray(meta)) return []
	const fields: MetadataField[] = []
	for (const item of meta) {
		if (typeof item !== 'object' || item === null) continue
		const entry = item as Record<string, unknown>
		const key = entry.key
		const label = entry.label
		if (typeof key !== 'string' || typeof label !== 'string') continue
		if (!hasFieldValue(record, key)) continue
		fields.push({ key, label })
	}
	return fields
}

function hasParameterValue(record: Record<string, unknown>): boolean {
	return COMFY_PARAMETER_DATA_KEYS.some((key) => hasFieldValue(record, key))
}

export function shouldSuggestSaveNode(
	record: Record<string, unknown> | null,
): boolean {
	if (record === null) return false
	return getWorkflowFields(record).length > 0 && !hasParameterValue(record)
}

export function getDisplayFields(
	record: Record<string, unknown>,
	selectedKeys: readonly string[],
): MetadataField[] {
	const selected = new Set(selectedKeys)
	const selectedExifFields = EXIF_FIELDS.filter((field) =>
		selected.has(field.key),
	)
	const selectedPromptFields = COMFY_PROMPT_FIELDS.filter((field) =>
		selected.has(field.key),
	)
	const generationFields = selected.has(GENERATION_PARAMS_KEY)
		? COMFY_GENERATION_PARAMETER_FIELDS.filter((field) =>
				hasFieldValue(record, field.key),
			).map((field) =>
				COMFY_MODEL_INFO_FIELD_KEYS.includes(field.key)
					? field
					: { ...field, variant: 'badge' as const },
			)
		: []
	const workflowFields = selected.has(WORKFLOW_PARSE_KEY)
		? getWorkflowFields(record)
		: []
	const hasExif = selectedExifFields.some((field) =>
		hasFieldValue(record, field.key),
	)
	const hasPrompt = selectedPromptFields.some((field) =>
		hasFieldValue(record, field.key),
	)
	return [
		...(hasPrompt ? selectedPromptFields : []),
		...generationFields,
		...workflowFields,
		...(hasExif ? selectedExifFields : []),
	]
}

async function parseMetadata(
	bytes: Uint8Array,
): Promise<Record<string, unknown> | null> {
	const record: Record<string, unknown> = {}
	// Start EXIF parsing first, then read PNG chunks while exifr works.
	const exifPromise = readExif(bytes, EXIF_FIELD_KEYS)
	const comfyRecord = readComfyMetadata(bytes, COMFY_PARSE_KEYS)
	if (comfyRecord) Object.assign(record, comfyRecord)
	const exifRecord = await exifPromise
	if (exifRecord) Object.assign(record, exifRecord)
	return Object.keys(record).length > 0 ? record : null
}

export function readMetadata(
	bytes: Uint8Array,
): Promise<Record<string, unknown> | null> {
	const cached = metadataCache.get(bytes)
	if (cached !== undefined) return cached.promise
	let resolved = false
	let value: Record<string, unknown> | null = null
	const promise = parseMetadata(bytes)
		.catch(() => null)
		.then((parsed) => {
			value = parsed
			resolved = true
			return parsed
		})
	metadataCache.set(bytes, {
		promise,
		get resolved() {
			return resolved
		},
		get value() {
			return value
		},
	})
	return promise
}

export function getResolvedMetadata(
	bytes: Uint8Array,
): Record<string, unknown> | null | undefined {
	const cached = metadataCache.get(bytes)
	if (cached === undefined || !cached.resolved) return undefined
	return cached.value
}
