import {
	type WheelEvent as ReactWheelEvent,
	useCallback,
	useEffect,
	useState,
} from 'react'
import {
	EMPTY_VALUE,
	FEEDBACK_COPIED,
	FEEDBACK_FAILED,
	FEEDBACK_KIND_ERROR,
	FEEDBACK_KIND_SUCCESS,
	FEEDBACK_NO_WORKFLOW,
	LOADING_TEXT,
	type MetadataField,
	type MetadataFieldGroup,
	NAVIGATION_DELTA_NEXT,
	NAVIGATION_DELTA_PREVIOUS,
	PANEL_COPY_HINT,
	PANEL_DROP_HINT,
	PANEL_DROP_TITLE,
	PANEL_FILENAME_LABEL,
	PANEL_NO_METADATA,
	PANEL_PATH_LABEL,
	PANEL_SAVE_HINT_NODE,
	PANEL_SAVE_HINT_PREFIX,
	PANEL_SAVE_HINT_SUFFIX,
	PANEL_TITLE_METADATA,
	PANEL_WORKFLOW_ROW_LABEL,
	PANEL_WORKFLOW_ROW_VALUE,
	SETTINGS_ALWAYS_ON_TOP_LABEL,
	SETTINGS_FIELDS_TITLE,
	SETTINGS_TITLE,
	WORKFLOW_COPY_STATUS_NO_WORKFLOW,
} from '../constants'
import { copyText } from '../lib/clipboard'
import { formatValue } from '../lib/exif'
import { basename, dirname } from '../lib/files'
import { buildWorkflowCopy } from '../lib/workflowCopy'
import type { FeedbackKind } from './FeedbackBadge'

interface ExifPanelProps {
	fields: readonly MetadataField[]
	fieldGroups: readonly MetadataFieldGroup[]
	selectedKeys: readonly string[]
	onToggleField: (key: string, checked: boolean) => void
	alwaysOnTop: boolean
	onToggleAlwaysOnTop: (checked: boolean) => void
	onNavigate: (delta: number) => void
	onFeedback: (kind: FeedbackKind, text: string) => void
	filePath: string | null
	imageBytes: Uint8Array<ArrayBuffer> | null
	exif: Record<string, unknown> | null
	error: string | null
	loading: boolean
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
	loading,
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
			if (value === EMPTY_VALUE || value === '') return
			void copyText(value)
				.then(() => onFeedback(FEEDBACK_KIND_SUCCESS, FEEDBACK_COPIED))
				.catch(() => onFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_FAILED))
		},
		[onFeedback],
	)

	const handleCopyWorkflow = useCallback(() => {
		if (imageBytes === null) return
		const result = buildWorkflowCopy(imageBytes)
		if (result.status === WORKFLOW_COPY_STATUS_NO_WORKFLOW) {
			onFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_NO_WORKFLOW)
			return
		}
		void copyText(result.text)
			.then(() => onFeedback(FEEDBACK_KIND_SUCCESS, FEEDBACK_COPIED))
			.catch(() => onFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_FAILED))
	}, [imageBytes, onFeedback])

	const handlePositionWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
		if (event.deltaY === 0) return
		onNavigate(
			event.deltaY > 0 ? NAVIGATION_DELTA_NEXT : NAVIGATION_DELTA_PREVIOUS,
		)
	}

	return (
		<aside className="exif-panel">
			<div className="exif-content">
				{filePath ? (
					<>
						<h2 className="exif-title">{PANEL_TITLE_METADATA}</h2>
						{error && (
							<p className="exif-error" role="alert">
								{error}
							</p>
						)}
						{showSaveHint && (
							<p className="exif-hint">
								{PANEL_SAVE_HINT_PREFIX} <code>{PANEL_SAVE_HINT_NODE}</code>{' '}
								{PANEL_SAVE_HINT_SUFFIX}
							</p>
						)}
						{loading ? (
							<p className="exif-empty">{LOADING_TEXT}</p>
						) : exif === null || fields.length === 0 ? (
							error ? null : (
								<p className="exif-empty">{PANEL_NO_METADATA}</p>
							)
						) : (
							<div className="exif-list">
								{fields.map((field) => {
									const value = formatValue(field.key, exif[field.key])
									const copyable = value !== EMPTY_VALUE && value !== ''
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
												title={PANEL_COPY_HINT}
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
						<p className="panel-drop-title">{PANEL_DROP_TITLE}</p>
						<p className="panel-drop-hint">{PANEL_DROP_HINT}</p>
					</>
				)}
				<details
					className="field-settings"
					open={settingsOpen}
					onToggle={(event) => setSettingsOpen(event.currentTarget.open)}
				>
					<summary className="field-settings-title">{SETTINGS_TITLE}</summary>
					<div className="field-options">
						<label className="field-option">
							<input
								type="checkbox"
								checked={alwaysOnTop}
								onChange={(event) =>
									onToggleAlwaysOnTop(event.currentTarget.checked)
								}
							/>
							<span>{SETTINGS_ALWAYS_ON_TOP_LABEL}</span>
						</label>
						<div className="settings-divider" />
						<div className="settings-section-title">
							{SETTINGS_FIELDS_TITLE}
						</div>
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
							title={PANEL_COPY_HINT}
							onClick={() => handleCopy(basename(filePath))}
						>
							<span className="exif-row-label">{PANEL_FILENAME_LABEL}</span>
							<span className="exif-row-value">{basename(filePath)}</span>
						</button>
						<button
							type="button"
							className="exif-row exif-row-copyable"
							title={PANEL_COPY_HINT}
							onClick={() => handleCopy(dirname(filePath))}
						>
							<span className="exif-row-label">{PANEL_PATH_LABEL}</span>
							<span className="exif-row-value">{dirname(filePath)}</span>
						</button>
						<button
							type="button"
							className="exif-row exif-row-copyable"
							title={PANEL_COPY_HINT}
							disabled={imageBytes === null}
							onClick={handleCopyWorkflow}
						>
							<span className="exif-row-label">{PANEL_WORKFLOW_ROW_LABEL}</span>
							<span className="exif-row-value">{PANEL_WORKFLOW_ROW_VALUE}</span>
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
