export const ALWAYS_ON_TOP_STORAGE_KEY = 'promp-t:always-on-top'

export function loadAlwaysOnTop(): boolean {
	try {
		return localStorage.getItem(ALWAYS_ON_TOP_STORAGE_KEY) === '1'
	} catch {
		return false
	}
}

export function saveAlwaysOnTop(enabled: boolean): void {
	try {
		localStorage.setItem(ALWAYS_ON_TOP_STORAGE_KEY, enabled ? '1' : '0')
	} catch {
		// Ignore unavailable or failed localStorage writes
	}
}
