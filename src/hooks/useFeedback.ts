import { useCallback, useEffect, useRef, useState } from 'react'
import type { FeedbackKind, FeedbackMessage } from '../components/FeedbackBadge'
import { FEEDBACK_DURATION_MS } from '../constants'

export type ShowFeedback = (kind: FeedbackKind, text: string) => void

export function useFeedback(): {
	feedback: FeedbackMessage | null
	showFeedback: ShowFeedback
} {
	const [feedback, setFeedback] = useState<FeedbackMessage | null>(null)
	const timerRef = useRef<number | null>(null)

	const showFeedback = useCallback<ShowFeedback>((kind, text) => {
		if (timerRef.current !== null) {
			window.clearTimeout(timerRef.current)
		}
		setFeedback({ kind, text })
		timerRef.current = window.setTimeout(() => {
			setFeedback(null)
			timerRef.current = null
		}, FEEDBACK_DURATION_MS)
	}, [])

	useEffect(() => {
		return () => {
			if (timerRef.current !== null) {
				window.clearTimeout(timerRef.current)
				timerRef.current = null
			}
		}
	}, [])

	return { feedback, showFeedback }
}
