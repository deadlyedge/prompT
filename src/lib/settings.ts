import {
	ALWAYS_ON_TOP_STORAGE_KEY,
	FOLLOW_ARKE_STORAGE_KEY,
	FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY,
	LAUNCH_AT_LOGIN_STORAGE_KEY,
	REMEMBER_WINDOW_BOUNDS_STORAGE_KEY,
	STAY_IN_TRAY_STORAGE_KEY,
	STORAGE_FLAG_FALSE,
	STORAGE_FLAG_TRUE,
	TOGGLE_SHORTCUT_STORAGE_KEY,
	WINDOW_BOUNDS_STORAGE_KEY,
} from '../constants'
import { parseWindowBounds, type WindowBounds } from './windowBounds'

function loadFlag(key: string): boolean {
	try {
		return localStorage.getItem(key) === STORAGE_FLAG_TRUE
	} catch {
		return false
	}
}

function saveFlag(key: string, enabled: boolean): void {
	try {
		localStorage.setItem(key, enabled ? STORAGE_FLAG_TRUE : STORAGE_FLAG_FALSE)
	} catch {
		// Ignore unavailable or failed localStorage writes
	}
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
