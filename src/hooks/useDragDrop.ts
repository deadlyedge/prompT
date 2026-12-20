import { getCurrentWebview } from '@tauri-apps/api/webview'
import { useEffect } from 'react'
import { FEEDBACK_KIND_ERROR } from '../constants'
import { validateDroppedPath } from '../lib/dropValidation'
import { isFilePath } from '../lib/files'
import type { ShowFeedback } from './useFeedback'

export function useDragDrop(
	selectDroppedFile: (path: string) => Promise<void>,
	showFeedback: ShowFeedback,
): void {
	useEffect(() => {
		let disposed = false
		let unlisten: (() => void) | undefined

		const handleDrop = async (path: string) => {
			const result = await validateDroppedPath(path, isFilePath)
			if (!result.ok) {
				showFeedback(FEEDBACK_KIND_ERROR, result.message)
				return
			}
			await selectDroppedFile(result.path)
		}

		const setup = async () => {
			const off = await getCurrentWebview().onDragDropEvent((event) => {
				if (event.payload.type !== 'drop') return
				const path = event.payload.paths[0]
				if (!path) return
				void handleDrop(path)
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
	}, [selectDroppedFile, showFeedback])
}
