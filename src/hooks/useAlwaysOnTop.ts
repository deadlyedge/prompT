import { getCurrentWindow } from '@tauri-apps/api/window'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
	FEEDBACK_ALWAYS_ON_TOP_FAILED,
	FEEDBACK_KIND_ERROR,
} from '../constants'
import { alwaysOnTopSetting } from '../lib/settings'
import type { ShowFeedback } from './useFeedback'

export function useAlwaysOnTop(showFeedback: ShowFeedback): {
	alwaysOnTop: boolean
	handleToggleAlwaysOnTop: (checked: boolean) => void
} {
	const [alwaysOnTop, setAlwaysOnTop] = useState<boolean>(() =>
		alwaysOnTopSetting.load(),
	)
	const requestRef = useRef(0)
	const initialRef = useRef(alwaysOnTop)

	const handleToggleAlwaysOnTop = useCallback(
		(checked: boolean) => {
			const requestId = ++requestRef.current
			setAlwaysOnTop(checked)
			void getCurrentWindow()
				.setAlwaysOnTop(checked)
				.then(() => {
					if (requestId !== requestRef.current) return
					alwaysOnTopSetting.save(checked)
				})
				.catch(() => {
					if (requestId !== requestRef.current) return
					setAlwaysOnTop(!checked)
					alwaysOnTopSetting.save(!checked)
					showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_ALWAYS_ON_TOP_FAILED)
				})
		},
		[showFeedback],
	)

	useEffect(() => {
		if (!initialRef.current) return
		void getCurrentWindow()
			.setAlwaysOnTop(true)
			.catch(() => {
				setAlwaysOnTop(false)
				alwaysOnTopSetting.save(false)
				showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_ALWAYS_ON_TOP_FAILED)
			})
	}, [showFeedback])

	return { alwaysOnTop, handleToggleAlwaysOnTop }
}
