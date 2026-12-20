const GITHUB_REMOTE_PATTERNS = [
	/^(?:https?:\/\/|git:\/\/|ssh:\/\/git@)(?:www\.)?github\.com[/:]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/i,
	/^git@github\.com:([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/i,
]

export function parseGithubRepo(remoteUrl: string): string | null {
	const trimmed = remoteUrl.trim()
	for (const pattern of GITHUB_REMOTE_PATTERNS) {
		const match = pattern.exec(trimmed)
		if (match?.[1] && match[2]) return `${match[1]}/${match[2]}`
	}
	return null
}

export function parseRemoteTagRefs(output: string): string[] {
	const tags: string[] = []
	for (const line of output.split(/\r?\n/)) {
		const tabIndex = line.indexOf('\t')
		if (tabIndex === -1) continue
		const ref = line.slice(tabIndex + 1).trim()
		if (!ref.startsWith('refs/tags/')) continue
		const name = ref.slice('refs/tags/'.length).replace(/\^\{\}$/, '')
		if (name !== '') tags.push(name)
	}
	return [...new Set(tags)]
}

export function parseReleaseTags(payload: unknown): string[] {
	if (!Array.isArray(payload)) return []
	const tags: string[] = []
	for (const item of payload) {
		if (typeof item !== 'object' || item === null) continue
		const record = item as Record<string, unknown>
		const tag = record.tag_name
		if (typeof tag === 'string' && tag.trim() !== '') tags.push(tag.trim())
	}
	return tags
}
