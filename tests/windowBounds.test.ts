import { describe, expect, test } from 'bun:test'
import {
	centeredWindowBounds,
	isVisibleOnDisplays,
	parseWindowBounds,
} from '../src/lib/windowBounds'

describe('window bounds parsing', () => {
	test('parses a saved rectangle and maximized flag', () => {
		expect(
			parseWindowBounds(
				'{"x":120,"y":80,"width":800,"height":600,"maximized":true}',
			),
		).toEqual({ x: 120, y: 80, width: 800, height: 600, maximized: true })
	})

	test('rejects missing, malformed, or non-positive bounds', () => {
		expect(parseWindowBounds(null)).toBeNull()
		expect(parseWindowBounds('not json')).toBeNull()
		expect(parseWindowBounds('[]')).toBeNull()
		expect(parseWindowBounds('{"x":0,"y":0,"width":0,"height":600}')).toBeNull()
		expect(
			parseWindowBounds('{"x":0,"y":0,"width":800,"height":"600"}'),
		).toBeNull()
		expect(parseWindowBounds('{"x":0,"y":0,"width":800,"height":600}')).toEqual(
			{ x: 0, y: 0, width: 800, height: 600, maximized: false },
		)
	})
})

describe('window bounds monitor visibility', () => {
	const primary = { x: 0, y: 0, width: 1920, height: 1080 }

	test('accepts bounds overlapping a monitor', () => {
		expect(
			isVisibleOnDisplays({ x: 100, y: 100, width: 800, height: 600 }, [
				primary,
			]),
		).toBe(true)
	})

	test('rejects bounds on a detached monitor', () => {
		expect(
			isVisibleOnDisplays({ x: 3000, y: 100, width: 800, height: 600 }, [
				primary,
			]),
		).toBe(false)
	})

	test('rejects bounds with only a sliver on screen', () => {
		expect(
			isVisibleOnDisplays({ x: 1900, y: 100, width: 800, height: 600 }, [
				primary,
			]),
		).toBe(false)
	})
})

describe('centered window bounds', () => {
	test('centers the default size inside the work area', () => {
		expect(
			centeredWindowBounds(
				{ x: 0, y: 0, width: 1920, height: 1040 },
				800,
				600,
				true,
			),
		).toEqual({ x: 560, y: 220, width: 800, height: 600, maximized: true })
	})

	test('clamps the size to a small work area and respects its offset', () => {
		expect(
			centeredWindowBounds(
				{ x: 100, y: 50, width: 640, height: 480 },
				800,
				600,
				false,
			),
		).toEqual({ x: 100, y: 50, width: 640, height: 480, maximized: false })
	})
})
