import {
	ARIA_COPY_PREFIX,
	PANEL_COPY_HINT,
	PANEL_FILENAME_LABEL,
	PANEL_PATH_LABEL,
	PANEL_WORKFLOW_ROW_LABEL,
	PANEL_WORKFLOW_ROW_VALUE,
} from '../constants'
import { basename, dirname } from '../lib/files'

interface FileInfoRowsProps {
	filePath: string
	workflowAvailable: boolean
	onCopy: (value: string) => void
	onCopyWorkflow: () => void
}

export function FileInfoRows({
	filePath,
	workflowAvailable,
	onCopy,
	onCopyWorkflow,
}: FileInfoRowsProps) {
	return (
		<div className="metadata-file-info">
			<button
				type="button"
				className="metadata-row metadata-row-copyable"
				title={PANEL_COPY_HINT}
				aria-label={`${ARIA_COPY_PREFIX} ${PANEL_FILENAME_LABEL}`}
				onClick={() => onCopy(basename(filePath))}
			>
				<span className="metadata-row-label">{PANEL_FILENAME_LABEL}</span>
				<span className="metadata-row-value">{basename(filePath)}</span>
			</button>
			<button
				type="button"
				className="metadata-row metadata-row-copyable"
				title={PANEL_COPY_HINT}
				aria-label={`${ARIA_COPY_PREFIX} ${PANEL_PATH_LABEL}`}
				onClick={() => onCopy(dirname(filePath))}
			>
				<span className="metadata-row-label">{PANEL_PATH_LABEL}</span>
				<span className="metadata-row-value">{dirname(filePath)}</span>
			</button>
			{workflowAvailable && (
				<button
					type="button"
					className="metadata-row metadata-row-copyable"
					title={PANEL_COPY_HINT}
					aria-label={PANEL_WORKFLOW_ROW_VALUE}
					onClick={onCopyWorkflow}
				>
					<span className="metadata-row-label">{PANEL_WORKFLOW_ROW_LABEL}</span>
					<span className="metadata-row-value">{PANEL_WORKFLOW_ROW_VALUE}</span>
				</button>
			)}
		</div>
	)
}
