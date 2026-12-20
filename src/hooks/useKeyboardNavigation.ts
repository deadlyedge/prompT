import { useEffect } from 'react'
import { NAVIGATION_DELTA_NEXT, NAVIGATION_DELTA_PREVIOUS } from '../constants'

function isEditableTarget(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false
	if (target.isContentEditable) return true
	if (target instanceof HTMLTextAreaElement) return true
	if (target instanceof HTMLSelectElement) return true
	return target instanceof HTMLInputElement && target.type !== 'checkbox'
}

export function useKeyboardNavigation(
	onNavigate: (delta: number) => void,
): void {
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.ctrlKey || event.metaKey || event.altKey) return
			if (isEditableTarget(event.target)) return
			let delta = 0
			if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
				delta = NAVIGATION_DELTA_PREVIOUS
			} else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
				delta = NAVIGATION_DELTA_NEXT
			} else {
				return
			}
			event.preventDefault()
			onNavigate(delta)
		}
		window.addEventListener('keydown', handleKeyDown)
		return () => window.removeEventListener('keydown', handleKeyDown)
	}, [onNavigate])
}
