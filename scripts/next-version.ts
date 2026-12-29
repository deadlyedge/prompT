import { nextCalendarVersion } from '../src/lib/version'
import {
	fetchGithubReleaseTags,
	readGitTags,
	readOriginRepoSlug,
} from './releaseVersions'

// Shares the version sources with scripts/release.ts: origin tags with a
// local-tag fallback, plus GitHub release tags when the API is reachable.
const gitTags = readGitTags()
const releaseTags = await fetchGithubReleaseTags(readOriginRepoSlug())
const versions = [...new Set([...gitTags, ...releaseTags])]

console.log(nextCalendarVersion(new Date(), versions))
