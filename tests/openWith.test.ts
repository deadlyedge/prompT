import { describe, expect, test } from 'bun:test'
import { shouldHandleOpenPath } from '../src/lib/openWith'

describe('shouldHandleOpenPath', () => {
	test('skips the duplicate delivery while the same path is displayed', () => {
		expect(shouldHandleOpenPath('C:/a.png', 'C:/a.png', 'C:/a.png')).toBe(false)
	})

	test('handles a path that differs from the last handled one', () => {
		expect(shouldHandleOpenPath(null, undefined, 'C:/a.png')).toBe(true)
		expect(shouldHandleOpenPath('C:/a.png', 'C:/a.png', 'C:/b.png')).toBe(true)
	})

	test('handles reopening a path after navigating away', () => {
		expect(shouldHandleOpenPath('C:/a.png', 'C:/b.png', 'C:/a.png')).toBe(true)
	})

	test('handles the handled path when it is no longer displayed', () => {
		expect(shouldHandleOpenPath('C:/a.png', undefined, 'C:/a.png')).toBe(true)
	})
})
