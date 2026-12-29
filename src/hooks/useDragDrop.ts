import { getCurrentWebview } from '@tauri-apps/api/webview'
import { useEffect } from 'react'
import type { OpenPath } from './useOpenPath'

export function useDragDrop(openPath: OpenPath): void {
	useEffect(() => {
		let disposed = false
		let unlisten: (() => void) | undefined

		const setup = async () => {
			const off = await getCurrentWebview().onDragDropEvent((event) => {
				if (event.payload.type !== 'drop') return
				const path = event.payload.paths[0]
				if (!path) return
				void openPath(path)
			})
			if (disposed) {
				off()
				return
			}
			unlisten = off
		}

		void setup().catch((error) => {
			if (disposed) return
			console.error('Failed to register drag and drop handler', error)
		})
		return () => {
			disposed = true
			unlisten?.()
		}
	}, [openPath])
}
