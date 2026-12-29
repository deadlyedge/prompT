import { ARKE_SELECTION_EVENT, FEEDBACK_FOLLOW_ARKE_FAILED } from '../constants'
import { followArkeSetting } from '../lib/settings'
import type { ShowFeedback } from './useFeedback'
import { useFollowSelection } from './useFollowSelection'
import type { OpenPath } from './useOpenPath'

// Follow Arke setting: while it is on, the image selected in Arke replaces the
// displayed one.
export function useArkeFollow(
	openPath: OpenPath,
	showFeedback: ShowFeedback,
): {
	followArke: boolean
	handleToggleFollowArke: (checked: boolean) => void
} {
	const { enabled, handleToggle } = useFollowSelection(openPath, showFeedback, {
		event: ARKE_SELECTION_EVENT,
		command: 'set_arke_watch',
		setting: followArkeSetting,
		errorMessage: FEEDBACK_FOLLOW_ARKE_FAILED,
	})
	return { followArke: enabled, handleToggleFollowArke: handleToggle }
}
