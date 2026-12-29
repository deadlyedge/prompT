import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { useEffect, useRef } from 'react'
import type { OpenPath } from './useOpenPath'

// Opens image paths handed over by the OS: the startup argument and files sent
// to an already running instance (file manager "Open with").
export function useOpenWith(openPath: OpenPath): void {
	const handledPathRef = useRef<string | null>(null)

	useEffect(() => {
		let disposed = false
		let unlisten: (() => void) | undefined

		const handlePath = (path: string) => {
			// StrictMode mounts twice and a warm path is also kept in the startup
			// state, so skip consecutive duplicates of the path already opened.
			if (handledPathRef.current === path) return
			handledPathRef.current = path
			void openPath(path)
		}

		const setup = async () => {
			const off = await listen<string>('open-path', (event) => {
				if (event.payload) handlePath(event.payload)
			})
			if (disposed) {
				off()
				return
			}
			unlisten = off
			const initial = await invoke<string | null>('initial_open_path')
			if (disposed || initial === null) return
			handlePath(initial)
		}

		void setup().catch((error) => {
			if (disposed) return
			console.error('Failed to read the command line open path', error)
		})

		return () => {
			disposed = true
			unlisten?.()
		}
	}, [openPath])
}
