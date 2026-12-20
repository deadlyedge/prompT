import { getCurrentWebview } from '@tauri-apps/api/webview'
import { useEffect } from 'react'
import {
	FEEDBACK_KIND_ERROR,
	FEEDBACK_UNSUPPORTED_FILE_TYPE,
} from '../constants'
import { getExtension, isFilePath, isSupportedImage } from '../lib/files'
import type { ShowFeedback } from './useFeedback'

export function useDragDrop(
	selectDroppedFile: (path: string) => Promise<void>,
	showFeedback: ShowFeedback,
): void {
	useEffect(() => {
		let disposed = false
		let unlisten: (() => void) | undefined

		const handleDrop = async (path: string) => {
			if (!isSupportedImage(path)) {
				const extension = getExtension(path)
				showFeedback(
					FEEDBACK_KIND_ERROR,
					extension
						? `${FEEDBACK_UNSUPPORTED_FILE_TYPE}: .${extension}`
						: FEEDBACK_UNSUPPORTED_FILE_TYPE,
				)
				return
			}
			const isFile = await isFilePath(path).catch(() => false)
			if (!isFile) {
				showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_UNSUPPORTED_FILE_TYPE)
				return
			}
			await selectDroppedFile(path)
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
