import { readFileSync, writeFileSync } from 'node:fs'

const version = process.argv[2]?.trim()
if (!version) {
	console.error('Usage: bun scripts/set-version.ts <version>')
	process.exit(1)
}
if (!/^[0-9A-Za-z][0-9A-Za-z.+-]*$/.test(version)) {
	console.error(`Invalid version: ${version}`)
	process.exit(1)
}

// Cargo and Tauri require strict SemVer, which forbids leading zeros in numeric
// components; versions such as 26.12.1 already satisfy it, and any accidental
// leading zeros are normalized for safety.
function toSemver(releaseVersion: string): string | null {
	const match = /^(\d+)\.(\d+)\.(\d+)([-+].*)?$/.exec(releaseVersion)
	if (!match) return null
	const stripZeros = (part: string | undefined): string =>
		(part ?? '').replace(/^0+(?=\d)/, '')
	return `${stripZeros(match[1])}.${stripZeros(match[2])}.${stripZeros(match[3])}${match[4] ?? ''}`
}

const semver = toSemver(version.replace(/^v/, ''))
if (semver === null) {
	console.error(`Version must look like YY.MM.N or semver: ${version}`)
	process.exit(1)
}

function updateJsonVersion(path: string): void {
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
	const next = source.replace(pattern, replacement)
	if (next === source) {
		throw new Error(`Version pattern not found in ${path}`)
	}
	writeFileSync(path, next)
}

updateJsonVersion('package.json')
updateJsonVersion('src-tauri/tauri.conf.json')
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
console.log(`Updated app version to ${semver}`)
