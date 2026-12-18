import exifr from 'exifr'

export interface ExifField {
	key: string
	label: string
}

export const EXIF_FIELDS: ExifField[] = [
	{ key: 'Make', label: 'Make' },
	{ key: 'Model', label: 'Model' },
	{ key: 'LensModel', label: 'Lens Model' },
	{ key: 'FocalLength', label: 'Focal Length' },
	{ key: 'FNumber', label: 'F Number' },
	{ key: 'ExposureTime', label: 'Exposure Time' },
	{ key: 'ISO', label: 'ISO' },
	{ key: 'DateTimeOriginal', label: 'Date Taken' },
	{ key: 'ExposureCompensation', label: 'Exposure Compensation' },
	{ key: 'Flash', label: 'Flash' },
	{ key: 'WhiteBalance', label: 'White Balance' },
	{ key: 'ImageWidth', label: 'Image Width' },
	{ key: 'ExifImageWidth', label: 'Exif Image Width' },
	{ key: 'ExifImageHeight', label: 'Image Height' },
	{ key: 'GPSLatitude', label: 'GPS Latitude' },
	{ key: 'GPSLongitude', label: 'GPS Longitude' },
	{ key: 'Software', label: 'Software' },
]

export const DEFAULT_FIELD_KEYS: string[] = [
	'Make',
	'Model',
	'LensModel',
	'FocalLength',
	'FNumber',
	'ExposureTime',
	'ISO',
	'DateTimeOriginal',
]

export const DEFAULT_FIELDS: ExifField[] = EXIF_FIELDS.filter((field) =>
	DEFAULT_FIELD_KEYS.includes(field.key),
)

export async function readExif(
	bytes: Uint8Array,
	keys: string[],
): Promise<Record<string, unknown> | null> {
	try {
		const parsed: unknown = await exifr.parse(bytes, { pick: keys })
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
	if (Number.isNaN(date.getTime())) return '—'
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
		: String(Number(value.toFixed(2)))
}

function formatGeneric(value: unknown): string {
	if (Array.isArray(value)) {
		const parts = value
			.map((item) => formatGeneric(item))
			.filter((item) => item !== '—')
		return parts.length > 0 ? parts.join(', ') : '—'
	}
	if (typeof value === 'number') {
		return Number.isFinite(value) ? trimNumber(value) : '—'
	}
	if (typeof value === 'string') {
		const trimmed = value.trim()
		return trimmed === '' ? '—' : trimmed
	}
	if (typeof value === 'boolean') {
		return value ? 'Yes' : 'No'
	}
	return '—'
}

function formatExposureTime(value: unknown): string {
	const seconds = toNumber(value)
	if (seconds === null || seconds <= 0) return formatGeneric(value)
	if (seconds < 1) return `1/${Math.round(1 / seconds)}`
	return `${trimNumber(seconds)}s`
}

function formatFNumber(value: unknown): string {
	const fNumber = toNumber(value)
	if (fNumber === null) return formatGeneric(value)
	return `f/${trimNumber(fNumber)}`
}

function formatFocalLength(value: unknown): string {
	const focalLength = toNumber(value)
	if (focalLength === null) return formatGeneric(value)
	return `${trimNumber(focalLength)}mm`
}

export function formatValue(key: string, value: unknown): string {
	if (value === null || value === undefined) return '—'
	if (value instanceof Date) return formatDate(value)
	switch (key) {
		case 'ExposureTime':
			return formatExposureTime(value)
		case 'FNumber':
			return formatFNumber(value)
		case 'FocalLength':
			return formatFocalLength(value)
		default:
			return formatGeneric(value)
	}
}
