import { beforeEach, describe, expect, test } from 'bun:test'
import {
	ALWAYS_ON_TOP_STORAGE_KEY,
	FOLLOW_ARKE_STORAGE_KEY,
	FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY,
	REMEMBER_WINDOW_BOUNDS_STORAGE_KEY,
	STORAGE_FLAG_FALSE,
	STORAGE_FLAG_TRUE,
	WINDOW_BOUNDS_STORAGE_KEY,
} from '../src/constants'
import {
	loadAlwaysOnTop,
	loadFollowArke,
	loadFollowWindowsExplorer,
	loadRememberWindowBounds,
	loadWindowBounds,
	saveAlwaysOnTop,
	saveFollowArke,
	saveFollowWindowsExplorer,
	saveRememberWindowBounds,
	saveWindowBounds,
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
	test('defaults all flags to off', () => {
		expect(loadAlwaysOnTop()).toBe(false)
		expect(loadFollowArke()).toBe(false)
		expect(loadFollowWindowsExplorer()).toBe(false)
		expect(loadRememberWindowBounds()).toBe(false)
		expect(loadWindowBounds()).toBeNull()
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

	test('keeps the Windows Explorer follow and window bounds flags apart', () => {
		saveFollowWindowsExplorer(true)
		saveRememberWindowBounds(true)

		expect(loadFollowWindowsExplorer()).toBe(true)
		expect(loadRememberWindowBounds()).toBe(true)
		expect(loadFollowArke()).toBe(false)
		expect(
			globalThis.localStorage.getItem(FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY),
		).toBe(STORAGE_FLAG_TRUE)
		expect(
			globalThis.localStorage.getItem(REMEMBER_WINDOW_BOUNDS_STORAGE_KEY),
		).toBe(STORAGE_FLAG_TRUE)

		saveFollowWindowsExplorer(false)
		expect(loadFollowWindowsExplorer()).toBe(false)
		expect(loadRememberWindowBounds()).toBe(true)
	})

	test('round-trips window bounds and ignores unreadable values', () => {
		const bounds = { x: 120, y: 80, width: 800, height: 600, maximized: true }
		saveWindowBounds(bounds)
		expect(loadWindowBounds()).toEqual(bounds)
		expect(globalThis.localStorage.getItem(WINDOW_BOUNDS_STORAGE_KEY)).toBe(
			JSON.stringify(bounds),
		)

		globalThis.localStorage.setItem(WINDOW_BOUNDS_STORAGE_KEY, '{bad')
		expect(loadWindowBounds()).toBeNull()
	})
})
