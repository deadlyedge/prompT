import {
	COMFY_GENERATION_PARAMETER_FIELDS,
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

const metadataCache = new WeakMap<
	Uint8Array,
	Promise<Record<string, unknown> | null>
>()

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
	// Without saved parameters, avoid a column of "—" rows from workflow-only records.
	const comfyFields = [
		...(hasPrompt ? selectedPromptFields : []),
		...generationFields,
	]
	const hasComfy = comfyFields.length > 0 || workflowFields.length > 0
	if (hasExif && hasComfy)
		return [...selectedExifFields, ...comfyFields, ...workflowFields]
	if (hasComfy) return [...comfyFields, ...workflowFields]
	if (hasExif) return selectedExifFields
	return []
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
	if (cached !== undefined) return cached
	const pending = parseMetadata(bytes).catch(() => null)
	metadataCache.set(bytes, pending)
	return pending
}
