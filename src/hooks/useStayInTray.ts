import { invoke } from '@tauri-apps/api/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FEEDBACK_KIND_ERROR, FEEDBACK_STAY_IN_TRAY_FAILED } from '../constants'
import { stayInTraySetting } from '../lib/settings'
import type { ShowFeedback } from './useFeedback'

export function useStayInTray(showFeedback: ShowFeedback): {
	stayInTray: boolean
	handleToggleStayInTray: (checked: boolean) => void
} {
	const [stayInTray, setStayInTray] = useState<boolean>(() =>
		stayInTraySetting.load(),
	)
	const requestRef = useRef(0)
	const initialRef = useRef(stayInTray)

	const handleToggleStayInTray = useCallback(
		(checked: boolean) => {
			const requestId = ++requestRef.current
			setStayInTray(checked)
			void invoke('set_tray_enabled', { enabled: checked })
				.then(() => {
					if (requestId !== requestRef.current) return
					stayInTraySetting.save(checked)
				})
				.catch(() => {
					if (requestId !== requestRef.current) return
					setStayInTray(!checked)
					stayInTraySetting.save(!checked)
					showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_STAY_IN_TRAY_FAILED)
				})
		},
		[showFeedback],
	)

	useEffect(() => {
		if (!initialRef.current) return
		void invoke('set_tray_enabled', { enabled: true }).catch(() => {
			setStayInTray(false)
			stayInTraySetting.save(false)
			showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_STAY_IN_TRAY_FAILED)
		})
	}, [showFeedback])

	return { stayInTray, handleToggleStayInTray }
}
