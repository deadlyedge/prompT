import {
	PANEL_COPY_HINT,
	PANEL_FILENAME_LABEL,
	PANEL_PATH_LABEL,
	PANEL_WORKFLOW_ROW_LABEL,
	PANEL_WORKFLOW_ROW_VALUE,
} from '../constants'
import { basename, dirname } from '../lib/files'

interface FileInfoRowsProps {
	filePath: string
	imageBytes: Uint8Array<ArrayBuffer> | null
	onCopy: (value: string) => void
	onCopyWorkflow: () => void
}

export function FileInfoRows({
	filePath,
	imageBytes,
	onCopy,
	onCopyWorkflow,
}: FileInfoRowsProps) {
	return (
		<div className="exif-file-info">
			<button
				type="button"
				className="exif-row exif-row-copyable"
				title={PANEL_COPY_HINT}
				onClick={() => onCopy(basename(filePath))}
			>
				<span className="exif-row-label">{PANEL_FILENAME_LABEL}</span>
				<span className="exif-row-value">{basename(filePath)}</span>
			</button>
			<button
				type="button"
				className="exif-row exif-row-copyable"
				title={PANEL_COPY_HINT}
				onClick={() => onCopy(dirname(filePath))}
			>
				<span className="exif-row-label">{PANEL_PATH_LABEL}</span>
				<span className="exif-row-value">{dirname(filePath)}</span>
			</button>
			<button
				type="button"
				className="exif-row exif-row-copyable"
				title={PANEL_COPY_HINT}
				disabled={imageBytes === null}
				onClick={onCopyWorkflow}
			>
				<span className="exif-row-label">{PANEL_WORKFLOW_ROW_LABEL}</span>
				<span className="exif-row-value">{PANEL_WORKFLOW_ROW_VALUE}</span>
			</button>
		</div>
	)
}
