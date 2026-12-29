import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { useCallback, useEffect, useState } from 'react'
import { FEEDBACK_KIND_ERROR, FOLLOW_ERROR_EVENT } from '../constants'
import { isSupportedImage } from '../lib/files'
import type { BooleanSetting } from '../lib/settings'
import type { ShowFeedback } from './useFeedback'
import type { OpenPath } from './useOpenPath'

export interface FollowSelectionOptions {
	event: string
	command: string
	setting: BooleanSetting
	errorMessage: string
}

function combineUnlisten(first: () => void, second: () => void): () => void {
	return () => {
		first()
		second()
	}
}

// Follow setting shared by the file manager integrations: while it is on, the
// file reported by the manager replaces the displayed image. A failed start
// reverts the checkbox and reports the error through the feedback badge.
export function useFollowSelection(
	openPath: OpenPath,
	showFeedback: ShowFeedback,
	{ event, command, setting, errorMessage }: FollowSelectionOptions,
): {
	enabled: boolean
	handleToggle: (checked: boolean) => void
} {
	const [enabled, setEnabled] = useState<boolean>(() => setting.load())

	const revert = useCallback(() => {
		// Keep the persisted flag and checkbox in line with the watcher state.
		setEnabled(false)
		setting.save(false)
		showFeedback(FEEDBACK_KIND_ERROR, errorMessage)
	}, [setting, errorMessage, showFeedback])

	const handleToggle = useCallback(
		(checked: boolean) => {
			setEnabled(checked)
			setting.save(checked)
		},
		[setting],
	)

	useEffect(() => {
		if (!enabled) return
		let disposed = false
		let unlisten: (() => void) | undefined

		const setup = async () => {
			const offSelection = await listen<string>(event, (payload) => {
				const path = payload.payload
				// File managers report any selection; only images are worth an update.
				if (!path || !isSupportedImage(path)) return
				void openPath(path)
			})
			const offError = await listen<string>(FOLLOW_ERROR_EVENT, (payload) => {
				// The poll thread could not open this manager's channel.
				if (payload.payload !== event) return
				revert()
			})
			if (disposed) {
				combineUnlisten(offSelection, offError)()
				return
			}
			unlisten = combineUnlisten(offSelection, offError)
			await invoke(command, { enabled: true })
		}

		void setup().catch((error) => {
			if (disposed) return
			console.error(errorMessage, error)
			revert()
		})

		return () => {
			disposed = true
			unlisten?.()
			void invoke(command, { enabled: false }).catch(() => {})
		}
	}, [enabled, openPath, event, command, errorMessage, revert])

	return { enabled, handleToggle }
}
