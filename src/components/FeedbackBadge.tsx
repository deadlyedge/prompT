export type FeedbackKind = 'success' | 'error'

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
				feedback.kind === 'success'
					? 'feedback-badge feedback-badge-success'
					: 'feedback-badge feedback-badge-error'
			}
			role={feedback.kind === 'error' ? 'alert' : 'status'}
		>
			{feedback.text}
		</span>
	)
}
