import {
	type WheelEvent as ReactWheelEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from 'react'
import { copyText } from '../lib/clipboard'
import type { ExifField } from '../lib/exif'
import { formatValue } from '../lib/exif'
import { basename, dirname } from '../lib/files'

interface ExifPanelProps {
	fields: ExifField[]
	allFields: ExifField[]
	selectedKeys: string[]
	onToggleField: (key: string, checked: boolean) => void
	onNavigate: (delta: number) => void
	filePath: string | null
	exif: Record<string, unknown> | null
	error: string | null
	position: string | null
	showSaveHint: boolean
}

type CopyStatus = 'copied' | 'failed'

export function ExifPanel({
	fields,
	allFields,
	selectedKeys,
	onToggleField,
	onNavigate,
	filePath,
	exif,
	error,
	position,
	showSaveHint,
}: ExifPanelProps) {
	const selected = new Set(selectedKeys)
	const [copyStatus, setCopyStatus] = useState<CopyStatus | null>(null)
	const copyTimerRef = useRef<number | null>(null)

	useEffect(() => {
		return () => {
			if (copyTimerRef.current !== null) {
				window.clearTimeout(copyTimerRef.current)
			}
		}
	}, [])

	const handleCopy = useCallback((value: string) => {
		if (value === '—' || value === '') return
		if (copyTimerRef.current !== null) {
			window.clearTimeout(copyTimerRef.current)
			copyTimerRef.current = null
		}
		void copyText(value)
			.then(() => setCopyStatus('copied'))
			.catch(() => setCopyStatus('failed'))
			.finally(() => {
				copyTimerRef.current = window.setTimeout(
					() => setCopyStatus(null),
					5000,
				)
			})
	}, [])

	const handlePositionWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
		if (event.deltaY === 0) return
		onNavigate(event.deltaY > 0 ? 1 : -1)
	}

	return (
		<aside className="exif-panel">
			{copyStatus && (
				<span
					className={
						copyStatus === 'copied'
							? 'copy-badge copy-badge-success'
							: 'copy-badge copy-badge-error'
					}
					role="status"
				>
					{copyStatus === 'copied' ? 'Copied' : 'Failed'}
				</span>
			)}
			<div className="exif-content">
				<h2 className="exif-title">Metadata</h2>
				{error && (
					<p className="exif-error" role="alert">
						{error}
					</p>
				)}
				{showSaveHint && (
					<p className="exif-hint">
						No parameters or prompt data found. Save images using the ComfyUI{' '}
						<code>basic_data_handling/save_IMAGE_to_file</code> node to store
						the optimized prompt.
					</p>
				)}
				{exif === null ? (
					error ? null : (
						<p className="exif-empty">No metadata</p>
					)
				) : (
					<div className="exif-list">
						{fields.map((field) => {
							const value = formatValue(field.key, exif[field.key])
							const copyable = value !== '—' && value !== ''
							const content = (
								<>
									<span className="exif-row-label">{field.label}</span>
									<span className="exif-row-value">{value}</span>
								</>
							)
							if (copyable) {
								return (
									<button
										type="button"
										className="exif-row exif-row-copyable"
										key={field.key}
										title="Click to copy"
										onClick={() => handleCopy(value)}
									>
										{content}
									</button>
								)
							}
							return (
								<div className="exif-row" key={field.key}>
									{content}
								</div>
							)
						})}
					</div>
				)}
				<details className="field-settings">
					<summary className="field-settings-title">Fields</summary>
					<div className="field-options">
						{allFields.map((field) => (
							<label className="field-option" key={field.key}>
								<input
									type="checkbox"
									checked={selected.has(field.key)}
									onChange={(event) =>
										onToggleField(field.key, event.currentTarget.checked)
									}
								/>
								<span>{field.label}</span>
							</label>
						))}
					</div>
				</details>
				{filePath && (
					<div className="exif-file-info">
						<button
							type="button"
							className="exif-row exif-row-copyable"
							title="Click to copy"
							onClick={() => handleCopy(basename(filePath))}
						>
							<span className="exif-row-label">Filename</span>
							<span className="exif-row-value">{basename(filePath)}</span>
						</button>
						<button
							type="button"
							className="exif-row exif-row-copyable"
							title="Click to copy"
							onClick={() => handleCopy(dirname(filePath))}
						>
							<span className="exif-row-label">Path</span>
							<span className="exif-row-value">{dirname(filePath)}</span>
						</button>
					</div>
				)}
			</div>
			{position && (
				<div className="exif-position" onWheel={handlePositionWheel}>
					{position}
				</div>
			)}
		</aside>
	)
}
