import { describe, expect, test } from 'bun:test'
import {
	NAVIGATION_DELTA_NEXT,
	NAVIGATION_DELTA_PREVIOUS,
	WHEEL_DELTA_MODE_LINE,
	WHEEL_DELTA_MODE_PAGE,
	WHEEL_LINE_DELTA_PX,
	WHEEL_NAVIGATION_THRESHOLD,
	WHEEL_PAGE_DELTA_PX,
} from '../src/constants'
import {
	createWheelGestureState,
	normalizeWheelDelta,
	resetWheelGesture,
	resolveWheelDirection,
} from '../src/lib/wheelNavigation'

describe('normalizeWheelDelta', () => {
	test('normalizes pixel, line, and page deltas', () => {
		expect(normalizeWheelDelta(10, 0)).toBe(10)
		expect(normalizeWheelDelta(3, WHEEL_DELTA_MODE_LINE)).toBe(
			3 * WHEEL_LINE_DELTA_PX,
		)
		expect(normalizeWheelDelta(1, WHEEL_DELTA_MODE_PAGE)).toBe(
			WHEEL_PAGE_DELTA_PX,
		)
	})
})

describe('resolveWheelDirection', () => {
	test('accumulates small deltas until the threshold is reached', () => {
		const state = createWheelGestureState()
		expect(
			resolveWheelDirection(state, WHEEL_NAVIGATION_THRESHOLD - 1, 0),
		).toBe(0)
		expect(resolveWheelDirection(state, 1, 0)).toBe(NAVIGATION_DELTA_NEXT)
		expect(state.locked).toBe(true)
	})

	test('ignores events while locked and resumes after reset', () => {
		const state = createWheelGestureState()
		expect(resolveWheelDirection(state, WHEEL_NAVIGATION_THRESHOLD, 0)).toBe(
			NAVIGATION_DELTA_NEXT,
		)
		expect(resolveWheelDirection(state, WHEEL_NAVIGATION_THRESHOLD, 0)).toBe(0)

		resetWheelGesture(state)
		expect(resolveWheelDirection(state, -WHEEL_NAVIGATION_THRESHOLD, 0)).toBe(
			NAVIGATION_DELTA_PREVIOUS,
		)
	})

	test('resets partial accumulation when direction reverses', () => {
		const state = createWheelGestureState()
		expect(resolveWheelDirection(state, 30, 0)).toBe(0)
		expect(resolveWheelDirection(state, -30, 0)).toBe(0)
		expect(resolveWheelDirection(state, -10, 0)).toBe(NAVIGATION_DELTA_PREVIOUS)
	})

	test('normalizes line-mode deltas before thresholding', () => {
		const state = createWheelGestureState()
		expect(resolveWheelDirection(state, 2, WHEEL_DELTA_MODE_LINE)).toBe(0)
		expect(resolveWheelDirection(state, 1, WHEEL_DELTA_MODE_LINE)).toBe(
			NAVIGATION_DELTA_NEXT,
		)
	})

	test('ignores zero and non-finite deltas', () => {
		const state = createWheelGestureState()
		expect(resolveWheelDirection(state, 0, 0)).toBe(0)
		expect(resolveWheelDirection(state, Number.NaN, 0)).toBe(0)
	})
})
