import { invoke } from '@tauri-apps/api/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
	FEEDBACK_KIND_ERROR,
	FEEDBACK_TOGGLE_SHORTCUT_FAILED,
} from '../constants'
import { toggleShortcutSetting } from '../lib/settings'
import type { ShowFeedback } from './useFeedback'

export function useToggleShortcut(showFeedback: ShowFeedback): {
	toggleShortcut: boolean
	handleToggleShortcut: (checked: boolean) => void
} {
	const [toggleShortcut, setToggleShortcut] = useState<boolean>(() =>
		toggleShortcutSetting.load(),
	)
	const requestRef = useRef(0)
	const initialRef = useRef(toggleShortcut)

	const handleToggleShortcut = useCallback(
		(checked: boolean) => {
			const requestId = ++requestRef.current
			setToggleShortcut(checked)
			void invoke('set_toggle_shortcut', { enabled: checked })
				.then(() => {
					if (requestId !== requestRef.current) return
					toggleShortcutSetting.save(checked)
				})
				.catch(() => {
					if (requestId !== requestRef.current) return
					setToggleShortcut(!checked)
					toggleShortcutSetting.save(!checked)
					showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_TOGGLE_SHORTCUT_FAILED)
				})
		},
		[showFeedback],
	)

	useEffect(() => {
		if (!initialRef.current) return
		void invoke('set_toggle_shortcut', { enabled: true }).catch(() => {
			setToggleShortcut(false)
			toggleShortcutSetting.save(false)
			showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_TOGGLE_SHORTCUT_FAILED)
		})
	}, [showFeedback])

	return { toggleShortcut, handleToggleShortcut }
}
