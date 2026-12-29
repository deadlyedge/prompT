import { execFileSync } from 'node:child_process'
import {
	parseGithubRepo,
	parseReleaseTags,
	parseRemoteTagRefs,
} from '../src/lib/release'

function gitOutput(args: readonly string[]): string | null {
	try {
		return execFileSync('git', [...args], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
		})
	} catch {
		return null
	}
}

export function readOriginRepoSlug(): string | null {
	const output = gitOutput(['remote', 'get-url', 'origin'])
	return output === null ? null : parseGithubRepo(output)
}

// Origin tags are the source of truth; local tags are the offline fallback.
export function readGitTags(): string[] {
	const remote = gitOutput(['ls-remote', '--tags', '--refs', 'origin'])
	if (remote !== null) return parseRemoteTagRefs(remote)
	const local = gitOutput(['tag', '-l', 'v*'])
	if (local === null) return []
	return local
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line !== '')
}

// GitHub releases also cover tags that exist only as release objects.
export async function fetchGithubReleaseTags(
	repoSlug: string | null,
): Promise<string[]> {
	if (repoSlug === null) return []
	const headers: Record<string, string> = {
		Accept: 'application/vnd.github+json',
		'User-Agent': 'promp-t-release',
	}
	const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN
	if (token) headers.Authorization = `Bearer ${token}`
	try {
		const response = await fetch(
			`https://api.github.com/repos/${repoSlug}/releases?per_page=100`,
			{ headers },
		)
		if (!response.ok) {
			console.warn(
				`Could not load GitHub releases (${response.status}); using git tags only.`,
			)
			return []
		}
		return parseReleaseTags(await response.json())
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		console.warn(
			`Could not load GitHub releases: ${message}; using git tags only.`,
		)
		return []
	}
}
