import {
	ALWAYS_ON_TOP_STORAGE_KEY,
	STORAGE_FLAG_FALSE,
	STORAGE_FLAG_TRUE,
} from '../constants'

export function loadAlwaysOnTop(): boolean {
	try {
		return localStorage.getItem(ALWAYS_ON_TOP_STORAGE_KEY) === STORAGE_FLAG_TRUE
	} catch {
		return false
	}
}

export function saveAlwaysOnTop(enabled: boolean): void {
	try {
		localStorage.setItem(
			ALWAYS_ON_TOP_STORAGE_KEY,
			enabled ? STORAGE_FLAG_TRUE : STORAGE_FLAG_FALSE,
		)
	} catch {
		// Ignore unavailable or failed localStorage writes
	}
}
