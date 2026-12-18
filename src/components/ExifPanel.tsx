import type { ExifField } from '../lib/exif'
import { formatValue } from '../lib/exif'

interface ExifPanelProps {
	fields: ExifField[]
	allFields: ExifField[]
	selectedKeys: string[]
	onToggleField: (key: string, checked: boolean) => void
	exif: Record<string, unknown> | null
	error: string | null
	position: string | null
}

export function ExifPanel({
	fields,
	allFields,
	selectedKeys,
	onToggleField,
	exif,
	error,
	position,
}: ExifPanelProps) {
	const selected = new Set(selectedKeys)
	return (
		<aside className="exif-panel">
			<div className="exif-content">
				<h2 className="exif-title">Metadata</h2>
				{error && (
					<p className="exif-error" role="alert">
						{error}
					</p>
				)}
				{exif === null ? (
					error ? null : (
						<p className="exif-empty">No MetaData</p>
					)
				) : (
					<dl className="exif-list">
						{fields.map((field) => (
							<div className="exif-row" key={field.key}>
								<dt>{field.label}</dt>
								<dd>{formatValue(field.key, exif[field.key])}</dd>
							</div>
						))}
					</dl>
				)}
				<details className="field-settings">
					<summary className="field-settings-title">字段</summary>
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
			</div>
			{position && <div className="exif-position">{position}</div>}
		</aside>
	)
}
