import { useCallback, useEffect, useRef } from 'react'
import {
	NAVIGATION_DELTA_NEXT,
	NAVIGATION_DELTA_PREVIOUS,
	WHEEL_DELTA_MODE_LINE,
	WHEEL_DELTA_MODE_PAGE,
	WHEEL_GESTURE_IDLE_MS,
	WHEEL_LINE_DELTA_PX,
	WHEEL_NAVIGATION_THRESHOLD,
	WHEEL_PAGE_DELTA_PX,
} from '../constants'

export interface WheelDeltaLike {
	readonly deltaY: number
	readonly deltaMode: number
}

export interface WheelGestureState {
	accumulatedDelta: number
	locked: boolean
}

export type WheelNavigationDelta =
	typeof NAVIGATION_DELTA_PREVIOUS | 0 | typeof NAVIGATION_DELTA_NEXT

export function createWheelGestureState(): WheelGestureState {
	return { accumulatedDelta: 0, locked: false }
}

export function resetWheelGesture(state: WheelGestureState): void {
	state.accumulatedDelta = 0
	state.locked = false
}

export function normalizeWheelDelta(deltaY: number, deltaMode: number): number {
	if (deltaMode === WHEEL_DELTA_MODE_LINE) return deltaY * WHEEL_LINE_DELTA_PX
	if (deltaMode === WHEEL_DELTA_MODE_PAGE) return deltaY * WHEEL_PAGE_DELTA_PX
	return deltaY
}

export function resolveWheelDirection(
	state: WheelGestureState,
	deltaY: number,
	deltaMode: number,
): WheelNavigationDelta {
	if (state.locked) return 0
	const delta = normalizeWheelDelta(deltaY, deltaMode)
	if (!Number.isFinite(delta) || delta === 0) return 0
	if (
		state.accumulatedDelta !== 0 &&
		Math.sign(state.accumulatedDelta) !== Math.sign(delta)
	) {
		state.accumulatedDelta = 0
	}
	state.accumulatedDelta += delta
	if (Math.abs(state.accumulatedDelta) < WHEEL_NAVIGATION_THRESHOLD) return 0
	const direction =
		state.accumulatedDelta > 0
			? NAVIGATION_DELTA_NEXT
			: NAVIGATION_DELTA_PREVIOUS
	state.accumulatedDelta = 0
	state.locked = true
	return direction
}

export function useWheelNavigation(
	onNavigate: (delta: number) => void,
): (event: WheelDeltaLike) => void {
	const stateRef = useRef<WheelGestureState>(createWheelGestureState())
	const idleTimerRef = useRef<number | null>(null)

	useEffect(() => {
		return () => {
			if (idleTimerRef.current !== null) {
				window.clearTimeout(idleTimerRef.current)
				idleTimerRef.current = null
			}
		}
	}, [])

	return useCallback(
		(event: WheelDeltaLike) => {
			if (event.deltaY === 0) return
			const direction = resolveWheelDirection(
				stateRef.current,
				event.deltaY,
				event.deltaMode,
			)
			if (idleTimerRef.current !== null) {
				window.clearTimeout(idleTimerRef.current)
			}
			idleTimerRef.current = window.setTimeout(() => {
				resetWheelGesture(stateRef.current)
				idleTimerRef.current = null
			}, WHEEL_GESTURE_IDLE_MS)
			if (direction !== 0) onNavigate(direction)
		},
		[onNavigate],
	)
}
