import { LOADING_TEXT } from '../constants'

// Indeterminate progress: readFile returns the whole buffer with no progress
// callbacks, so there is no percentage to show.
export function LoadingIndicator() {
	return (
		<p className="loading-indicator" role="status" aria-live="polite">
			<span className="loading-spinner" aria-hidden="true" />
			<span>{LOADING_TEXT}</span>
		</p>
	)
}
