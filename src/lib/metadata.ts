import {
	COMFY_FIELD_KEYS,
	COMFY_FIELDS,
	isComfyField,
	readComfyMetadata,
} from './comfy'
import { WORKFLOW_PARSE_KEY } from './comfyWorkflow'
import {
	DEFAULT_FIELD_KEYS,
	EXIF_FIELDS,
	type ExifField,
	readExif,
} from './exif'

export const ALL_FIELDS: ExifField[] = [...EXIF_FIELDS, ...COMFY_FIELDS]

export const INITIAL_FIELD_KEYS: string[] = [
	...DEFAULT_FIELD_KEYS,
	...COMFY_FIELD_KEYS.filter((key) => key !== WORKFLOW_PARSE_KEY),
]

function hasFieldValue(record: Record<string, unknown>, key: string): boolean {
	const value = record[key]
	return value !== undefined && value !== null
}

function getWorkflowFields(record: Record<string, unknown>): ExifField[] {
	const meta = record[WORKFLOW_PARSE_KEY]
	if (!Array.isArray(meta)) return []
	const fields: ExifField[] = []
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

export function getDisplayFields(
	record: Record<string, unknown>,
	selectedKeys: string[],
): ExifField[] {
	const selected = new Set(selectedKeys)
	const selectedExifFields = EXIF_FIELDS.filter((field) =>
		selected.has(field.key),
	)
	const selectedComfyFields = COMFY_FIELDS.filter(
		(field) => field.key !== WORKFLOW_PARSE_KEY && selected.has(field.key),
	)
	const workflowFields = selected.has(WORKFLOW_PARSE_KEY)
		? getWorkflowFields(record)
		: []
	const hasExif = selectedExifFields.some((field) =>
		hasFieldValue(record, field.key),
	)
	const hasComfy =
		selectedComfyFields.some((field) => hasFieldValue(record, field.key)) ||
		workflowFields.length > 0
	if (hasExif && hasComfy)
		return [...selectedExifFields, ...selectedComfyFields, ...workflowFields]
	if (hasComfy) return [...selectedComfyFields, ...workflowFields]
	if (hasExif) return selectedExifFields
	return []
}

export async function readMetadata(
	bytes: Uint8Array,
	keys: string[],
): Promise<Record<string, unknown> | null> {
	const record: Record<string, unknown> = {}
	const exifKeys = keys.filter((key) => !isComfyField(key))
	const comfyKeys = keys.filter((key) => isComfyField(key))
	if (exifKeys.length > 0) {
		const exifRecord = await readExif(bytes, exifKeys)
		if (exifRecord) Object.assign(record, exifRecord)
	}
	if (comfyKeys.length > 0) {
		const comfyRecord = readComfyMetadata(bytes, comfyKeys)
		if (comfyRecord) Object.assign(record, comfyRecord)
	}
	const hasValue = keys.some((key) => hasFieldValue(record, key))
	return hasValue ? record : null
}
