import { getCurrentWebview } from '@tauri-apps/api/webview'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { readFile } from '@tauri-apps/plugin-fs'
import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import { DropZone } from './components/DropZone'
import { ExifPanel } from './components/ExifPanel'
import { Preview } from './components/Preview'
import { loadSelectedFields, saveSelectedFields } from './lib/fields'
import {
	basename,
	dirname,
	isSupportedImage,
	listImages,
	mimeForPath,
} from './lib/files'
import { ALL_FIELDS, getDisplayFields, readMetadata } from './lib/metadata'

function describeError(error: unknown): string {
	if (error instanceof Error) return error.message
	if (typeof error === 'string') return error
	return 'Unknown error'
}

function App() {
	const [filePath, setFilePath] = useState<string | null>(null)
	const [previewUrl, setPreviewUrl] = useState<string | null>(null)
	const [exif, setExif] = useState<Record<string, unknown> | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [files, setFiles] = useState<string[]>([])
	const [index, setIndex] = useState(-1)
	const [imageBytes, setImageBytes] = useState<Uint8Array<ArrayBuffer> | null>(
		null,
	)
	const [selectedKeys, setSelectedKeys] = useState<string[]>(() =>
		loadSelectedFields(),
	)
	const requestIdRef = useRef(0)
	const dropTokenRef = useRef(0)
	const previewUrlRef = useRef<string | null>(null)

	const replacePreview = useCallback((url: string) => {
		if (previewUrlRef.current) {
			URL.revokeObjectURL(previewUrlRef.current)
		}
		previewUrlRef.current = url
		setPreviewUrl(url)
	}, [])

	const loadImage = useCallback(
		async (path: string) => {
			const requestId = ++requestIdRef.current
			setError(null)

			let bytes: Uint8Array<ArrayBuffer>
			try {
				bytes = await readFile(path)
			} catch (err) {
				if (requestId === requestIdRef.current) {
					setError(`Failed to read file: ${describeError(err)}`)
				}
				return
			}
			if (requestId !== requestIdRef.current) return

			setFilePath(path)
			void getCurrentWindow()
				.setTitle(basename(path))
				.catch(() => {})
			replacePreview(
				URL.createObjectURL(new Blob([bytes], { type: mimeForPath(path) })),
			)
			setImageBytes(bytes)
		},
		[replacePreview],
	)

	const selectDroppedFile = useCallback(async (path: string) => {
		const token = ++dropTokenRef.current
		try {
			const listed = await listImages(dirname(path))
			if (token !== dropTokenRef.current) return
			const targetName = basename(path).toLowerCase()
			const targetIndex = listed.findIndex(
				(file) => basename(file).toLowerCase() === targetName,
			)
			if (targetIndex >= 0) {
				setFiles(listed)
				setIndex(targetIndex)
				return
			}
		} catch {
			// Fall back to a single image if directory listing fails
		}
		if (token !== dropTokenRef.current) return
		setFiles([path])
		setIndex(0)
	}, [])

	useEffect(() => {
		const path = files[index]
		if (!path) return
		void loadImage(path)
	}, [files, index, loadImage])

	useEffect(() => {
		if (imageBytes === null) {
			setExif(null)
			return
		}
		let cancelled = false
		void readMetadata(imageBytes, selectedKeys)
			.then((parsed) => {
				if (!cancelled) setExif(parsed)
			})
			.catch(() => {
				if (!cancelled) setExif(null)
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

	useEffect(() => {
		let disposed = false
		let unlisten: (() => void) | undefined

		const setup = async () => {
			const off = await getCurrentWebview().onDragDropEvent((event) => {
				if (event.payload.type !== 'drop') return
				const path = event.payload.paths[0]
				if (!path || !isSupportedImage(path)) return
				void selectDroppedFile(path)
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
	}, [selectDroppedFile])

	const navigate = useCallback(
		(delta: number) => {
			setIndex((current) => {
				if (current < 0 || current >= files.length) return current
				const next = current + delta
				return next >= 0 && next < files.length ? next : current
			})
		},
		[files.length],
	)

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.ctrlKey || event.metaKey || event.altKey) return
			let delta = 0
			if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
				delta = -1
			} else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
				delta = 1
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
		}
	}, [])

	const showPanel = filePath !== null || error !== null
	const displayFields = exif ? getDisplayFields(exif, selectedKeys) : []
	const position =
		index >= 0 && files.length > 0 ? `${index + 1} / ${files.length}` : null

	return (
		<div className="app">
			<main
				className="preview-area"
				onWheel={(event) => {
					if (event.deltaY === 0) return
					navigate(event.deltaY > 0 ? 1 : -1)
				}}
			>
				{previewUrl ? (
					<Preview
						url={previewUrl}
						filename={filePath ? basename(filePath) : ''}
					/>
				) : (
					<DropZone />
				)}
			</main>
			{showPanel && (
				<ExifPanel
					fields={displayFields}
					allFields={ALL_FIELDS}
					selectedKeys={selectedKeys}
					onToggleField={handleToggleField}
					onNavigate={navigate}
					filePath={filePath}
					exif={exif}
					error={error}
					position={position}
				/>
			)}
		</div>
	)
}

export default App
