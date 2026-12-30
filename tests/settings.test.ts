import { beforeEach, describe, expect, test } from 'bun:test'
import {
	ALWAYS_ON_TOP_STORAGE_KEY,
	FOLLOW_ARKE_STORAGE_KEY,
	FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY,
	REMEMBER_WINDOW_BOUNDS_STORAGE_KEY,
	STORAGE_FLAG_FALSE,
	STORAGE_FLAG_TRUE,
	TOGGLE_SHORTCUT_BINDING_STORAGE_KEY,
	WINDOW_BOUNDS_STORAGE_KEY,
} from '../src/constants'
import {
	alwaysOnTopSetting,
	followArkeSetting,
	followWindowsExplorerSetting,
	loadWindowBounds,
	rememberWindowBoundsSetting,
	saveWindowBounds,
	toggleShortcutBindingSetting,
} from '../src/lib/settings'
import { DEFAULT_TOGGLE_SHORTCUT } from '../src/lib/shortcut'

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
		expect(alwaysOnTopSetting.load()).toBe(false)
		expect(followArkeSetting.load()).toBe(false)
		expect(followWindowsExplorerSetting.load()).toBe(false)
		expect(rememberWindowBoundsSetting.load()).toBe(false)
		expect(loadWindowBounds()).toBeNull()
	})

	test('round-trips each flag under its own key', () => {
		followArkeSetting.save(true)
		expect(followArkeSetting.load()).toBe(true)
		expect(alwaysOnTopSetting.load()).toBe(false)
		expect(globalThis.localStorage.getItem(FOLLOW_ARKE_STORAGE_KEY)).toBe(
			STORAGE_FLAG_TRUE,
		)

		alwaysOnTopSetting.save(true)
		expect(alwaysOnTopSetting.load()).toBe(true)
		expect(followArkeSetting.load()).toBe(true)

		followArkeSetting.save(false)
		expect(followArkeSetting.load()).toBe(false)
		expect(alwaysOnTopSetting.load()).toBe(true)
		expect(globalThis.localStorage.getItem(FOLLOW_ARKE_STORAGE_KEY)).toBe(
			STORAGE_FLAG_FALSE,
		)
		expect(globalThis.localStorage.getItem(ALWAYS_ON_TOP_STORAGE_KEY)).toBe(
			STORAGE_FLAG_TRUE,
		)
	})

	test('keeps the Windows Explorer follow and window bounds flags apart', () => {
		followWindowsExplorerSetting.save(true)
		rememberWindowBoundsSetting.save(true)

		expect(followWindowsExplorerSetting.load()).toBe(true)
		expect(rememberWindowBoundsSetting.load()).toBe(true)
		expect(followArkeSetting.load()).toBe(false)
		expect(
			globalThis.localStorage.getItem(FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY),
		).toBe(STORAGE_FLAG_TRUE)
		expect(
			globalThis.localStorage.getItem(REMEMBER_WINDOW_BOUNDS_STORAGE_KEY),
		).toBe(STORAGE_FLAG_TRUE)

		followWindowsExplorerSetting.save(false)
		expect(followWindowsExplorerSetting.load()).toBe(false)
		expect(rememberWindowBoundsSetting.load()).toBe(true)
	})

	test('defaults and persists the toggle shortcut binding', () => {
		expect(toggleShortcutBindingSetting.load()).toBe(DEFAULT_TOGGLE_SHORTCUT)

		toggleShortcutBindingSetting.save('Control+Alt+KeyN')
		expect(toggleShortcutBindingSetting.load()).toBe('Control+Alt+KeyN')
		expect(
			globalThis.localStorage.getItem(TOGGLE_SHORTCUT_BINDING_STORAGE_KEY),
		).toBe('Control+Alt+KeyN')

		globalThis.localStorage.setItem(
			TOGGLE_SHORTCUT_BINDING_STORAGE_KEY,
			'garbage',
		)
		expect(toggleShortcutBindingSetting.load()).toBe(DEFAULT_TOGGLE_SHORTCUT)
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
