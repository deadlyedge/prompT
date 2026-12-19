import { FEEDBACK_KIND_ERROR, FEEDBACK_KIND_SUCCESS } from '../constants'

export type FeedbackKind =
	typeof FEEDBACK_KIND_SUCCESS | typeof FEEDBACK_KIND_ERROR

export interface FeedbackMessage {
	kind: FeedbackKind
	text: string
}

interface FeedbackBadgeProps {
	feedback: FeedbackMessage | null
}

export function FeedbackBadge({ feedback }: FeedbackBadgeProps) {
	if (feedback === null) return null
	return (
		<span
			className={
				feedback.kind === FEEDBACK_KIND_SUCCESS
					? 'feedback-badge feedback-badge-success'
					: 'feedback-badge feedback-badge-error'
			}
			role={feedback.kind === FEEDBACK_KIND_ERROR ? 'alert' : 'status'}
		>
			{feedback.text}
		</span>
	)
}
