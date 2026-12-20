import { readFileSync, writeFileSync } from 'node:fs'
import { normalizeVersion } from '../src/lib/version'

function updateJsonVersion(path: string, semver: string): void {
	const data: unknown = JSON.parse(readFileSync(path, 'utf8'))
	if (typeof data !== 'object' || data === null || Array.isArray(data)) {
		throw new Error(`Unexpected JSON content in ${path}`)
	}
	const record = data as Record<string, unknown>
	record.version = semver
	writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`)
}

function replaceFirst(
	path: string,
	pattern: RegExp,
	replacement: string,
): void {
	const source = readFileSync(path, 'utf8')
	if (!pattern.test(source)) {
		throw new Error(`Version pattern not found in ${path}`)
	}
	const next = source.replace(pattern, replacement)
	if (next !== source) writeFileSync(path, next)
}

// Cargo and Tauri require strict SemVer, which forbids leading zeros in numeric
// components; versions such as 26.12.1 already satisfy it, and any accidental
// leading zeros are normalized for safety.
export function setAppVersion(rawVersion: string): string {
	const version = rawVersion.trim()
	if (!/^[0-9A-Za-z][0-9A-Za-z.+-]*$/.test(version)) {
		throw new Error(`Invalid version: ${version}`)
	}
	const semver = normalizeVersion(version)
	if (semver === null) {
		throw new Error(`Version must look like YY.MM.N or semver: ${version}`)
	}
	updateJsonVersion('package.json', semver)
	updateJsonVersion('src-tauri/tauri.conf.json', semver)
	replaceFirst(
		'src-tauri/Cargo.toml',
		/^version = "[^"]*"/m,
		`version = "${semver}"`,
	)
	replaceFirst(
		'src-tauri/Cargo.lock',
		/(name = "promp-t"\r?\nversion = ")[^"]*(")/,
		`$1${semver}$2`,
	)
	return semver
}

if (import.meta.main) {
	const version = process.argv[2]?.trim()
	if (!version) {
		console.error('Usage: bun scripts/set-version.ts <version>')
		process.exit(1)
	}
	try {
		console.log(`Updated app version to ${setAppVersion(version)}`)
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error))
		process.exit(1)
	}
}
