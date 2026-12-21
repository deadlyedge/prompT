import {
	ALL_FIELDS,
	FIELDS_STORAGE_KEY,
	GENERATION_PARAMS_KEY,
	GENERATION_PARAMS_MIGRATION_KEY,
	INITIAL_FIELD_KEYS,
	LEGACY_GENERATION_PARAMS_KEYS,
	STORAGE_FLAG_TRUE,
	WORKFLOW_DEFAULT_MIGRATION_KEY,
	WORKFLOW_PARSE_KEY,
} from '../constants'

function defaultKeys(): string[] {
	return [...INITIAL_FIELD_KEYS]
}

function takeMigrationFlag(storageKey: string): boolean {
	try {
		if (localStorage.getItem(storageKey) !== null) {
			return false
		}
		localStorage.setItem(storageKey, STORAGE_FLAG_TRUE)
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

// Older saved selections toggled generation parameters individually; fold them
// into the single Generation Parameters option.
function withGenerationParamsKey(keys: readonly string[]): string[] {
	const hasLegacyKey = keys.some((key) =>
		LEGACY_GENERATION_PARAMS_KEYS.includes(key),
	)
	if (!hasLegacyKey) return [...keys]
	const selected = new Set(keys)
	for (const key of LEGACY_GENERATION_PARAMS_KEYS) selected.delete(key)
	selected.add(GENERATION_PARAMS_KEY)
	return [...selected]
}

export function loadSelectedFields(): string[] {
	const migrateWorkflow = takeMigrationFlag(WORKFLOW_DEFAULT_MIGRATION_KEY)
	const migrateGenerationParams = takeMigrationFlag(
		GENERATION_PARAMS_MIGRATION_KEY,
	)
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
		const migrated = migrateGenerationParams
			? withGenerationParamsKey(parsed)
			: parsed
		const stored = new Set(migrated)
		let normalized = ALL_FIELDS.filter((field) => stored.has(field.key)).map(
			(field) => field.key,
		)
		if (parsed.length > 0 && normalized.length === 0) return defaultKeys()
		if (migrateWorkflow && normalized.length > 0) {
			normalized = withWorkflowKey(normalized)
		}
		if ((migrateWorkflow || migrateGenerationParams) && normalized.length > 0) {
			saveSelectedFields(normalized)
		}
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
