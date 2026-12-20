import { getCurrentWebview } from '@tauri-apps/api/webview'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { readFile, type UnwatchFn, watch } from '@tauri-apps/plugin-fs'
import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import { DropZone } from './components/DropZone'
import { ExifPanel } from './components/ExifPanel'
import {
	FeedbackBadge,
	type FeedbackKind,
	type FeedbackMessage,
} from './components/FeedbackBadge'
import { Preview } from './components/Preview'
import {
	ALL_FIELDS,
	APP_NAME,
	ERROR_READ_FILE_PREFIX,
	ERROR_UNKNOWN,
	FEEDBACK_ALWAYS_ON_TOP_FAILED,
	FEEDBACK_DURATION_MS,
	FEEDBACK_KIND_ERROR,
	FEEDBACK_UNSUPPORTED_FILE_TYPE,
	FIELD_GROUPS,
	FOLDER_WATCH_DELAY_MS,
	LOADING_TEXT,
	NAVIGATION_DELTA_NEXT,
	NAVIGATION_DELTA_PREVIOUS,
	PREVIEW_UNAVAILABLE_TEXT,
} from './constants'
import { loadSelectedFields, saveSelectedFields } from './lib/fields'
import {
	basename,
	dirname,
	getExtension,
	isFilePath,
	isSupportedImage,
	listImages,
	mimeForPath,
	reconcileListing,
} from './lib/files'
import {
	getDisplayFields,
	readMetadata,
	shouldSuggestSaveNode,
} from './lib/metadata'
import { loadAlwaysOnTop, saveAlwaysOnTop } from './lib/settings'

function describeError(error: unknown): string {
	if (error instanceof Error) return error.message
	if (typeof error === 'string') return error
	return ERROR_UNKNOWN
}

function App() {
	const [filePath, setFilePath] = useState<string | null>(null)
	const [previewUrl, setPreviewUrl] = useState<string | null>(null)
	const [exif, setExif] = useState<Record<string, unknown> | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [loading, setLoading] = useState(false)
	const [metadataLoading, setMetadataLoading] = useState(false)
	const [files, setFiles] = useState<string[]>([])
	const [index, setIndex] = useState(-1)
	const [imageBytes, setImageBytes] = useState<Uint8Array<ArrayBuffer> | null>(
		null,
	)
	const [selectedKeys, setSelectedKeys] = useState<string[]>(() =>
		loadSelectedFields(),
	)
	const [alwaysOnTop, setAlwaysOnTop] = useState<boolean>(() =>
		loadAlwaysOnTop(),
	)
	const [feedback, setFeedback] = useState<FeedbackMessage | null>(null)
	const [folder, setFolder] = useState<string | null>(null)
	const requestIdRef = useRef(0)
	const dropTokenRef = useRef(0)
	const listTokenRef = useRef(0)
	const previewUrlRef = useRef<string | null>(null)
	const metadataImageRef = useRef<Uint8Array<ArrayBuffer> | null>(null)
	const filesRef = useRef<string[]>([])
	const indexRef = useRef(-1)
	const folderRef = useRef<string | null>(null)
	const feedbackTimerRef = useRef<number | null>(null)
	const alwaysOnTopRequestRef = useRef(0)
	const initialAlwaysOnTopRef = useRef(alwaysOnTop)

	const showFeedback = useCallback((kind: FeedbackKind, text: string) => {
		if (feedbackTimerRef.current !== null) {
			window.clearTimeout(feedbackTimerRef.current)
		}
		setFeedback({ kind, text })
		feedbackTimerRef.current = window.setTimeout(() => {
			setFeedback(null)
			feedbackTimerRef.current = null
		}, FEEDBACK_DURATION_MS)
	}, [])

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

	const updateFolder = useCallback((next: string | null) => {
		folderRef.current = next
		setFolder(next)
	}, [])

	const clearSelection = useCallback(() => {
		requestIdRef.current++
		filesRef.current = []
		indexRef.current = -1
		metadataImageRef.current = null
		setFiles([])
		setIndex(-1)
		setFilePath(null)
		setImageBytes(null)
		setExif(null)
		setError(null)
		setLoading(false)
		setMetadataLoading(false)
		clearPreview()
		void getCurrentWindow()
			.setTitle(APP_NAME)
			.catch(() => {})
	}, [clearPreview])

	const applyListing = useCallback(
		(nextFiles: string[]) => {
			const reconciled = reconcileListing(
				filesRef.current,
				indexRef.current,
				nextFiles,
			)
			if (reconciled.index < 0) {
				clearSelection()
				return
			}
			filesRef.current = reconciled.files
			indexRef.current = reconciled.index
			setFiles(reconciled.files)
			setIndex(reconciled.index)
		},
		[clearSelection],
	)

	const refreshListing = useCallback(
		async (targetFolder: string) => {
			const token = ++listTokenRef.current
			try {
				const listed = await listImages(targetFolder)
				if (token !== listTokenRef.current) return
				if (folderRef.current !== targetFolder) return
				applyListing(listed)
			} catch {
				// Keep the previous listing on transient read failures
			}
		},
		[applyListing],
	)

	const loadImage = useCallback(
		async (path: string) => {
			const requestId = ++requestIdRef.current
			setError(null)
			setLoading(true)
			setFilePath(path)
			setImageBytes(null)
			setExif(null)
			setMetadataLoading(false)
			clearPreview()

			let bytes: Uint8Array<ArrayBuffer>
			try {
				bytes = await readFile(path)
			} catch (err) {
				if (requestId === requestIdRef.current) {
					setLoading(false)
					setError(`${ERROR_READ_FILE_PREFIX}: ${describeError(err)}`)
				}
				return
			}
			if (requestId !== requestIdRef.current) return

			void getCurrentWindow()
				.setTitle(basename(path))
				.catch(() => {})
			replacePreview(
				URL.createObjectURL(new Blob([bytes], { type: mimeForPath(path) })),
			)
			setImageBytes(bytes)
			setMetadataLoading(true)
			setLoading(false)
		},
		[clearPreview, replacePreview],
	)

	const selectDroppedFile = useCallback(
		async (path: string) => {
			const token = ++dropTokenRef.current
			listTokenRef.current++
			const targetFolder = dirname(path)
			updateFolder(targetFolder)
			try {
				const listed = await listImages(targetFolder)
				if (token !== dropTokenRef.current) return
				const targetName = basename(path).toLowerCase()
				const targetIndex = listed.findIndex(
					(file) => basename(file).toLowerCase() === targetName,
				)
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

	const currentPath = index >= 0 ? files[index] : undefined

	useEffect(() => {
		if (!currentPath) return
		void loadImage(currentPath)
	}, [currentPath, loadImage])

	useEffect(() => {
		if (imageBytes === null) {
			metadataImageRef.current = null
			setExif(null)
			setMetadataLoading(false)
			return
		}
		const bytesChanged = metadataImageRef.current !== imageBytes
		metadataImageRef.current = imageBytes
		if (bytesChanged) {
			setExif(null)
			setMetadataLoading(true)
		}
		let cancelled = false
		void readMetadata(imageBytes, selectedKeys)
			.then((parsed) => {
				if (!cancelled) {
					setExif(parsed)
					setMetadataLoading(false)
				}
			})
			.catch(() => {
				if (!cancelled) {
					setExif(null)
					setMetadataLoading(false)
				}
			})
		return () => {
			cancelled = true
		}
	}, [imageBytes, selectedKeys])

	useEffect(() => {
		saveSelectedFields(selectedKeys)
	}, [selectedKeys])

	const handleToggleField = useCallback((key: string, checked: boolean) => {
		setSelectedKeys((current) => {
			const selected = new Set(current)
			if (checked) {
				selected.add(key)
			} else {
				selected.delete(key)
			}
			return ALL_FIELDS.filter((field) => selected.has(field.key)).map(
				(field) => field.key,
			)
		})
	}, [])

	const handleToggleAlwaysOnTop = useCallback(
		(checked: boolean) => {
			const requestId = ++alwaysOnTopRequestRef.current
			setAlwaysOnTop(checked)
			void getCurrentWindow()
				.setAlwaysOnTop(checked)
				.then(() => {
					if (requestId !== alwaysOnTopRequestRef.current) return
					saveAlwaysOnTop(checked)
				})
				.catch(() => {
					if (requestId !== alwaysOnTopRequestRef.current) return
					setAlwaysOnTop(!checked)
					saveAlwaysOnTop(!checked)
					showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_ALWAYS_ON_TOP_FAILED)
				})
		},
		[showFeedback],
	)

	useEffect(() => {
		if (!initialAlwaysOnTopRef.current) return
		void getCurrentWindow()
			.setAlwaysOnTop(true)
			.catch(() => {
				setAlwaysOnTop(false)
				saveAlwaysOnTop(false)
				showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_ALWAYS_ON_TOP_FAILED)
			})
	}, [showFeedback])

	useEffect(() => {
		let disposed = false
		let unlisten: (() => void) | undefined

		const handleDrop = async (path: string) => {
			if (!isSupportedImage(path)) {
				const extension = getExtension(path)
				showFeedback(
					FEEDBACK_KIND_ERROR,
					extension
						? `${FEEDBACK_UNSUPPORTED_FILE_TYPE}: .${extension}`
						: FEEDBACK_UNSUPPORTED_FILE_TYPE,
				)
				return
			}
			const isFile = await isFilePath(path).catch(() => false)
			if (!isFile) {
				showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_UNSUPPORTED_FILE_TYPE)
				return
			}
			await selectDroppedFile(path)
		}

		const setup = async () => {
			const off = await getCurrentWebview().onDragDropEvent((event) => {
				if (event.payload.type !== 'drop') return
				const path = event.payload.paths[0]
				if (!path) return
				void handleDrop(path)
			})
			if (disposed) {
				off()
				return
			}
			unlisten = off
		}

		void setup().catch(() => {})
		return () => {
			disposed = true
			unlisten?.()
		}
	}, [selectDroppedFile, showFeedback])

	useEffect(() => {
		if (folder === null) return
		let disposed = false
		let unwatch: UnwatchFn | undefined

		void watch(
			folder,
			() => {
				void refreshListing(folder)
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
			.catch(() => {})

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
				if (currentFolder !== null) void refreshListing(currentFolder)
			})
			.then((off) => {
				if (disposed) {
					off()
					return
				}
				unlisten = off
			})
			.catch(() => {})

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

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.ctrlKey || event.metaKey || event.altKey) return
			let delta = 0
			if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
				delta = NAVIGATION_DELTA_PREVIOUS
			} else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
				delta = NAVIGATION_DELTA_NEXT
			} else {
				return
			}
			event.preventDefault()
			navigate(delta)
		}
		window.addEventListener('keydown', handleKeyDown)
		return () => window.removeEventListener('keydown', handleKeyDown)
	}, [navigate])

	useEffect(() => {
		return () => {
			if (previewUrlRef.current) {
				URL.revokeObjectURL(previewUrlRef.current)
				previewUrlRef.current = null
			}
			if (feedbackTimerRef.current !== null) {
				window.clearTimeout(feedbackTimerRef.current)
				feedbackTimerRef.current = null
			}
		}
	}, [])

	const displayFields = exif ? getDisplayFields(exif, selectedKeys) : []
	const position =
		index >= 0 && files.length > 0 ? `${index + 1} / ${files.length}` : null

	return (
		<div className="app">
			<main
				className="preview-area"
				onWheel={(event) => {
					if (event.deltaY === 0) return
					navigate(
						event.deltaY > 0
							? NAVIGATION_DELTA_NEXT
							: NAVIGATION_DELTA_PREVIOUS,
					)
				}}
			>
				{previewUrl ? (
					<Preview
						url={previewUrl}
						filename={filePath ? basename(filePath) : ''}
					/>
				) : loading ? (
					<p className="preview-fallback">{LOADING_TEXT}</p>
				) : filePath ? (
					<p className="preview-fallback">{PREVIEW_UNAVAILABLE_TEXT}</p>
				) : (
					<DropZone />
				)}
			</main>
			<ExifPanel
				fields={displayFields}
				fieldGroups={FIELD_GROUPS}
				selectedKeys={selectedKeys}
				onToggleField={handleToggleField}
				alwaysOnTop={alwaysOnTop}
				onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
				onNavigate={navigate}
				onFeedback={showFeedback}
				filePath={filePath}
				imageBytes={imageBytes}
				exif={exif}
				error={error}
				loading={loading || metadataLoading}
				position={position}
				showSaveHint={shouldSuggestSaveNode(exif)}
			/>
			<FeedbackBadge feedback={feedback} />
		</div>
	)
}

export default App
