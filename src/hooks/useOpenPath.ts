import { useCallback } from 'react'
import { FEEDBACK_KIND_ERROR } from '../constants'
import { validateDroppedPath } from '../lib/dropValidation'
import { isFilePath } from '../lib/files'
import type { ShowFeedback } from './useFeedback'

export type OpenPath = (path: string) => Promise<void>

// Single entry for paths handed over by the OS (drag and drop, command line),
// so validation and failure feedback stay identical.
export function useOpenPath(
	selectFile: (path: string) => Promise<void>,
	showFeedback: ShowFeedback,
): OpenPath {
	return useCallback(
		async (path: string) => {
			const result = await validateDroppedPath(path, isFilePath)
			if (!result.ok) {
				showFeedback(FEEDBACK_KIND_ERROR, result.message)
				return
			}
			await selectFile(result.path)
		},
		[selectFile, showFeedback],
	)
}
