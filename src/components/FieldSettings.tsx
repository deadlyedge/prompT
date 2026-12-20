import { useEffect, useState } from 'react'
import {
	type MetadataFieldGroup,
	SETTINGS_ALWAYS_ON_TOP_LABEL,
	SETTINGS_FIELDS_TITLE,
	SETTINGS_TITLE,
} from '../constants'

interface FieldSettingsProps {
	hasFile: boolean
	fieldGroups: readonly MetadataFieldGroup[]
	selectedKeys: readonly string[]
	alwaysOnTop: boolean
	onToggleAlwaysOnTop: (checked: boolean) => void
	onToggleField: (key: string, checked: boolean) => void
}

export function FieldSettings({
	hasFile,
	fieldGroups,
	selectedKeys,
	alwaysOnTop,
	onToggleAlwaysOnTop,
	onToggleField,
}: FieldSettingsProps) {
	const selected = new Set(selectedKeys)
	const [settingsOpen, setSettingsOpen] = useState(!hasFile)

	useEffect(() => {
		setSettingsOpen(!hasFile)
	}, [hasFile])

	return (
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
				<div className="settings-section-title">{SETTINGS_FIELDS_TITLE}</div>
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
	)
}
