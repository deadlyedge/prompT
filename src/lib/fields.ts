import { WORKFLOW_PARSE_KEY } from './comfyWorkflow'
import { ALL_FIELDS, INITIAL_FIELD_KEYS } from './metadata'

export const FIELDS_STORAGE_KEY = 'exif-viewer:fields'

// Older saved selections predate the Workflow Parse field, so enable it once.
const WORKFLOW_DEFAULT_MIGRATION_KEY = 'exif-viewer:fields-workflow-default'

function defaultKeys(): string[] {
	return [...INITIAL_FIELD_KEYS]
}

function takeMigrationFlag(): boolean {
	try {
		if (localStorage.getItem(WORKFLOW_DEFAULT_MIGRATION_KEY) !== null) {
			return false
		}
		localStorage.setItem(WORKFLOW_DEFAULT_MIGRATION_KEY, '1')
		return true
	} catch {
		return false
	}
}

function withWorkflowKey(keys: string[]): string[] {
	const selected = new Set(keys)
	selected.add(WORKFLOW_PARSE_KEY)
	return ALL_FIELDS.filter((field) => selected.has(field.key)).map(
		(field) => field.key,
	)
}

export function loadSelectedFields(): string[] {
	const migrate = takeMigrationFlag()
	let raw: string | null
	try {
		raw = localStorage.getItem(FIELDS_STORAGE_KEY)
	} catch {
		return defaultKeys()
	}
	if (raw === null) return defaultKeys()
	try {
		const parsed: unknown = JSON.parse(raw)
		if (!Array.isArray(parsed)) return defaultKeys()
		if (!parsed.every((item): item is string => typeof item === 'string')) {
			return defaultKeys()
		}
		const stored = new Set(parsed)
		const normalized = ALL_FIELDS.filter((field) => stored.has(field.key)).map(
			(field) => field.key,
		)
		if (parsed.length > 0 && normalized.length === 0) return defaultKeys()
		if (migrate && normalized.length > 0) return withWorkflowKey(normalized)
		return normalized
	} catch {
		return defaultKeys()
	}
}

export function saveSelectedFields(keys: string[]): void {
	try {
		localStorage.setItem(FIELDS_STORAGE_KEY, JSON.stringify(keys))
	} catch {
		// Ignore unavailable or failed localStorage writes
	}
}
