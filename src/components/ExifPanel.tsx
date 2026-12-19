import {
	type WheelEvent as ReactWheelEvent,
	useCallback,
	useEffect,
	useState,
} from 'react'
import { copyText } from '../lib/clipboard'
import type { ExifField } from '../lib/exif'
import { formatValue } from '../lib/exif'
import { basename, dirname } from '../lib/files'
import type { FieldGroup } from '../lib/metadata'
import { buildWorkflowCopy } from '../lib/workflowCopy'
import type { FeedbackKind } from './FeedbackBadge'

interface ExifPanelProps {
	fields: ExifField[]
	fieldGroups: FieldGroup[]
	selectedKeys: string[]
	onToggleField: (key: string, checked: boolean) => void
	alwaysOnTop: boolean
	onToggleAlwaysOnTop: (checked: boolean) => void
	onNavigate: (delta: number) => void
	onFeedback: (kind: FeedbackKind, text: string) => void
	filePath: string | null
	imageBytes: Uint8Array<ArrayBuffer> | null
	exif: Record<string, unknown> | null
	error: string | null
	position: string | null
	showSaveHint: boolean
}

export function ExifPanel({
	fields,
	fieldGroups,
	selectedKeys,
	onToggleField,
	alwaysOnTop,
	onToggleAlwaysOnTop,
	onNavigate,
	onFeedback,
	filePath,
	imageBytes,
	exif,
	error,
	position,
	showSaveHint,
}: ExifPanelProps) {
	const selected = new Set(selectedKeys)
	const hasFile = filePath !== null
	const [settingsOpen, setSettingsOpen] = useState(!hasFile)

	useEffect(() => {
		setSettingsOpen(!hasFile)
	}, [hasFile])

	const handleCopy = useCallback(
		(value: string) => {
			if (value === '—' || value === '') return
			void copyText(value)
				.then(() => onFeedback('success', 'Copied'))
				.catch(() => onFeedback('error', 'Failed'))
		},
		[onFeedback],
	)

	const handleCopyWorkflow = useCallback(() => {
		if (imageBytes === null) return
		const result = buildWorkflowCopy(imageBytes)
		if (result.status === 'no-workflow') {
			onFeedback('error', 'No Comfy workflow data')
			return
		}
		void copyText(result.text)
			.then(() => onFeedback('success', 'Copied'))
			.catch(() => onFeedback('error', 'Failed'))
	}, [imageBytes, onFeedback])

	const handlePositionWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
		if (event.deltaY === 0) return
		onNavigate(event.deltaY > 0 ? 1 : -1)
	}

	return (
		<aside className="exif-panel">
			<div className="exif-content">
				{filePath ? (
					<>
						<h2 className="exif-title">Metadata</h2>
						{error && (
							<p className="exif-error" role="alert">
								{error}
							</p>
						)}
						{showSaveHint && (
							<p className="exif-hint">
								No parameters or prompt data found. Save images using the
								ComfyUI <code>basic_data_handling/save_IMAGE_to_file</code> node
								to store the optimized prompt.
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
					</>
				) : (
					<>
						{error && (
							<p className="exif-error" role="alert">
								{error}
							</p>
						)}
						<p className="panel-drop-title">Drop your image</p>
						<p className="panel-drop-hint">
							Supports JPG / PNG / WebP / HEIC / AVIF / TIFF
						</p>
					</>
				)}
				<details
					className="field-settings"
					open={settingsOpen}
					onToggle={(event) => setSettingsOpen(event.currentTarget.open)}
				>
					<summary className="field-settings-title">Settings</summary>
					<div className="field-options">
						<label className="field-option">
							<input
								type="checkbox"
								checked={alwaysOnTop}
								onChange={(event) =>
									onToggleAlwaysOnTop(event.currentTarget.checked)
								}
							/>
							<span>Always on top</span>
						</label>
						<div className="settings-divider" />
						<div className="settings-section-title">Fields</div>
						{fieldGroups.map((group) => (
							<div
								className={
									group.separated
										? 'settings-group settings-group-divided'
										: 'settings-group'
								}
								key={group.key}
							>
								<div className="settings-group-title">{group.label}</div>
								{group.fields.map((field) => (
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
						<button
							type="button"
							className="exif-row exif-row-copyable"
							title="Click to copy"
							onClick={handleCopyWorkflow}
						>
							<span className="exif-row-label">Workflow + Prompt</span>
							<span className="exif-row-value">Copy ComfyUI workflow</span>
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
