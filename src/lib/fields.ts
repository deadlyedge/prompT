import { ALL_FIELDS, INITIAL_FIELD_KEYS } from './metadata'

export const FIELDS_STORAGE_KEY = 'exif-viewer:fields'

function defaultKeys(): string[] {
	return [...INITIAL_FIELD_KEYS]
}

export function loadSelectedFields(): string[] {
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
