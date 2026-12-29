import { readFile } from '@tauri-apps/plugin-fs'
import {
	IMAGE_CACHE_LIMIT,
	IMAGE_CACHE_MAX_BYTES,
	IMAGE_CACHE_MAX_ENTRY_BYTES,
} from '../constants'
import { readMetadata } from './metadata'

export type ImageBytes = Uint8Array<ArrayBuffer>

interface ImageCacheEntry {
	readonly promise: Promise<ImageBytes>
	readonly bytes: ImageBytes | null
}

export interface ImageCacheOptions {
	readonly limit: number
	readonly maxBytes: number
	readonly maxEntryBytes: number
	readonly readBytes: (path: string) => Promise<ImageBytes>
	readonly prepareMetadata: (bytes: ImageBytes) => void
}

export interface ImageCache {
	readonly getCachedBytes: (path: string) => ImageBytes | null
	readonly loadBytes: (path: string) => Promise<ImageBytes>
	readonly prefetch: (path: string) => void
	readonly clear: () => void
}

export function createImageCache(options: ImageCacheOptions): ImageCache {
	const entries = new Map<string, ImageCacheEntry>()

	const touch = (path: string, entry: ImageCacheEntry): void => {
		entries.delete(path)
		entries.set(path, entry)
	}

	const totalBytes = (): number => {
		let total = 0
		for (const entry of entries.values()) {
			if (entry.bytes !== null) total += entry.bytes.byteLength
		}
		return total
	}

	// Keeps the LRU bounded by entry count and by bytes: entries above the
	// per-entry limit are dropped so one huge image cannot evict everything.
	const prune = (): void => {
		for (const [path, entry] of [...entries]) {
			if (
				entry.bytes !== null &&
				entry.bytes.byteLength > options.maxEntryBytes
			) {
				entries.delete(path)
			}
		}
		while (totalBytes() > options.maxBytes) {
			const oldest = [...entries].find(([, entry]) => entry.bytes !== null)?.[0]
			if (oldest === undefined) break
			entries.delete(oldest)
		}
		while (entries.size > options.limit) {
			const oldest = entries.keys().next().value
			if (oldest === undefined) break
			entries.delete(oldest)
		}
	}

	const createEntry = (path: string): ImageCacheEntry => {
		let bytes: ImageBytes | null = null
		let entry: ImageCacheEntry | null = null
		const promise = options.readBytes(path).then((loaded) => {
			bytes = loaded
			// Warm the metadata cache while the image is prefetched so switching is immediate.
			options.prepareMetadata(loaded)
			// The loaded entry becomes most recent; older entries are evicted around it.
			const current = entry
			if (current !== null && entries.get(path) === current) {
				touch(path, current)
				prune()
			}
			return loaded
		})
		// Prefetch failures should not surface as unhandled rejections.
		void promise.catch(() => {})
		entry = {
			promise,
			get bytes() {
				return bytes
			},
		}
		return entry
	}

	const getCachedBytes = (path: string): ImageBytes | null => {
		const entry = entries.get(path)
		if (entry === undefined || entry.bytes === null) return null
		touch(path, entry)
		return entry.bytes
	}

	const loadBytes = (path: string): Promise<ImageBytes> => {
		const existing = entries.get(path)
		if (existing !== undefined) {
			touch(path, existing)
			return existing.promise
		}
		const entry = createEntry(path)
		entries.set(path, entry)
		prune()
		return entry.promise
	}

	const prefetch = (path: string): void => {
		void loadBytes(path).catch(() => {})
	}

	const clear = (): void => {
		entries.clear()
	}

	return { getCachedBytes, loadBytes, prefetch, clear }
}

const imageCache = createImageCache({
	limit: IMAGE_CACHE_LIMIT,
	maxBytes: IMAGE_CACHE_MAX_BYTES,
	maxEntryBytes: IMAGE_CACHE_MAX_ENTRY_BYTES,
	readBytes: (path) => readFile(path),
	prepareMetadata: (bytes) => {
		void readMetadata(bytes)
	},
})

export const getCachedImageBytes = imageCache.getCachedBytes
export const loadImageBytes = imageCache.loadBytes
export const prefetchImage = imageCache.prefetch
export const clearImageCache = imageCache.clear
