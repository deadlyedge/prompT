import { WINDOWS_EXPLORER_SELECTION_EVENT } from '../constants'
import {
	loadFollowWindowsExplorer,
	saveFollowWindowsExplorer,
} from '../lib/settings'
import { useFollowSelection } from './useFollowSelection'
import type { OpenPath } from './useOpenPath'

// Follow Windows Explorer setting: while it is on, the image selected in the
// foreground Explorer window replaces the displayed one.
export function useWindowsExplorerFollow(openPath: OpenPath): {
	followWindowsExplorer: boolean
	handleToggleFollowWindowsExplorer: (checked: boolean) => void
} {
	const { enabled, handleToggle } = useFollowSelection(openPath, {
		event: WINDOWS_EXPLORER_SELECTION_EVENT,
		command: 'set_windows_explorer_watch',
		load: loadFollowWindowsExplorer,
		save: saveFollowWindowsExplorer,
		errorMessage: 'Failed to follow the Windows Explorer selection',
	})
	return {
		followWindowsExplorer: enabled,
		handleToggleFollowWindowsExplorer: handleToggle,
	}
}
