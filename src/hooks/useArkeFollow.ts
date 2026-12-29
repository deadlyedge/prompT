import { ARKE_SELECTION_EVENT } from '../constants'
import { loadFollowArke, saveFollowArke } from '../lib/settings'
import { useFollowSelection } from './useFollowSelection'
import type { OpenPath } from './useOpenPath'

// Follow Arke setting: while it is on, the image selected in Arke replaces the
// displayed one.
export function useArkeFollow(openPath: OpenPath): {
	followArke: boolean
	handleToggleFollowArke: (checked: boolean) => void
} {
	const { enabled, handleToggle } = useFollowSelection(openPath, {
		event: ARKE_SELECTION_EVENT,
		command: 'set_arke_watch',
		load: loadFollowArke,
		save: saveFollowArke,
		errorMessage: 'Failed to follow the Arke selection',
	})
	return { followArke: enabled, handleToggleFollowArke: handleToggle }
}
