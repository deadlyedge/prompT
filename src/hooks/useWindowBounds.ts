import {
	availableMonitors,
	getCurrentWindow,
	PhysicalPosition,
	PhysicalSize,
	type Window,
} from '@tauri-apps/api/window'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
	loadRememberWindowBounds,
	loadWindowBounds,
	saveRememberWindowBounds,
	saveWindowBounds,
} from '../lib/settings'
import { isVisibleOnDisplays } from '../lib/windowBounds'

// Window position and size setting: while it is on, the bounds are saved when
// the window closes and restored on the next launch.
export function useWindowBounds(): {
	rememberWindowBounds: boolean
	handleToggleRememberWindowBounds: (checked: boolean) => void
} {
	const [rememberWindowBounds, setRememberWindowBounds] = useState<boolean>(
		() => loadRememberWindowBounds(),
	)
	const enabledRef = useRef(rememberWindowBounds)

	const handleToggleRememberWindowBounds = useCallback((checked: boolean) => {
		enabledRef.current = checked
		setRememberWindowBounds(checked)
		saveRememberWindowBounds(checked)
	}, [])

	useEffect(() => {
		const appWindow = getCurrentWindow()
		let disposed = false
		let unlisten: (() => void) | undefined

		const setup = async () => {
			if (loadRememberWindowBounds()) {
				// Restore failures must not stop the close-time saving below.
				await restoreWindowBounds(appWindow).catch(() => {})
			}
			const off = await appWindow.onCloseRequested(async () => {
				if (!enabledRef.current) return
				await saveCurrentWindowBounds(appWindow).catch(() => {})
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
	const maximized = await appWindow.isMaximized()
	const previous = loadWindowBounds()
	if (maximized && previous !== null) {
		// Keep the last normal geometry so un-maximizing lands where it was.
		saveWindowBounds({ ...previous, maximized: true })
		return
	}
	const position = await appWindow.outerPosition()
	const size = await appWindow.innerSize()
	saveWindowBounds({
		x: position.x,
		y: position.y,
		width: size.width,
		height: size.height,
		maximized,
	})
}
