import { describe, expect, test } from 'bun:test'
import {
	BOOLEAN_FALSE_LABEL,
	BOOLEAN_TRUE_LABEL,
	EMPTY_VALUE,
	EXIF_KEYS,
} from '../src/constants'
import { formatValue } from '../src/lib/format'

describe('formatValue', () => {
	test('formats empty values', () => {
		expect(formatValue(EXIF_KEYS.make, null)).toBe(EMPTY_VALUE)
		expect(formatValue(EXIF_KEYS.make, undefined)).toBe(EMPTY_VALUE)
		expect(formatValue(EXIF_KEYS.make, '')).toBe(EMPTY_VALUE)
		expect(formatValue(EXIF_KEYS.make, Number.NaN)).toBe(EMPTY_VALUE)
	})

	test('formats camera fields', () => {
		expect(formatValue(EXIF_KEYS.exposureTime, 0.004)).toBe('1/250')
		expect(formatValue(EXIF_KEYS.exposureTime, '0.004')).toBe('1/250')
		expect(formatValue(EXIF_KEYS.exposureTime, 2)).toBe('2s')
		expect(formatValue(EXIF_KEYS.fNumber, 2.8)).toBe('f/2.8')
		expect(formatValue(EXIF_KEYS.fNumber, '2.8')).toBe('f/2.8')
		expect(formatValue(EXIF_KEYS.focalLength, 50)).toBe('50mm')
	})

	test('formats booleans, arrays, dates, and generic values', () => {
		expect(formatValue(EXIF_KEYS.iso, true)).toBe(BOOLEAN_TRUE_LABEL)
		expect(formatValue(EXIF_KEYS.iso, false)).toBe(BOOLEAN_FALSE_LABEL)
		expect(formatValue(EXIF_KEYS.make, [1, null, 'x'])).toBe('1, x')
		expect(formatValue(EXIF_KEYS.make, new Date(2020, 0, 2, 3, 4, 5))).toBe(
			'2020-01-02 03:04:05',
		)
		expect(formatValue(EXIF_KEYS.make, new Date('invalid'))).toBe(EMPTY_VALUE)
		expect(formatValue('Other', '  value  ')).toBe('value')
	})
})
