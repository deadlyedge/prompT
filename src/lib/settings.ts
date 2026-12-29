import {
	ALWAYS_ON_TOP_STORAGE_KEY,
	FOLLOW_ARKE_STORAGE_KEY,
	STORAGE_FLAG_FALSE,
	STORAGE_FLAG_TRUE,
} from '../constants'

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

export function loadAlwaysOnTop(): boolean {
	return loadFlag(ALWAYS_ON_TOP_STORAGE_KEY)
}

export function saveAlwaysOnTop(enabled: boolean): void {
	saveFlag(ALWAYS_ON_TOP_STORAGE_KEY, enabled)
}

export function loadFollowArke(): boolean {
	return loadFlag(FOLLOW_ARKE_STORAGE_KEY)
}

export function saveFollowArke(enabled: boolean): void {
	saveFlag(FOLLOW_ARKE_STORAGE_KEY, enabled)
}
