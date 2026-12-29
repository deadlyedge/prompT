import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { useCallback, useEffect, useState } from 'react'
import { isSupportedImage } from '../lib/files'
import { loadFollowArke, saveFollowArke } from '../lib/settings'
import type { OpenPath } from './useOpenPath'

// Follow Arke setting: while it is on, the image selected in Arke replaces the
// displayed one.
export function useArkeFollow(openPath: OpenPath): {
	followArke: boolean
	handleToggleFollowArke: (checked: boolean) => void
} {
	const [followArke, setFollowArke] = useState<boolean>(() => loadFollowArke())

	const handleToggleFollowArke = useCallback((checked: boolean) => {
		setFollowArke(checked)
		saveFollowArke(checked)
	}, [])

	useEffect(() => {
		if (!followArke) return
		let disposed = false
		let unlisten: (() => void) | undefined

		const setup = async () => {
			const off = await listen<string>('arke-selection', (event) => {
				const path = event.payload
				// Arke reports any selected file; only images are worth an update.
				if (!path || !isSupportedImage(path)) return
				void openPath(path)
			})
			if (disposed) {
				off()
				return
			}
			unlisten = off
			await invoke('set_arke_watch', { enabled: true })
		}

		void setup().catch((error) => {
			if (disposed) return
			console.error('Failed to follow the Arke selection', error)
		})

		return () => {
			disposed = true
			unlisten?.()
			void invoke('set_arke_watch', { enabled: false }).catch(() => {})
		}
	}, [followArke, openPath])

	return { followArke, handleToggleFollowArke }
}
