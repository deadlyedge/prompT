import { invoke } from '@tauri-apps/api/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
	FEEDBACK_KIND_ERROR,
	FEEDBACK_TOGGLE_SHORTCUT_FAILED,
} from '../constants'
import {
	toggleShortcutBindingSetting,
	toggleShortcutSetting,
} from '../lib/settings'
import { isValidAccelerator } from '../lib/shortcut'
import type { ShowFeedback } from './useFeedback'

export function useToggleShortcut(showFeedback: ShowFeedback): {
	toggleShortcut: boolean
	shortcut: string
	handleToggleShortcut: (checked: boolean) => void
	handleChangeShortcut: (accelerator: string) => void
} {
	const [toggleShortcut, setToggleShortcut] = useState<boolean>(() =>
		toggleShortcutSetting.load(),
	)
	const [shortcut, setShortcut] = useState<string>(() =>
		toggleShortcutBindingSetting.load(),
	)
	const requestRef = useRef(0)
	const enabledRef = useRef(toggleShortcut)
	const shortcutRef = useRef(shortcut)
	enabledRef.current = toggleShortcut
	shortcutRef.current = shortcut
	const initialRef = useRef({
		enabled: toggleShortcut,
		shortcut,
	})

	const handleToggleShortcut = useCallback(
		(checked: boolean) => {
			const requestId = ++requestRef.current
			setToggleShortcut(checked)
			void invoke('set_toggle_shortcut', {
				enabled: checked,
				accelerator: shortcutRef.current,
			})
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

	// A conflict while registering the new binding rolls the shown and stored
	// shortcut back; the previous binding stays registered in Rust.
	const handleChangeShortcut = useCallback(
		(accelerator: string) => {
			if (!isValidAccelerator(accelerator)) return
			const previous = shortcutRef.current
			if (accelerator === previous) return
			const requestId = ++requestRef.current
			shortcutRef.current = accelerator
			setShortcut(accelerator)
			toggleShortcutBindingSetting.save(accelerator)
			if (!enabledRef.current) return
			void invoke('set_toggle_shortcut', {
				enabled: true,
				accelerator,
			}).catch(() => {
				if (requestId !== requestRef.current) return
				shortcutRef.current = previous
				setShortcut(previous)
				toggleShortcutBindingSetting.save(previous)
				showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_TOGGLE_SHORTCUT_FAILED)
			})
		},
		[showFeedback],
	)

	useEffect(() => {
		if (!initialRef.current.enabled) return
		void invoke('set_toggle_shortcut', {
			enabled: true,
			accelerator: initialRef.current.shortcut,
		}).catch(() => {
			setToggleShortcut(false)
			toggleShortcutSetting.save(false)
			showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_TOGGLE_SHORTCUT_FAILED)
		})
	}, [showFeedback])

	return {
		toggleShortcut,
		shortcut,
		handleToggleShortcut,
		handleChangeShortcut,
	}
}
