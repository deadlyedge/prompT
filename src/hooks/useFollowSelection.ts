import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { useCallback, useEffect, useState } from 'react'
import { isSupportedImage } from '../lib/files'
import type { OpenPath } from './useOpenPath'

export interface FollowSelectionOptions {
	event: string
	command: string
	load: () => boolean
	save: (enabled: boolean) => void
	errorMessage: string
}

// Follow setting shared by the file manager integrations: while it is on, the
// file reported by the manager replaces the displayed image.
export function useFollowSelection(
	openPath: OpenPath,
	{ event, command, load, save, errorMessage }: FollowSelectionOptions,
): {
	enabled: boolean
	handleToggle: (checked: boolean) => void
} {
	const [enabled, setEnabled] = useState<boolean>(() => load())

	const handleToggle = useCallback(
		(checked: boolean) => {
			setEnabled(checked)
			save(checked)
		},
		[save],
	)

	useEffect(() => {
		if (!enabled) return
		let disposed = false
		let unlisten: (() => void) | undefined

		const setup = async () => {
			const off = await listen<string>(event, (payload) => {
				const path = payload.payload
				// File managers report any selection; only images are worth an update.
				if (!path || !isSupportedImage(path)) return
				void openPath(path)
			})
			if (disposed) {
				off()
				return
			}
			unlisten = off
			await invoke(command, { enabled: true })
		}

		void setup().catch((error) => {
			if (disposed) return
			console.error(errorMessage, error)
		})

		return () => {
			disposed = true
			unlisten?.()
			void invoke(command, { enabled: false }).catch(() => {})
		}
	}, [enabled, openPath, event, command, errorMessage])

	return { enabled, handleToggle }
}
