export function nextCalendarVersion(
	now: Date,
	versions: readonly string[],
): string {
	const year = String(now.getUTCFullYear() % 100).padStart(2, '0')
	const month = String(now.getUTCMonth() + 1).padStart(2, '0')
	const prefix = `${year}.${month}`
	const prefixWithDot = `${prefix}.`
	let highest = 0

	for (const rawVersion of versions) {
		const version = rawVersion.trim().replace(/^v/i, '')
		if (!version.startsWith(prefixWithDot)) continue
		const suffix = version.slice(prefixWithDot.length)
		if (!/^\d+$/.test(suffix)) continue
		const value = Number.parseInt(suffix, 10)
		if (Number.isSafeInteger(value)) highest = Math.max(highest, value)
	}

	return `${prefix}.${highest + 1}`
}
