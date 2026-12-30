import { useEffect, useState } from 'react'
import {
	APP_RELEASES_DISPLAY,
	APP_RELEASES_URL,
	APP_REPO_DISPLAY,
	APP_REPO_URL,
	APP_VERSION,
	ARIA_COPY_PREFIX,
	ARIA_OPEN_ARKE_REPO,
	ARIA_OPEN_GITHUB,
	ARIA_OPEN_RELEASES,
	ARKE_REPO_DISPLAY,
	ARKE_REPO_URL,
	type MetadataFieldGroup,
	PANEL_COPY_HINT,
	PANEL_OPEN_HINT,
	SETTINGS_ABOUT_TITLE,
	SETTINGS_ALWAYS_ON_TOP_LABEL,
	SETTINGS_FIELDS_TITLE,
	SETTINGS_FOLLOW_ARKE_HINT,
	SETTINGS_FOLLOW_ARKE_LABEL,
	SETTINGS_FOLLOW_WINDOWS_EXPLORER_HINT,
	SETTINGS_FOLLOW_WINDOWS_EXPLORER_LABEL,
	SETTINGS_GITHUB_LABEL,
	SETTINGS_LAUNCH_AT_LOGIN_HINT,
	SETTINGS_LAUNCH_AT_LOGIN_LABEL,
	SETTINGS_RELEASES_LABEL,
	SETTINGS_REMEMBER_WINDOW_BOUNDS_HINT,
	SETTINGS_REMEMBER_WINDOW_BOUNDS_LABEL,
	SETTINGS_SHORTCUT_CHANGE_HINT,
	SETTINGS_STAY_IN_TRAY_HINT,
	SETTINGS_STAY_IN_TRAY_LABEL,
	SETTINGS_TITLE,
	SETTINGS_TOGGLE_SHORTCUT_HINT,
	SETTINGS_TOGGLE_SHORTCUT_LABEL,
	SETTINGS_TOGGLE_SHORTCUT_RECORDING,
	SETTINGS_TOGGLE_SHORTCUT_RECORDING_HINT,
	SETTINGS_VERSION_LABEL,
} from '../constants'
import { acceleratorFromKeyEvent, formatShortcut } from '../lib/shortcut'

export interface SettingsProps {
	alwaysOnTop: boolean
	onToggleAlwaysOnTop: (checked: boolean) => void
	stayInTray: boolean
	onToggleStayInTray: (checked: boolean) => void
	launchAtLogin: boolean
	onToggleLaunchAtLogin: (checked: boolean) => void
	toggleShortcut: boolean
	onToggleShortcut: (checked: boolean) => void
	shortcut: string
	onChangeShortcut: (accelerator: string) => void
	followArke: boolean
	onToggleFollowArke: (checked: boolean) => void
	followWindowsExplorer: boolean
	onToggleFollowWindowsExplorer: (checked: boolean) => void
	rememberWindowBounds: boolean
	onToggleRememberWindowBounds: (checked: boolean) => void
}

interface FieldSettingsProps {
	hasFile: boolean
	settings: SettingsProps
	fieldGroups: readonly MetadataFieldGroup[]
	selectedKeys: readonly string[]
	onToggleField: (key: string, checked: boolean) => void
	onCopy: (value: string) => void
	onOpenUrl: (url: string) => void
}

export function FieldSettings({
	hasFile,
	settings,
	fieldGroups,
	selectedKeys,
	onToggleField,
	onCopy,
	onOpenUrl,
}: FieldSettingsProps) {
	const {
		alwaysOnTop,
		onToggleAlwaysOnTop,
		stayInTray,
		onToggleStayInTray,
		launchAtLogin,
		onToggleLaunchAtLogin,
		toggleShortcut,
		onToggleShortcut,
		shortcut,
		onChangeShortcut,
		followArke,
		onToggleFollowArke,
		followWindowsExplorer,
		onToggleFollowWindowsExplorer,
		rememberWindowBounds,
		onToggleRememberWindowBounds,
	} = settings
	const versionLabel = `v${APP_VERSION}`
	const selected = new Set(selectedKeys)
	const [settingsOpen, setSettingsOpen] = useState(!hasFile)
	const [recordingShortcut, setRecordingShortcut] = useState(false)

	useEffect(() => {
		setSettingsOpen(!hasFile)
	}, [hasFile])

	useEffect(() => {
		if (!recordingShortcut) return
		const handleKeyDown = (event: KeyboardEvent) => {
			// Capture phase: keep recorded keys away from arrow-key navigation.
			event.preventDefault()
			event.stopPropagation()
			if (event.repeat) return
			if (
				event.code === 'Escape' &&
				!event.ctrlKey &&
				!event.altKey &&
				!event.shiftKey &&
				!event.metaKey
			) {
				setRecordingShortcut(false)
				return
			}
			const accelerator = acceleratorFromKeyEvent(event)
			if (accelerator === null) return
			setRecordingShortcut(false)
			onChangeShortcut(accelerator)
		}
		window.addEventListener('keydown', handleKeyDown, true)
		return () => window.removeEventListener('keydown', handleKeyDown, true)
	}, [recordingShortcut, onChangeShortcut])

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
				<label className="field-option">
					<input
						type="checkbox"
						checked={stayInTray}
						onChange={(event) =>
							onToggleStayInTray(event.currentTarget.checked)
						}
					/>
					<span>{SETTINGS_STAY_IN_TRAY_LABEL}</span>
				</label>
				<p className="settings-hint">{SETTINGS_STAY_IN_TRAY_HINT}</p>
				<label className="field-option">
					<input
						type="checkbox"
						checked={launchAtLogin}
						onChange={(event) =>
							onToggleLaunchAtLogin(event.currentTarget.checked)
						}
					/>
					<span>{SETTINGS_LAUNCH_AT_LOGIN_LABEL}</span>
				</label>
				<p className="settings-hint">{SETTINGS_LAUNCH_AT_LOGIN_HINT}</p>
				<label className="field-option">
					<input
						type="checkbox"
						checked={toggleShortcut}
						onChange={(event) => onToggleShortcut(event.currentTarget.checked)}
					/>
					<span>{SETTINGS_TOGGLE_SHORTCUT_LABEL}</span>
				</label>
				<div className="shortcut-row">
					<button
						type="button"
						className={
							recordingShortcut
								? 'shortcut-button shortcut-button-recording'
								: 'shortcut-button'
						}
						title={SETTINGS_SHORTCUT_CHANGE_HINT}
						aria-label={SETTINGS_SHORTCUT_CHANGE_HINT}
						onClick={() => setRecordingShortcut((value) => !value)}
						onBlur={() => setRecordingShortcut(false)}
					>
						{recordingShortcut
							? SETTINGS_TOGGLE_SHORTCUT_RECORDING
							: formatShortcut(shortcut)}
					</button>
				</div>
				<p className="settings-hint">
					{recordingShortcut
						? SETTINGS_TOGGLE_SHORTCUT_RECORDING_HINT
						: SETTINGS_TOGGLE_SHORTCUT_HINT}
				</p>
				<label className="field-option">
					<input
						type="checkbox"
						checked={followArke}
						onChange={(event) =>
							onToggleFollowArke(event.currentTarget.checked)
						}
					/>
					<span>{SETTINGS_FOLLOW_ARKE_LABEL}</span>
				</label>
				<p className="settings-hint">
					{SETTINGS_FOLLOW_ARKE_HINT}{' '}
					<button
						type="button"
						className="settings-link"
						title={PANEL_OPEN_HINT}
						aria-label={ARIA_OPEN_ARKE_REPO}
						onClick={() => onOpenUrl(ARKE_REPO_URL)}
					>
						{ARKE_REPO_DISPLAY}
					</button>
				</p>
				<label className="field-option">
					<input
						type="checkbox"
						checked={followWindowsExplorer}
						onChange={(event) =>
							onToggleFollowWindowsExplorer(event.currentTarget.checked)
						}
					/>
					<span>{SETTINGS_FOLLOW_WINDOWS_EXPLORER_LABEL}</span>
				</label>
				<p className="settings-hint">{SETTINGS_FOLLOW_WINDOWS_EXPLORER_HINT}</p>
				<label className="field-option">
					<input
						type="checkbox"
						checked={rememberWindowBounds}
						onChange={(event) =>
							onToggleRememberWindowBounds(event.currentTarget.checked)
						}
					/>
					<span>{SETTINGS_REMEMBER_WINDOW_BOUNDS_LABEL}</span>
				</label>
				<p className="settings-hint">{SETTINGS_REMEMBER_WINDOW_BOUNDS_HINT}</p>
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
				<div className="settings-divider" />
				<div className="settings-section-title">{SETTINGS_ABOUT_TITLE}</div>
				<div className="settings-info">
					<button
						type="button"
						className="metadata-row metadata-row-copyable"
						title={PANEL_COPY_HINT}
						aria-label={`${ARIA_COPY_PREFIX} ${SETTINGS_VERSION_LABEL}`}
						onClick={() => onCopy(versionLabel)}
					>
						<span className="metadata-row-label">{SETTINGS_VERSION_LABEL}</span>
						<span className="metadata-row-value">{versionLabel}</span>
					</button>
					<button
						type="button"
						className="metadata-row metadata-row-copyable"
						title={PANEL_OPEN_HINT}
						aria-label={ARIA_OPEN_GITHUB}
						onClick={() => onOpenUrl(APP_REPO_URL)}
					>
						<span className="metadata-row-label">{SETTINGS_GITHUB_LABEL}</span>
						<span className="metadata-row-value">{APP_REPO_DISPLAY}</span>
					</button>
					<button
						type="button"
						className="metadata-row metadata-row-copyable"
						title={PANEL_OPEN_HINT}
						aria-label={ARIA_OPEN_RELEASES}
						onClick={() => onOpenUrl(APP_RELEASES_URL)}
					>
						<span className="metadata-row-label">
							{SETTINGS_RELEASES_LABEL}
						</span>
						<span className="metadata-row-value">{APP_RELEASES_DISPLAY}</span>
					</button>
				</div>
			</div>
		</details>
	)
}
