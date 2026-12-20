import { invoke } from '@tauri-apps/api/core'
import { readDir } from '@tauri-apps/plugin-fs'
import {
	DEFAULT_MIME_TYPE,
	MIME_BY_EXTENSION,
	NATURAL_SORT_OPTIONS,
	SUPPORTED_EXTENSIONS,
	type SupportedExtension,
} from '../constants'

const SUPPORTED_EXTENSION_SET: ReadonlySet<string> = new Set(
	SUPPORTED_EXTENSIONS,
)

export function isSupportedExtension(
	extension: string,
): extension is SupportedExtension {
	return SUPPORTED_EXTENSION_SET.has(extension)
}

export function basename(path: string): string {
	const trimmed = path.replace(/[\\/]+$/, '')
	const separatorIndex = Math.max(
		trimmed.lastIndexOf('/'),
		trimmed.lastIndexOf('\\'),
	)
	return separatorIndex >= 0 ? trimmed.slice(separatorIndex + 1) : trimmed
}

export function dirname(path: string): string {
	const trimmed = path.replace(/[\\/]+$/, '')
	const separatorIndex = Math.max(
		trimmed.lastIndexOf('/'),
		trimmed.lastIndexOf('\\'),
	)
	if (separatorIndex < 0) return '.'
	if (separatorIndex === 0) return trimmed.slice(0, 1)
	const candidate = trimmed.slice(0, separatorIndex)
	if (/^[A-Za-z]:$/.test(candidate)) {
		return `${candidate}${trimmed[separatorIndex]}`
	}
	return candidate
}

export function joinPath(dir: string, name: string): string {
	if (dir === '' || dir === '.') return name
	const separator = dir.includes('\\') ? '\\' : '/'
	if (dir.endsWith('/') || dir.endsWith('\\')) return `${dir}${name}`
	return `${dir}${separator}${name}`
}

export function getExtension(path: string): string {
	const name = basename(path)
	const dotIndex = name.lastIndexOf('.')
	if (dotIndex <= 0) return ''
	return name.slice(dotIndex + 1).toLowerCase()
}

export function isSupportedImage(path: string): boolean {
	return isSupportedExtension(getExtension(path))
}

export function mimeForPath(path: string): string {
	const extension = getExtension(path)
	return isSupportedExtension(extension)
		? MIME_BY_EXTENSION[extension]
		: DEFAULT_MIME_TYPE
}

export async function listImages(dir: string): Promise<string[]> {
	const entries = await readDir(dir)
	const names = entries
		.filter((entry) => !entry.isDirectory && isSupportedImage(entry.name))
		.map((entry) => entry.name)
	names.sort((a, b) => a.localeCompare(b, undefined, NATURAL_SORT_OPTIONS))
	return names.map((name) => joinPath(dir, name))
}

export async function isFilePath(path: string): Promise<boolean> {
	return invoke<boolean>('path_is_file', { path })
}

export interface ListingState {
	files: string[]
	index: number
}

// Keeps the current file selected when possible; if it was removed, picks the
// next slot clamped to the new list, matching no-wrap navigation.
export function reconcileListing(
	currentFiles: string[],
	currentIndex: number,
	nextFiles: string[],
): ListingState {
	const currentPath = currentFiles[currentIndex]
	if (typeof currentPath === 'string') {
		let nextIndex = nextFiles.indexOf(currentPath)
		if (nextIndex < 0) {
			const lowered = currentPath.toLowerCase()
			nextIndex = nextFiles.findIndex((file) => file.toLowerCase() === lowered)
		}
		if (nextIndex >= 0) return { files: nextFiles, index: nextIndex }
	}
	if (nextFiles.length === 0) return { files: [], index: -1 }
	if (currentFiles.length === 0 || currentIndex < 0) {
		return { files: nextFiles, index: 0 }
	}
	const clamped = Math.min(Math.max(currentIndex, 0), nextFiles.length - 1)
	return { files: nextFiles, index: clamped }
}
