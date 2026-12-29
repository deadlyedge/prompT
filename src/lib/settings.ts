import {
	ALWAYS_ON_TOP_STORAGE_KEY,
	FOLLOW_ARKE_STORAGE_KEY,
	FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY,
	REMEMBER_WINDOW_BOUNDS_STORAGE_KEY,
	STORAGE_FLAG_FALSE,
	STORAGE_FLAG_TRUE,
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

export function loadFollowWindowsExplorer(): boolean {
	return loadFlag(FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY)
}

export function saveFollowWindowsExplorer(enabled: boolean): void {
	saveFlag(FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY, enabled)
}

export function loadRememberWindowBounds(): boolean {
	return loadFlag(REMEMBER_WINDOW_BOUNDS_STORAGE_KEY)
}

export function saveRememberWindowBounds(enabled: boolean): void {
	saveFlag(REMEMBER_WINDOW_BOUNDS_STORAGE_KEY, enabled)
}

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
