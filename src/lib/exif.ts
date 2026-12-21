import exifr from 'exifr'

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
