import { invoke } from '@tauri-apps/api/core'
import { readDir } from '@tauri-apps/plugin-fs'
import {
	DEFAULT_MIME_TYPE,
	MIME_BY_EXTENSION,
	NATURAL_SORT_OPTIONS,
	SUPPORTED_EXTENSIONS,
	type SupportedExtension,
} from '../constants'

const TRAILING_SEPARATORS = /[\\/]+$/
const WINDOWS_DRIVE_ROOT = /^[A-Za-z]:$/

const SUPPORTED_EXTENSION_SET: ReadonlySet<string> = new Set(
	SUPPORTED_EXTENSIONS,
)

export function isSupportedExtension(
	extension: string,
): extension is SupportedExtension {
	return SUPPORTED_EXTENSION_SET.has(extension)
}

interface SplitPath {
	readonly clean: string
	readonly separatorIndex: number
}

function splitPath(path: string): SplitPath {
	const clean = path.replace(TRAILING_SEPARATORS, '')
	return {
		clean,
		separatorIndex: Math.max(clean.lastIndexOf('/'), clean.lastIndexOf('\\')),
	}
}

export function basename(path: string): string {
	const { clean, separatorIndex } = splitPath(path)
	return separatorIndex >= 0 ? clean.slice(separatorIndex + 1) : clean
}

export function dirname(path: string): string {
	const { clean, separatorIndex } = splitPath(path)
	if (separatorIndex < 0) return '.'
	if (separatorIndex === 0) return clean.slice(0, 1)
	const candidate = clean.slice(0, separatorIndex)
	if (WINDOWS_DRIVE_ROOT.test(candidate)) {
		return `${candidate}${clean.charAt(separatorIndex)}`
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

function findUniqueIndex(
	items: readonly string[],
	predicate: (item: string) => boolean,
): number {
	let match = -1
	for (let i = 0; i < items.length; i++) {
		const item = items[i]
		if (item === undefined || !predicate(item)) continue
		if (match >= 0) return -1
		match = i
	}
	return match
}

// Windows/macOS paths are usually case-insensitive. Only accept a unique
// case-insensitive match to avoid selecting the wrong file on Linux.
export function findPathIndex(
	files: readonly string[],
	targetPath: string,
): number {
	const exact = files.indexOf(targetPath)
	if (exact >= 0) return exact
	const lowered = targetPath.toLowerCase()
	return findUniqueIndex(files, (file) => file.toLowerCase() === lowered)
}

export interface ListingState {
	files: string[]
	index: number
}

export function isSameListing(
	current: readonly string[],
	next: readonly string[],
): boolean {
	return (
		current.length === next.length &&
		current.every((path, index) => path === next[index])
	)
}

// Watch events may carry absolute or relative paths; compare both the full path
// and the file name so a modified current image is detected either way.
export function includesTargetPath(
	changedPaths: readonly string[],
	targetPath: string | undefined,
): boolean {
	if (targetPath === undefined) return false
	const target = targetPath.toLowerCase()
	const targetName = basename(target)
	return changedPaths.some((changed) => {
		const lowered = changed.toLowerCase()
		return lowered === target || basename(lowered) === targetName
	})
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
		const nextIndex = findPathIndex(nextFiles, currentPath)
		if (nextIndex >= 0) return { files: nextFiles, index: nextIndex }
	}
	if (nextFiles.length === 0) return { files: [], index: -1 }
	if (currentFiles.length === 0 || currentIndex < 0) {
		return { files: nextFiles, index: 0 }
	}
	const clamped = Math.min(Math.max(currentIndex, 0), nextFiles.length - 1)
	return { files: nextFiles, index: clamped }
}
