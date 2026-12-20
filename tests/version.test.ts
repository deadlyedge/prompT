import { describe, expect, test } from 'bun:test'
import { nextCalendarVersion } from '../src/lib/version'

describe('nextCalendarVersion', () => {
	test('increments the highest version for the current UTC month', () => {
		const now = new Date(Date.UTC(2026, 11, 20))
		expect(
			nextCalendarVersion(now, [
				'v26.12.0001',
				'v26.12.2',
				'v26.11.9',
				'v26.13.1',
				'v0.1.0',
			]),
		).toBe('26.12.3')
	})

	test('starts at 1 when the month has no versions', () => {
		expect(nextCalendarVersion(new Date(Date.UTC(2026, 0, 5)), [])).toBe(
			'26.01.1',
		)
	})

	test('handles release tags with and without a leading v', () => {
		const now = new Date(Date.UTC(2026, 11, 20))
		expect(
			nextCalendarVersion(now, ['v26.12.3', '26.12.4-beta', 'v26.12.4']),
		).toBe('26.12.5')
	})

	test('ignores malformed version suffixes', () => {
		const now = new Date(Date.UTC(2026, 11, 20))
		expect(
			nextCalendarVersion(now, ['v26.12.', 'v26.12.abc', 'v26.12.3']),
		).toBe('26.12.4')
	})
})
