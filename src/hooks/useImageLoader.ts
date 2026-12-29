import { getCurrentWindow } from '@tauri-apps/api/window'
import { useCallback, useEffect, useRef, useState } from 'react'
import { APP_NAME, ERROR_READ_FILE_PREFIX, ERROR_UNKNOWN } from '../constants'
import { basename, mimeForPath } from '../lib/files'
import { getCachedImageBytes, loadImageBytes } from '../lib/imageCache'
import { getResolvedMetadata, readMetadata } from '../lib/metadata'

function describeError(error: unknown): string {
	if (error instanceof Error) return error.message
	if (typeof error === 'string') return error
	return ERROR_UNKNOWN
}

export function useImageLoader(
	currentPath: string | undefined,
	reloadToken: number,
): {
	filePath: string | null
	previewUrl: string | null
	imageBytes: Uint8Array<ArrayBuffer> | null
	metadata: Record<string, unknown> | null
	error: string | null
	loading: boolean
	metadataLoading: boolean
} {
	const [filePath, setFilePath] = useState<string | null>(null)
	const [previewUrl, setPreviewUrl] = useState<string | null>(null)
	const [imageBytes, setImageBytes] = useState<Uint8Array<ArrayBuffer> | null>(
		null,
	)
	const [metadata, setMetadata] = useState<Record<string, unknown> | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [loading, setLoading] = useState(false)
	const [metadataLoading, setMetadataLoading] = useState(false)
	const requestIdRef = useRef(0)
	const previewUrlRef = useRef<string | null>(null)
	const loadedPathRef = useRef<string | undefined>(undefined)
	const loadedTokenRef = useRef(reloadToken)

	const clearPreview = useCallback(() => {
		if (previewUrlRef.current) {
			URL.revokeObjectURL(previewUrlRef.current)
			previewUrlRef.current = null
		}
		setPreviewUrl(null)
	}, [])

	const replacePreview = useCallback((url: string) => {
		if (previewUrlRef.current) {
			URL.revokeObjectURL(previewUrlRef.current)
		}
		previewUrlRef.current = url
		setPreviewUrl(url)
	}, [])

	const applyLoadedImage = useCallback(
		(path: string, bytes: Uint8Array<ArrayBuffer>) => {
			void getCurrentWindow()
				.setTitle(basename(path))
				.catch(() => {})
			replacePreview(
				URL.createObjectURL(new Blob([bytes], { type: mimeForPath(path) })),
			)
			const readyMetadata = getResolvedMetadata(bytes)
			if (readyMetadata !== undefined) {
				setMetadata(readyMetadata)
				setMetadataLoading(false)
			} else {
				setMetadata(null)
				setMetadataLoading(true)
			}
			setImageBytes(bytes)
			setLoading(false)
		},
		[replacePreview],
	)

	useEffect(() => {
		const requestId = ++requestIdRef.current
		// A new reloadToken for the same path re-reads the image in place; keep the
		// current preview until the new bytes arrive to avoid a flash.
		const isReload =
			loadedTokenRef.current !== reloadToken &&
			loadedPathRef.current === currentPath
		loadedTokenRef.current = reloadToken
		loadedPathRef.current = currentPath
		setError(null)
		setMetadata(null)
		setMetadataLoading(false)
		if (!isReload) clearPreview()

		if (currentPath === undefined) {
			setFilePath(null)
			setImageBytes(null)
			setLoading(false)
			void getCurrentWindow()
				.setTitle(APP_NAME)
				.catch(() => {})
			return () => {
				requestIdRef.current++
			}
		}

		setFilePath(currentPath)
		const cachedBytes = getCachedImageBytes(currentPath)
		if (cachedBytes !== null) {
			applyLoadedImage(currentPath, cachedBytes)
			return () => {
				requestIdRef.current++
			}
		}

		setLoading(true)
		setImageBytes(null)

		void loadImageBytes(currentPath)
			.then((bytes) => {
				if (requestId !== requestIdRef.current) return
				applyLoadedImage(currentPath, bytes)
			})
			.catch((err) => {
				if (requestId !== requestIdRef.current) return
				setLoading(false)
				setError(`${ERROR_READ_FILE_PREFIX}: ${describeError(err)}`)
			})

		return () => {
			requestIdRef.current++
		}
	}, [currentPath, reloadToken, applyLoadedImage, clearPreview])

	useEffect(() => {
		if (imageBytes === null) {
			setMetadata(null)
			setMetadataLoading(false)
			return
		}
		const readyMetadata = getResolvedMetadata(imageBytes)
		if (readyMetadata !== undefined) {
			setMetadata(readyMetadata)
			setMetadataLoading(false)
			return
		}
		let cancelled = false
		setMetadata(null)
		setMetadataLoading(true)
		void readMetadata(imageBytes)
			.then((parsed) => {
				if (!cancelled) {
					setMetadata(parsed)
					setMetadataLoading(false)
				}
			})
			.catch(() => {
				if (!cancelled) {
					setMetadata(null)
					setMetadataLoading(false)
				}
			})
		return () => {
			cancelled = true
		}
	}, [imageBytes])

	useEffect(() => {
		return () => {
			if (previewUrlRef.current) {
				URL.revokeObjectURL(previewUrlRef.current)
				previewUrlRef.current = null
			}
		}
	}, [])

	return {
		filePath,
		previewUrl,
		imageBytes,
		metadata,
		error,
		loading,
		metadataLoading,
	}
}
