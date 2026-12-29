import { invoke } from '@tauri-apps/api/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
	FEEDBACK_KIND_ERROR,
	FEEDBACK_LAUNCH_AT_LOGIN_FAILED,
} from '../constants'
import { launchAtLoginSetting } from '../lib/settings'
import type { ShowFeedback } from './useFeedback'

export function useLaunchAtLogin(showFeedback: ShowFeedback): {
	launchAtLogin: boolean
	handleToggleLaunchAtLogin: (checked: boolean) => void
} {
	const [launchAtLogin, setLaunchAtLogin] = useState<boolean>(() =>
		launchAtLoginSetting.load(),
	)
	const requestRef = useRef(0)

	const handleToggleLaunchAtLogin = useCallback(
		(checked: boolean) => {
			const requestId = ++requestRef.current
			setLaunchAtLogin(checked)
			void invoke('set_autostart', { enabled: checked })
				.then(() => {
					if (requestId !== requestRef.current) return
					launchAtLoginSetting.save(checked)
				})
				.catch(() => {
					if (requestId !== requestRef.current) return
					setLaunchAtLogin(!checked)
					launchAtLoginSetting.save(!checked)
					showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_LAUNCH_AT_LOGIN_FAILED)
				})
		},
		[showFeedback],
	)

	// The OS entry is the source of truth: a moved executable or a manually
	// removed entry corrects the stored flag on launch.
	useEffect(() => {
		let disposed = false
		void invoke<boolean>('autostart_enabled')
			.then((enabled) => {
				if (disposed || enabled === launchAtLoginSetting.load()) return
				launchAtLoginSetting.save(enabled)
				setLaunchAtLogin(enabled)
			})
			.catch((error) => {
				console.error('Failed to read the launch at login state', error)
			})
		return () => {
			disposed = true
		}
	}, [])

	return { launchAtLogin, handleToggleLaunchAtLogin }
}
