import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
	parseGithubRepo,
	parseReleaseTags,
	parseRemoteTagRefs,
} from '../src/lib/release'
import { nextCalendarVersion, normalizeVersion } from '../src/lib/version'
import { setAppVersion } from './set-version'

const VERSION_FILES = [
	'package.json',
	'src-tauri/tauri.conf.json',
	'src-tauri/Cargo.toml',
	'src-tauri/Cargo.lock',
]

type ReleaseOptions = {
	dryRun: boolean
	help: boolean
	version?: string
}

function printHelp(): void {
	console.log(`Usage: bun run release [options]

Computes the next YY.MM.N version from origin tags and GitHub releases, syncs
the local version files, commits the bump, and pushes main plus the release tag
that triggers the GitHub Actions build.

Options:
  --version <version>  Override the computed version (for example 26.12.5)
  --dry-run            Print the release plan without changing files or pushing
  -h, --help           Show this help`)
}

function parseOptions(args: readonly string[]): ReleaseOptions {
	const options: ReleaseOptions = { dryRun: false, help: false }
	for (let index = 0; index < args.length; index += 1) {
		const arg = args[index]
		if (arg === '--dry-run') {
			options.dryRun = true
		} else if (arg === '--help' || arg === '-h') {
			options.help = true
		} else if (arg === '--version') {
			const value = args[index + 1]
			if (!value) throw new Error('--version requires a value')
			options.version = value
			index += 1
		} else if (arg?.startsWith('--version=')) {
			options.version = arg.slice('--version='.length)
		} else {
			throw new Error(`Unknown argument: ${arg ?? ''}`)
		}
	}
	return options
}

function git(
	args: readonly string[],
	options: { inherit?: boolean } = {},
): string {
	const result = spawnSync('git', [...args], {
		encoding: 'utf8',
		stdio: options.inherit ? 'inherit' : 'pipe',
	})
	if (result.error) throw result.error
	if (result.status !== 0) {
		const details = options.inherit ? '' : (result.stderr ?? '').trim()
		throw new Error(
			`git ${args.join(' ')} failed${details ? `\n${details}` : ''}`,
		)
	}
	return (result.stdout ?? '').trim()
}

function gitSucceeds(args: readonly string[]): boolean {
	const result = spawnSync('git', [...args], { stdio: 'ignore' })
	return result.status === 0
}

function readCurrentVersion(): string | null {
	try {
		const data: unknown = JSON.parse(readFileSync('package.json', 'utf8'))
		if (typeof data !== 'object' || data === null || Array.isArray(data)) {
			return null
		}
		const version = (data as Record<string, unknown>).version
		return typeof version === 'string' && version.trim() !== ''
			? version.trim()
			: null
	} catch {
		return null
	}
}

async function fetchReleaseTags(repoSlug: string): Promise<string[]> {
	const headers: Record<string, string> = {
		Accept: 'application/vnd.github+json',
		'User-Agent': 'promp-t-release',
	}
	const token = process.env.GITHUB_TOKEN
	if (token) headers.Authorization = `Bearer ${token}`
	try {
		const response = await fetch(
			`https://api.github.com/repos/${repoSlug}/releases?per_page=100`,
			{ headers },
		)
		if (!response.ok) {
			console.warn(
				`Could not load GitHub releases (${response.status}); using remote tags only.`,
			)
			return []
		}
		return parseReleaseTags(await response.json())
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		console.warn(
			`Could not load GitHub releases: ${message}; using remote tags only.`,
		)
		return []
	}
}

async function release(options: ReleaseOptions): Promise<void> {
	if (options.help) {
		printHelp()
		return
	}

	const dirty = git(['status', '--porcelain', '--untracked-files=no'])
	if (dirty !== '') {
		throw new Error(
			'Working tree has uncommitted changes. Commit or stash them before releasing.',
		)
	}

	const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'])
	if (branch !== 'main') {
		throw new Error(`Release must run from main (current branch: ${branch}).`)
	}

	const remoteUrl = git(['remote', 'get-url', 'origin'])
	const repoSlug = parseGithubRepo(remoteUrl)
	if (repoSlug === null) {
		console.warn(
			`Could not parse a GitHub repository from origin URL: ${remoteUrl}`,
		)
	}

	console.log('Fetching remote tags and releases...')
	git(['fetch', 'origin', '--tags', '--prune'])

	const divergence = git([
		'rev-list',
		'--left-right',
		'--count',
		'HEAD...origin/main',
	])
	const [, behindRaw = '0'] = divergence.split(/\s+/)
	if (Number.parseInt(behindRaw, 10) > 0) {
		throw new Error(
			'Local main is behind origin/main. Pull the latest changes before releasing.',
		)
	}

	const remoteTags = parseRemoteTagRefs(
		git(['ls-remote', '--tags', '--refs', 'origin']),
	)
	const releaseTags = repoSlug === null ? [] : await fetchReleaseTags(repoSlug)
	const currentVersion = readCurrentVersion()
	const versions = [
		...new Set([
			...remoteTags,
			...releaseTags,
			...(currentVersion === null ? [] : [`v${currentVersion}`]),
		]),
	]

	const releaseVersion = options.version
		? options.version.trim().replace(/^v/i, '')
		: nextCalendarVersion(new Date(), versions)
	const semver = normalizeVersion(releaseVersion)
	if (semver === null) {
		throw new Error(
			`Version must look like YY.MM.N or semver: ${releaseVersion}`,
		)
	}
	const tag = `v${releaseVersion}`
	const blockedTags = [`v${releaseVersion}`, `v${semver}`].filter(
		(candidate, index, list) => list.indexOf(candidate) === index,
	)
	for (const candidate of blockedTags) {
		if (remoteTags.includes(candidate)) {
			throw new Error(
				`Tag ${candidate} already exists on origin. Choose another version with --version.`,
			)
		}
	}

	console.log(
		`${options.version ? 'Override' : 'Next calendar'} version: ${tag} (remote versions checked: ${versions.length})`,
	)

	if (options.dryRun) {
		console.log(
			`Dry run: would update ${VERSION_FILES.join(', ')}, commit, push ${branch}, and push tag ${tag}.`,
		)
		return
	}

	const applied = setAppVersion(releaseVersion)
	console.log(`Updated app version files to ${applied}`)

	const changedFiles = git(['diff', '--name-only', '--', ...VERSION_FILES])
	if (changedFiles === '') {
		console.log('Version files already match; no version commit needed.')
	} else {
		git(['add', '--', ...VERSION_FILES])
		git(['commit', '-m', `chore: release ${tag}`], { inherit: true })
	}

	console.log(`Pushing ${branch} to origin...`)
	git(['push', 'origin', `HEAD:${branch}`], { inherit: true })

	const head = git(['rev-parse', 'HEAD'])
	if (gitSucceeds(['rev-parse', '--verify', '--quiet', `refs/tags/${tag}`])) {
		const tagCommit = git(['rev-parse', `refs/tags/${tag}^{commit}`])
		if (tagCommit !== head) {
			throw new Error(
				`Local tag ${tag} already exists and does not point to HEAD. Delete it or use --version.`,
			)
		}
		console.log(`Tag ${tag} already exists locally; pushing it.`)
	} else {
		git(['tag', '-a', tag, '-m', `promp-t ${tag}`])
	}
	git(['push', 'origin', tag], { inherit: true })

	console.log(`Released ${tag}.`)
	if (repoSlug !== null) {
		console.log(
			`GitHub Actions: https://github.com/${repoSlug}/actions/workflows/release.yml`,
		)
	}
}

try {
	const options = parseOptions(process.argv.slice(2))
	await release(options)
} catch (error) {
	console.error(
		`Release failed: ${error instanceof Error ? error.message : String(error)}`,
	)
	process.exit(1)
}
