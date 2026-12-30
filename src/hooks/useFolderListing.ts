import { getCurrentWindow } from '@tauri-apps/api/window'
import { type UnwatchFn, watch } from '@tauri-apps/plugin-fs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FOCUS_REFRESH_THROTTLE_MS, FOLDER_WATCH_DELAY_MS } from '../constants'
import {
	dirname,
	findPathIndex,
	includesTargetPath,
	isSameListing,
	listImages,
	reconcileListing,
} from '../lib/files'
import { clearImageCache } from '../lib/imageCache'

export function useFolderListing(): {
	currentPath: string | undefined
	previousPath: string | undefined
	nextPath: string | undefined
	position: string | null
	reloadToken: number
	navigate: (delta: number) => void
	selectDroppedFile: (path: string) => Promise<void>
	clearSelection: () => void
} {
	const [files, setFiles] = useState<string[]>([])
	const [index, setIndex] = useState(-1)
	const [folder, setFolder] = useState<string | null>(null)
	const [reloadToken, setReloadToken] = useState(0)
	const filesRef = useRef<string[]>([])
	const indexRef = useRef(-1)
	const folderRef = useRef<string | null>(null)
	const listTokenRef = useRef(0)
	const dropTokenRef = useRef(0)
	const lastRefreshAtRef = useRef(0)

	const updateFolder = useCallback((next: string | null) => {
		folderRef.current = next
		setFolder(next)
	}, [])

	const applyListing = useCallback(
		(nextFiles: string[], reloadCurrent: boolean) => {
			const previousPath = filesRef.current[indexRef.current]
			const reconciled = reconcileListing(
				filesRef.current,
				indexRef.current,
				nextFiles,
			)
			const unchanged =
				indexRef.current === reconciled.index &&
				isSameListing(filesRef.current, reconciled.files)
			filesRef.current = reconciled.files
			indexRef.current = reconciled.index
			if (!unchanged) {
				setFiles(reconciled.files)
				setIndex(reconciled.index)
			}
			const nextPath = reconciled.files[reconciled.index]
			// Re-read the displayed image when the watcher reports that it changed.
			if (
				reloadCurrent &&
				nextPath !== undefined &&
				nextPath === previousPath
			) {
				setReloadToken((token) => token + 1)
			}
		},
		[],
	)

	const refreshListing = useCallback(
		async (targetFolder: string, reloadCurrent = false) => {
			const token = ++listTokenRef.current
			lastRefreshAtRef.current = Date.now()
			try {
				const listed = await listImages(targetFolder)
				if (token !== listTokenRef.current) return
				if (folderRef.current !== targetFolder) return
				applyListing(listed, reloadCurrent)
			} catch {
				// Keep the previous listing on transient read failures
			}
		},
		[applyListing],
	)

	const selectDroppedFile = useCallback(
		async (path: string) => {
			const token = ++dropTokenRef.current
			listTokenRef.current++
			lastRefreshAtRef.current = Date.now()
			const targetFolder = dirname(path)
			updateFolder(targetFolder)
			try {
				const listed = await listImages(targetFolder)
				if (token !== dropTokenRef.current) return
				const targetIndex = findPathIndex(listed, path)
				if (targetIndex >= 0) {
					filesRef.current = listed
					indexRef.current = targetIndex
					setFiles(listed)
					setIndex(targetIndex)
					return
				}
			} catch {
				// Fall back to a single image if directory listing fails
			}
			if (token !== dropTokenRef.current) return
			const single = [path]
			filesRef.current = single
			indexRef.current = 0
			setFiles(single)
			setIndex(0)
		},
		[updateFolder],
	)

	// Closing the window forgets the image session: pending list/drop requests
	// are invalidated, the folder watch stops, and the preview/cache are cleared.
	const clearSelection = useCallback(() => {
		dropTokenRef.current++
		listTokenRef.current++
		lastRefreshAtRef.current = Date.now()
		filesRef.current = []
		indexRef.current = -1
		updateFolder(null)
		setFiles([])
		setIndex(-1)
		clearImageCache()
	}, [updateFolder])

	useEffect(() => {
		if (folder === null) return
		let disposed = false
		let unwatch: UnwatchFn | undefined

		void watch(
			folder,
			(event) => {
				clearImageCache()
				const current = filesRef.current[indexRef.current]
				void refreshListing(folder, includesTargetPath(event.paths, current))
			},
			{ recursive: false, delayMs: FOLDER_WATCH_DELAY_MS },
		)
			.then((off) => {
				if (disposed) {
					off()
					return
				}
				unwatch = off
			})
			.catch((error) => {
				if (disposed) return
				console.error('Failed to watch folder', error)
			})

		return () => {
			disposed = true
			unwatch?.()
		}
	}, [folder, refreshListing])

	useEffect(() => {
		const appWindow = getCurrentWindow()
		let disposed = false
		let unlisten: (() => void) | undefined

		void appWindow
			.onFocusChanged(({ payload: focused }) => {
				if (!focused) return
				const currentFolder = folderRef.current
				if (currentFolder === null) return
				// Alt-tabbing back should not re-list a huge folder right after a drop or refresh.
				if (Date.now() - lastRefreshAtRef.current < FOCUS_REFRESH_THROTTLE_MS) {
					return
				}
				void refreshListing(currentFolder)
			})
			.then((off) => {
				if (disposed) {
					off()
					return
				}
				unlisten = off
			})
			.catch((error) => {
				if (disposed) return
				console.error('Failed to subscribe to window focus changes', error)
			})

		return () => {
			disposed = true
			unlisten?.()
		}
	}, [refreshListing])

	const navigate = useCallback((delta: number) => {
		const current = indexRef.current
		const length = filesRef.current.length
		if (current < 0 || current >= length) return
		const next = current + delta
		if (next < 0 || next >= length) return
		indexRef.current = next
		setIndex(next)
	}, [])

	const currentPath = index >= 0 ? files[index] : undefined
	const previousPath = index > 0 ? files[index - 1] : undefined
	const nextPath =
		index >= 0 && index + 1 < files.length ? files[index + 1] : undefined
	const position =
		index >= 0 && files.length > 0 ? `${index + 1} / ${files.length}` : null

	return {
		currentPath,
		previousPath,
		nextPath,
		position,
		reloadToken,
		navigate,
		selectDroppedFile,
		clearSelection,
	}
}
