import { beforeEach, describe, expect, test } from 'bun:test'
import {
	COMFY_KEYS,
	EXIF_KEYS,
	FIELDS_STORAGE_KEY,
	GENERATION_PARAMS_KEY,
	GENERATION_PARAMS_MIGRATION_KEY,
	INITIAL_FIELD_KEYS,
	LEGACY_GENERATION_PARAMS_KEYS,
	WORKFLOW_PARSE_KEY,
} from '../src/constants'
import { loadSelectedFields, saveSelectedFields } from '../src/lib/fields'

function createStorage(): Storage {
	const items = new Map<string, string>()
	return {
		get length() {
			return items.size
		},
		clear() {
			items.clear()
		},
		getItem(key: string) {
			return items.get(key) ?? null
		},
		key(index: number) {
			return [...items.keys()][index] ?? null
		},
		removeItem(key: string) {
			items.delete(key)
		},
		setItem(key: string, value: string) {
			items.set(key, value)
		},
	}
}

beforeEach(() => {
	globalThis.localStorage = createStorage()
})

describe('field selection migration', () => {
	test('defaults include Generation Parameters instead of legacy keys', () => {
		const keys = loadSelectedFields()
		expect(keys).toEqual([...INITIAL_FIELD_KEYS])
		expect(keys).toContain(GENERATION_PARAMS_KEY)
		for (const legacyKey of LEGACY_GENERATION_PARAMS_KEYS) {
			expect(keys).not.toContain(legacyKey)
		}
	})

	test('migrates legacy generation parameter keys once and preserves other fields', () => {
		saveSelectedFields([
			COMFY_KEYS.prompt,
			COMFY_KEYS.steps,
			COMFY_KEYS.seed,
			EXIF_KEYS.make,
			WORKFLOW_PARSE_KEY,
		])

		const first = loadSelectedFields()
		expect(first).toContain(GENERATION_PARAMS_KEY)
		expect(first).not.toContain(COMFY_KEYS.steps)
		expect(first).not.toContain(COMFY_KEYS.seed)
		expect(first).toContain(COMFY_KEYS.prompt)
		expect(first).toContain(EXIF_KEYS.make)
		expect(first).toContain(WORKFLOW_PARSE_KEY)
		expect(
			globalThis.localStorage.getItem(GENERATION_PARAMS_MIGRATION_KEY),
		).not.toBeNull()

		const second = loadSelectedFields()
		expect(second).toEqual(first)
	})

	test('does not enable Generation Parameters when no legacy key was selected', () => {
		saveSelectedFields([EXIF_KEYS.make, COMFY_KEYS.prompt])

		const keys = loadSelectedFields()
		expect(keys).not.toContain(GENERATION_PARAMS_KEY)
		expect(keys).toContain(EXIF_KEYS.make)
		expect(keys).toContain(COMFY_KEYS.prompt)
	})

	test('falls back to defaults for malformed stored data', () => {
		globalThis.localStorage.setItem(FIELDS_STORAGE_KEY, '{not-json')
		expect(loadSelectedFields()).toEqual([...INITIAL_FIELD_KEYS])

		globalThis.localStorage.setItem(
			FIELDS_STORAGE_KEY,
			JSON.stringify([COMFY_KEYS.prompt, 42]),
		)
		expect(loadSelectedFields()).toEqual([...INITIAL_FIELD_KEYS])
	})
})
