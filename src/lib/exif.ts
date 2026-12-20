import exifr from 'exifr'
import {
	BOOLEAN_FALSE_LABEL,
	BOOLEAN_TRUE_LABEL,
	EMPTY_VALUE,
	EXIF_KEYS,
	EXPOSURE_SECONDS_SUFFIX,
	F_NUMBER_PREFIX,
	FOCAL_LENGTH_SUFFIX,
	MAX_DECIMAL_PLACES,
} from '../constants'

export async function readExif(
	bytes: Uint8Array,
	keys: readonly string[],
): Promise<Record<string, unknown> | null> {
	try {
		const parsed: unknown = await exifr.parse(bytes, { pick: [...keys] })
		if (typeof parsed !== 'object' || parsed === null) return null
		const record = parsed as Record<string, unknown>
		const hasValue = keys.some(
			(key) => record[key] !== undefined && record[key] !== null,
		)
		return hasValue ? record : null
	} catch {
		return null
	}
}

function pad(value: number): string {
	return String(value).padStart(2, '0')
}

function formatDate(date: Date): string {
	if (Number.isNaN(date.getTime())) return EMPTY_VALUE
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function toNumber(value: unknown): number | null {
	if (typeof value === 'number' && Number.isFinite(value)) return value
	if (typeof value === 'string' && value.trim() !== '') {
		const parsed = Number(value)
		if (Number.isFinite(parsed)) return parsed
	}
	return null
}

function trimNumber(value: number): string {
	return Number.isInteger(value)
		? String(value)
		: String(Number(value.toFixed(MAX_DECIMAL_PLACES)))
}

function formatGeneric(value: unknown): string {
	if (Array.isArray(value)) {
		const parts = value
			.map((item) => formatGeneric(item))
			.filter((item) => item !== EMPTY_VALUE)
		return parts.length > 0 ? parts.join(', ') : EMPTY_VALUE
	}
	if (typeof value === 'number') {
		return Number.isFinite(value) ? trimNumber(value) : EMPTY_VALUE
	}
	if (typeof value === 'string') {
		const trimmed = value.trim()
		return trimmed === '' ? EMPTY_VALUE : trimmed
	}
	if (typeof value === 'boolean') {
		return value ? BOOLEAN_TRUE_LABEL : BOOLEAN_FALSE_LABEL
	}
	return EMPTY_VALUE
}

function formatExposureTime(value: unknown): string {
	const seconds = toNumber(value)
	if (seconds === null || seconds <= 0) return formatGeneric(value)
	if (seconds < 1) return `1/${Math.round(1 / seconds)}`
	return `${trimNumber(seconds)}${EXPOSURE_SECONDS_SUFFIX}`
}

function formatFNumber(value: unknown): string {
	const fNumber = toNumber(value)
	if (fNumber === null) return formatGeneric(value)
	return `${F_NUMBER_PREFIX}${trimNumber(fNumber)}`
}

function formatFocalLength(value: unknown): string {
	const focalLength = toNumber(value)
	if (focalLength === null) return formatGeneric(value)
	return `${trimNumber(focalLength)}${FOCAL_LENGTH_SUFFIX}`
}

export function formatValue(key: string, value: unknown): string {
	if (value === null || value === undefined) return EMPTY_VALUE
	if (value instanceof Date) return formatDate(value)
	switch (key) {
		case EXIF_KEYS.exposureTime:
			return formatExposureTime(value)
		case EXIF_KEYS.fNumber:
			return formatFNumber(value)
		case EXIF_KEYS.focalLength:
			return formatFocalLength(value)
		default:
			return formatGeneric(value)
	}
}
