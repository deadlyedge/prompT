import { describe, expect, test } from 'bun:test'
import { createImageCache, type ImageBytes } from '../src/lib/imageCache'

function bytesOf(value: number): ImageBytes {
	return new Uint8Array([value])
}

function bytesOfSize(size: number): ImageBytes {
	return new Uint8Array(size)
}

interface Deferred {
	readonly promise: Promise<ImageBytes>
	readonly resolve: (bytes: ImageBytes) => void
}

function createDeferred(): Deferred {
	let resolve: (bytes: ImageBytes) => void = () => {}
	const promise = new Promise<ImageBytes>((res) => {
		resolve = res
	})
	return { promise, resolve }
}

describe('image cache', () => {
	test('deduplicates loads, warms metadata, and exposes resolved bytes', async () => {
		const requests: string[] = []
		const deferred = createDeferred()
		const prepared: ImageBytes[] = []
		const cache = createImageCache({
			limit: 3,
			maxBytes: 1024,
			maxEntryBytes: 1024,
			readBytes: (path) => {
				requests.push(path)
				return deferred.promise
			},
			prepareMetadata: (bytes) => prepared.push(bytes),
		})

		const first = cache.loadBytes('a.png')
		const second = cache.loadBytes('a.png')
		expect(second).toBe(first)
		expect(requests).toEqual(['a.png'])
		expect(cache.getCachedBytes('a.png')).toBeNull()

		const bytes = bytesOf(1)
		deferred.resolve(bytes)
		expect(await first).toBe(bytes)
		expect(prepared).toEqual([bytes])
		expect(cache.getCachedBytes('a.png')).toBe(bytes)
	})

	test('prefetch loads in the background and ignores failures', async () => {
		const cache = createImageCache({
			limit: 3,
			maxBytes: 1024,
			maxEntryBytes: 1024,
			readBytes: (path) =>
				path === 'bad.png'
					? Promise.reject(new Error('read failed'))
					: Promise.resolve(bytesOf(2)),
			prepareMetadata: () => {},
		})

		cache.prefetch('ok.png')
		cache.prefetch('bad.png')
		await new Promise((resolve) => setTimeout(resolve, 0))

		expect(cache.getCachedBytes('ok.png')).not.toBeNull()
		expect(cache.getCachedBytes('bad.png')).toBeNull()
		await expect(cache.loadBytes('bad.png')).rejects.toThrow('read failed')
	})

	test('evicts the least recently used entry past the cache limit', async () => {
		const cache = createImageCache({
			limit: 2,
			maxBytes: 1024,
			maxEntryBytes: 1024,
			readBytes: async (path) => bytesOf(path.length),
			prepareMetadata: () => {},
		})

		await cache.loadBytes('a')
		await cache.loadBytes('b')
		expect(cache.getCachedBytes('a')).not.toBeNull()
		await cache.loadBytes('c')

		expect(cache.getCachedBytes('a')).not.toBeNull()
		expect(cache.getCachedBytes('b')).toBeNull()
		expect(cache.getCachedBytes('c')).not.toBeNull()

		cache.clear()
		expect(cache.getCachedBytes('a')).toBeNull()
		expect(cache.getCachedBytes('c')).toBeNull()
	})

	test('does not keep entries above the per-entry byte limit', async () => {
		const cache = createImageCache({
			limit: 3,
			maxBytes: 1024,
			maxEntryBytes: 16,
			readBytes: async (path) =>
				path === 'big.png' ? bytesOfSize(32) : bytesOfSize(4),
			prepareMetadata: () => {},
		})

		await cache.loadBytes('big.png')
		expect(cache.getCachedBytes('big.png')).toBeNull()

		await cache.loadBytes('small.png')
		expect(cache.getCachedBytes('small.png')).not.toBeNull()
	})

	test('evicts the oldest entry once the total byte budget is exceeded', async () => {
		const cache = createImageCache({
			limit: 10,
			maxBytes: 8,
			maxEntryBytes: 8,
			readBytes: async () => bytesOfSize(4),
			prepareMetadata: () => {},
		})

		await cache.loadBytes('a')
		await cache.loadBytes('b')
		await cache.loadBytes('c')

		expect(cache.getCachedBytes('a')).toBeNull()
		expect(cache.getCachedBytes('b')).not.toBeNull()
		expect(cache.getCachedBytes('c')).not.toBeNull()
	})
})
