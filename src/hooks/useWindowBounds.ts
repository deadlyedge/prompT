import { invoke } from '@tauri-apps/api/core'
import {
	availableMonitors,
	getCurrentWindow,
	PhysicalPosition,
	PhysicalSize,
	primaryMonitor,
	type Window,
} from '@tauri-apps/api/window'
import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_WINDOW_HEIGHT, DEFAULT_WINDOW_WIDTH } from '../constants'
import {
	loadWindowBounds,
	rememberWindowBoundsSetting,
	saveWindowBounds,
} from '../lib/settings'
import {
	centeredWindowBounds,
	isVisibleOnDisplays,
	type WindowBounds,
} from '../lib/windowBounds'

// Window position and size setting: while it is on, the bounds are saved when
// the window closes and restored on the next launch. The same close handler
// hides the window to the tray while staying in the tray is enabled, and
// closing forgets the displayed image (unlike minimizing or hiding).
export function useWindowBounds(
	stayInTray: boolean,
	onClose: () => void,
): {
	rememberWindowBounds: boolean
	handleToggleRememberWindowBounds: (checked: boolean) => void
} {
	const [rememberWindowBounds, setRememberWindowBounds] = useState<boolean>(
		() => rememberWindowBoundsSetting.load(),
	)
	const enabledRef = useRef(rememberWindowBounds)
	const stayInTrayRef = useRef(stayInTray)
	stayInTrayRef.current = stayInTray
	const onCloseRef = useRef(onClose)
	onCloseRef.current = onClose

	const handleToggleRememberWindowBounds = useCallback((checked: boolean) => {
		enabledRef.current = checked
		setRememberWindowBounds(checked)
		rememberWindowBoundsSetting.save(checked)
	}, [])

	useEffect(() => {
		const appWindow = getCurrentWindow()
		let disposed = false
		let unlisten: (() => void) | undefined

		const setup = async () => {
			// A --hidden autostart launch stays in the tray while the tray is on.
			const startHidden = await invoke<boolean>('started_hidden').catch(
				() => false,
			)
			try {
				if (rememberWindowBoundsSetting.load()) {
					// Restore failures must not stop the close-time saving below.
					await restoreWindowBounds(appWindow).catch(() => {})
				}
			} finally {
				// The window starts hidden so the first paint already has its restored
				// bounds; show it even when restoring failed, unless it was launched
				// hidden into the tray.
				if (!(startHidden && stayInTrayRef.current)) {
					await appWindow.show().catch(() => {})
				}
			}
			const off = await appWindow.onCloseRequested(async (event) => {
				// The Tauri helper destroys the window once this handler resolves
				// unless preventDefault was called before the first await.
				if (stayInTrayRef.current) event.preventDefault()
				if (enabledRef.current) {
					await saveCurrentWindowBounds(appWindow).catch(() => {})
				}
				if (stayInTrayRef.current) {
					// Closing forgets the image; hiding (minimize, tray, shortcut) keeps it.
					onCloseRef.current()
					await appWindow.hide().catch(() => {})
				}
			})
			if (disposed) {
				off()
				return
			}
			unlisten = off
		}

		void setup().catch((error) => {
			if (disposed) return
			console.error('Failed to persist the window bounds', error)
		})

		return () => {
			disposed = true
			unlisten?.()
		}
	}, [])

	return { rememberWindowBounds, handleToggleRememberWindowBounds }
}

async function restoreWindowBounds(appWindow: Window): Promise<void> {
	const bounds = loadWindowBounds()
	if (bounds === null) return
	const monitors = await availableMonitors()
	const displays = monitors.map((monitor) => ({
		x: monitor.position.x,
		y: monitor.position.y,
		width: monitor.size.width,
		height: monitor.size.height,
	}))
	// Skip geometry saved on a monitor that is no longer attached.
	if (isVisibleOnDisplays(bounds, displays)) {
		await appWindow.setSize(new PhysicalSize(bounds.width, bounds.height))
		await appWindow.setPosition(new PhysicalPosition(bounds.x, bounds.y))
	}
	if (bounds.maximized) await appWindow.maximize()
}

async function saveCurrentWindowBounds(appWindow: Window): Promise<void> {
	if (await appWindow.isMaximized()) {
		// Keep the last normal geometry so un-maximizing lands where it was; with
		// no saved geometry (the first close happens while maximized), fall back
		// to a default window centered on the primary monitor's work area.
		const normal = loadWindowBounds() ?? (await defaultNormalBounds())
		if (normal !== null) saveWindowBounds({ ...normal, maximized: true })
		return
	}
	const position = await appWindow.outerPosition()
	const size = await appWindow.innerSize()
	saveWindowBounds({
		x: position.x,
		y: position.y,
		width: size.width,
		height: size.height,
		maximized: false,
	})
}

async function defaultNormalBounds(): Promise<WindowBounds | null> {
	try {
		const monitor = await primaryMonitor()
		if (monitor === null) return null
		const area = monitor.workArea
		return centeredWindowBounds(
			{
				x: area.position.x,
				y: area.position.y,
				width: area.size.width,
				height: area.size.height,
			},
			DEFAULT_WINDOW_WIDTH,
			DEFAULT_WINDOW_HEIGHT,
			true,
		)
	} catch {
		return null
	}
}
