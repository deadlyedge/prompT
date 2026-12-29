import { beforeEach, describe, expect, test } from 'bun:test'
import {
	ALWAYS_ON_TOP_STORAGE_KEY,
	FOLLOW_ARKE_STORAGE_KEY,
	STORAGE_FLAG_FALSE,
	STORAGE_FLAG_TRUE,
} from '../src/constants'
import {
	loadAlwaysOnTop,
	loadFollowArke,
	saveAlwaysOnTop,
	saveFollowArke,
} from '../src/lib/settings'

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

describe('settings persistence', () => {
	test('defaults both flags to off', () => {
		expect(loadAlwaysOnTop()).toBe(false)
		expect(loadFollowArke()).toBe(false)
	})

	test('round-trips each flag under its own key', () => {
		saveFollowArke(true)
		expect(loadFollowArke()).toBe(true)
		expect(loadAlwaysOnTop()).toBe(false)
		expect(globalThis.localStorage.getItem(FOLLOW_ARKE_STORAGE_KEY)).toBe(
			STORAGE_FLAG_TRUE,
		)

		saveAlwaysOnTop(true)
		expect(loadAlwaysOnTop()).toBe(true)
		expect(loadFollowArke()).toBe(true)

		saveFollowArke(false)
		expect(loadFollowArke()).toBe(false)
		expect(loadAlwaysOnTop()).toBe(true)
		expect(globalThis.localStorage.getItem(FOLLOW_ARKE_STORAGE_KEY)).toBe(
			STORAGE_FLAG_FALSE,
		)
		expect(globalThis.localStorage.getItem(ALWAYS_ON_TOP_STORAGE_KEY)).toBe(
			STORAGE_FLAG_TRUE,
		)
	})
})
