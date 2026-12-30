import {
	ALWAYS_ON_TOP_STORAGE_KEY,
	FOLLOW_ARKE_STORAGE_KEY,
	FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY,
	LAUNCH_AT_LOGIN_STORAGE_KEY,
	REMEMBER_WINDOW_BOUNDS_STORAGE_KEY,
	STAY_IN_TRAY_STORAGE_KEY,
	STORAGE_FLAG_FALSE,
	STORAGE_FLAG_TRUE,
	TOGGLE_SHORTCUT_BINDING_STORAGE_KEY,
	TOGGLE_SHORTCUT_STORAGE_KEY,
	WINDOW_BOUNDS_STORAGE_KEY,
} from '../constants'
import { DEFAULT_TOGGLE_SHORTCUT, isValidAccelerator } from './shortcut'
import { parseWindowBounds, type WindowBounds } from './windowBounds'

function loadText(key: string): string | null {
	try {
		return localStorage.getItem(key)
	} catch {
		return null
	}
}

function saveText(key: string, value: string): void {
	try {
		localStorage.setItem(key, value)
	} catch {
		// Ignore unavailable or failed localStorage writes
	}
}

function loadFlag(key: string): boolean {
	return loadText(key) === STORAGE_FLAG_TRUE
}

function saveFlag(key: string, enabled: boolean): void {
	saveText(key, enabled ? STORAGE_FLAG_TRUE : STORAGE_FLAG_FALSE)
}

export interface BooleanSetting {
	load: () => boolean
	save: (enabled: boolean) => void
}

function booleanSetting(key: string): BooleanSetting {
	return {
		load: () => loadFlag(key),
		save: (enabled) => saveFlag(key, enabled),
	}
}

export const alwaysOnTopSetting: BooleanSetting = booleanSetting(
	ALWAYS_ON_TOP_STORAGE_KEY,
)
export const stayInTraySetting: BooleanSetting = booleanSetting(
	STAY_IN_TRAY_STORAGE_KEY,
)
export const launchAtLoginSetting: BooleanSetting = booleanSetting(
	LAUNCH_AT_LOGIN_STORAGE_KEY,
)
export const toggleShortcutSetting: BooleanSetting = booleanSetting(
	TOGGLE_SHORTCUT_STORAGE_KEY,
)

export interface TextSetting {
	load: () => string
	save: (value: string) => void
}

// Invalid or missing stored bindings fall back to the default shortcut.
export const toggleShortcutBindingSetting: TextSetting = {
	load: () => {
		const value = loadText(TOGGLE_SHORTCUT_BINDING_STORAGE_KEY)
		return value !== null && isValidAccelerator(value)
			? value
			: DEFAULT_TOGGLE_SHORTCUT
	},
	save: (binding) => saveText(TOGGLE_SHORTCUT_BINDING_STORAGE_KEY, binding),
}
export const followArkeSetting: BooleanSetting = booleanSetting(
	FOLLOW_ARKE_STORAGE_KEY,
)
export const followWindowsExplorerSetting: BooleanSetting = booleanSetting(
	FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY,
)
export const rememberWindowBoundsSetting: BooleanSetting = booleanSetting(
	REMEMBER_WINDOW_BOUNDS_STORAGE_KEY,
)

export function loadWindowBounds(): WindowBounds | null {
	try {
		return parseWindowBounds(localStorage.getItem(WINDOW_BOUNDS_STORAGE_KEY))
	} catch {
		return null
	}
}

export function saveWindowBounds(bounds: WindowBounds): void {
	try {
		localStorage.setItem(WINDOW_BOUNDS_STORAGE_KEY, JSON.stringify(bounds))
	} catch {
		// Ignore unavailable or failed localStorage writes
	}
}
