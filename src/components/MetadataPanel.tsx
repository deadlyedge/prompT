import { useCallback, useMemo } from 'react'
import {
	EMPTY_VALUE,
	FEEDBACK_COPIED,
	FEEDBACK_FAILED,
	FEEDBACK_KIND_ERROR,
	FEEDBACK_KIND_SUCCESS,
	FEEDBACK_NO_WORKFLOW,
	FEEDBACK_OPEN_LINK_FAILED,
	LOADING_TEXT,
	type MetadataField,
	type MetadataFieldGroup,
	PANEL_COPY_HINT,
	PANEL_DROP_HINT,
	PANEL_DROP_TITLE,
	PANEL_NO_METADATA,
	PANEL_SAVE_HINT_NODE,
	PANEL_SAVE_HINT_PREFIX,
	PANEL_SAVE_HINT_SUFFIX,
	PANEL_TITLE_METADATA,
	WORKFLOW_COPY_STATUS_NO_WORKFLOW,
} from '../constants'
import { copyText } from '../lib/clipboard'
import { formatValue } from '../lib/format'
import { openExternalUrl } from '../lib/opener'
import { useWheelNavigation } from '../lib/wheelNavigation'
import { buildWorkflowCopy, hasCopyableWorkflow } from '../lib/workflowCopy'
import type { FeedbackKind } from './FeedbackBadge'
import { FieldSettings } from './FieldSettings'
import { FileInfoRows } from './FileInfoRows'

type FieldBlock =
	| { kind: 'row'; field: MetadataField }
	| { kind: 'badges'; fields: MetadataField[] }

function groupDisplayFields(fields: readonly MetadataField[]): FieldBlock[] {
	const blocks: FieldBlock[] = []
	let badges: MetadataField[] | null = null
	for (const field of fields) {
		if (field.variant === 'badge') {
			if (badges === null) {
				badges = []
				blocks.push({ kind: 'badges', fields: badges })
			}
			badges.push(field)
			continue
		}
		badges = null
		blocks.push({ kind: 'row', field })
	}
	return blocks
}

function ValueLines({ value }: { value: string }) {
	const lines = value.split('\n')
	if (lines.length === 1) return <>{value}</>
	let lineStart = 0
	return (
		<>
			{lines.map((line) => {
				const currentStart = lineStart
				lineStart += line.length + 1
				const hasBreak = lineStart <= value.length
				return (
					<span className="metadata-value-line" key={`line-${currentStart}`}>
						{line}
						{hasBreak && (
							<span className="metadata-line-break-mark" aria-hidden="true">
								↵
							</span>
						)}
					</span>
				)
			})}
		</>
	)
}

interface MetadataRowProps {
	field: MetadataField
	value: string
	onCopy: (value: string) => void
}

function MetadataRow({ field, value, onCopy }: MetadataRowProps) {
	const content = (
		<>
			<span className="metadata-row-label">{field.label}</span>
			<span className="metadata-row-value">
				<ValueLines value={value} />
			</span>
		</>
	)
	if (value !== EMPTY_VALUE && value !== '') {
		return (
			<button
				type="button"
				className="metadata-row metadata-row-copyable"
				title={PANEL_COPY_HINT}
				onClick={() => onCopy(value)}
			>
				{content}
			</button>
		)
	}
	return <div className="metadata-row">{content}</div>
}

interface MetadataPanelProps {
	fields: readonly MetadataField[]
	fieldGroups: readonly MetadataFieldGroup[]
	selectedKeys: readonly string[]
	onToggleField: (key: string, checked: boolean) => void
	alwaysOnTop: boolean
	onToggleAlwaysOnTop: (checked: boolean) => void
	followArke: boolean
	onToggleFollowArke: (checked: boolean) => void
	followWindowsExplorer: boolean
	onToggleFollowWindowsExplorer: (checked: boolean) => void
	rememberWindowBounds: boolean
	onToggleRememberWindowBounds: (checked: boolean) => void
	onNavigate: (delta: number) => void
	onFeedback: (kind: FeedbackKind, text: string) => void
	filePath: string | null
	imageBytes: Uint8Array<ArrayBuffer> | null
	metadata: Record<string, unknown> | null
	error: string | null
	loading: boolean
	position: string | null
	showSaveHint: boolean
}

export function MetadataPanel({
	fields,
	fieldGroups,
	selectedKeys,
	onToggleField,
	alwaysOnTop,
	onToggleAlwaysOnTop,
	followArke,
	onToggleFollowArke,
	followWindowsExplorer,
	onToggleFollowWindowsExplorer,
	rememberWindowBounds,
	onToggleRememberWindowBounds,
	onNavigate,
	onFeedback,
	filePath,
	imageBytes,
	metadata,
	error,
	loading,
	position,
	showSaveHint,
}: MetadataPanelProps) {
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

	const handleOpenUrl = useCallback(
		(url: string) => {
			void openExternalUrl(url).catch(() => {
				onFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_OPEN_LINK_FAILED)
			})
		},
		[onFeedback],
	)

	const workflowAvailable = useMemo(
		() => imageBytes !== null && hasCopyableWorkflow(imageBytes),
		[imageBytes],
	)

	const handlePositionWheel = useWheelNavigation(onNavigate)
	const fieldBlocks = metadata === null ? [] : groupDisplayFields(fields)

	return (
		<aside className="metadata-panel">
			<div className="metadata-content">
				{filePath ? (
					<>
						<h2 className="metadata-title">{PANEL_TITLE_METADATA}</h2>
						{error && (
							<p className="metadata-error" role="alert">
								{error}
							</p>
						)}
						{showSaveHint && (
							<p className="metadata-hint">
								{PANEL_SAVE_HINT_PREFIX} <code>{PANEL_SAVE_HINT_NODE}</code>{' '}
								{PANEL_SAVE_HINT_SUFFIX}
							</p>
						)}
						{loading ? (
							<p className="metadata-empty">{LOADING_TEXT}</p>
						) : metadata === null || fields.length === 0 ? (
							error ? null : (
								<p className="metadata-empty">{PANEL_NO_METADATA}</p>
							)
						) : (
							<div className="metadata-list">
								{fieldBlocks.map((block) => {
									if (block.kind === 'badges') {
										return (
											<div
												className="param-badges"
												key={`badges-${block.fields[0]?.key ?? 'empty'}`}
											>
												{block.fields.map((field) => {
													const value = formatValue(
														field.key,
														metadata[field.key],
													)
													if (value === EMPTY_VALUE || value === '') {
														return null
													}
													return (
														<button
															type="button"
															className="param-badge"
															key={field.key}
															title={PANEL_COPY_HINT}
															onClick={() => handleCopy(value)}
														>
															<span className="param-badge-label">
																{field.label}
															</span>
															<span className="param-badge-value">
																<ValueLines value={value} />
															</span>
														</button>
													)
												})}
											</div>
										)
									}
									const { field } = block
									return (
										<MetadataRow
											field={field}
											value={formatValue(field.key, metadata[field.key])}
											onCopy={handleCopy}
											key={field.key}
										/>
									)
								})}
							</div>
						)}
					</>
				) : (
					<>
						{error && (
							<p className="metadata-error" role="alert">
								{error}
							</p>
						)}
						<p className="panel-drop-title">{PANEL_DROP_TITLE}</p>
						<p className="panel-drop-hint">{PANEL_DROP_HINT}</p>
					</>
				)}
				{filePath && (
					<FileInfoRows
						filePath={filePath}
						workflowAvailable={workflowAvailable}
						onCopy={handleCopy}
						onCopyWorkflow={handleCopyWorkflow}
					/>
				)}
				<FieldSettings
					hasFile={filePath !== null}
					fieldGroups={fieldGroups}
					selectedKeys={selectedKeys}
					alwaysOnTop={alwaysOnTop}
					onToggleAlwaysOnTop={onToggleAlwaysOnTop}
					followArke={followArke}
					onToggleFollowArke={onToggleFollowArke}
					followWindowsExplorer={followWindowsExplorer}
					onToggleFollowWindowsExplorer={onToggleFollowWindowsExplorer}
					rememberWindowBounds={rememberWindowBounds}
					onToggleRememberWindowBounds={onToggleRememberWindowBounds}
					onToggleField={onToggleField}
					onCopy={handleCopy}
					onOpenUrl={handleOpenUrl}
				/>
			</div>
			{position && (
				<div className="metadata-position" onWheel={handlePositionWheel}>
					{position}
				</div>
			)}
		</aside>
	)
}
