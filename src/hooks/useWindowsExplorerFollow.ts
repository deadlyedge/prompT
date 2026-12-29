import {
	FEEDBACK_FOLLOW_WINDOWS_EXPLORER_FAILED,
	WINDOWS_EXPLORER_SELECTION_EVENT,
} from '../constants'
import { followWindowsExplorerSetting } from '../lib/settings'
import type { ShowFeedback } from './useFeedback'
import { useFollowSelection } from './useFollowSelection'
import type { OpenPath } from './useOpenPath'

// Follow Windows Explorer setting: while it is on, the image selected in the
// foreground Explorer window replaces the displayed one.
export function useWindowsExplorerFollow(
	openPath: OpenPath,
	showFeedback: ShowFeedback,
): {
	followWindowsExplorer: boolean
	handleToggleFollowWindowsExplorer: (checked: boolean) => void
} {
	const { enabled, handleToggle } = useFollowSelection(openPath, showFeedback, {
		event: WINDOWS_EXPLORER_SELECTION_EVENT,
		command: 'set_windows_explorer_watch',
		setting: followWindowsExplorerSetting,
		errorMessage: FEEDBACK_FOLLOW_WINDOWS_EXPLORER_FAILED,
	})
	return {
		followWindowsExplorer: enabled,
		handleToggleFollowWindowsExplorer: handleToggle,
	}
}
