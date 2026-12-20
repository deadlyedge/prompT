import { describe, expect, test } from 'bun:test'
import {
	parseGithubRepo,
	parseReleaseTags,
	parseRemoteTagRefs,
} from '../src/lib/release'

describe('parseGithubRepo', () => {
	test('parses https and ssh GitHub remotes', () => {
		expect(parseGithubRepo('https://github.com/deadlyedge/prompT.git')).toBe(
			'deadlyedge/prompT',
		)
		expect(parseGithubRepo('git@github.com:deadlyedge/prompT.git')).toBe(
			'deadlyedge/prompT',
		)
		expect(parseGithubRepo('ssh://git@github.com/deadlyedge/prompT')).toBe(
			'deadlyedge/prompT',
		)
	})

	test('returns null for non-GitHub remotes', () => {
		expect(parseGithubRepo('https://gitlab.com/owner/repo.git')).toBeNull()
		expect(parseGithubRepo('not a url')).toBeNull()
	})
})

describe('parseRemoteTagRefs', () => {
	test('extracts tag names and ignores other refs', () => {
		const output = [
			'9255442a2d539210feef47ee7d87ca255fd9686f\trefs/tags/v0.1.0',
			'6b5585fa84c5ea8843c6c0628a373395facd8f05\trefs/tags/v26.12.0001',
			'6f9fbc55ca9f08865bcde8cb3456049d146edb6c\trefs/heads/main',
			'6f9fbc55ca9f08865bcde8cb3456049d146edb6c\trefs/tags/v26.12.2',
			'6f9fbc55ca9f08865bcde8cb3456049d146edb6c\trefs/tags/v26.12.2',
		].join('\r\n')
		expect(parseRemoteTagRefs(output)).toEqual([
			'v0.1.0',
			'v26.12.0001',
			'v26.12.2',
		])
	})

	test('returns an empty list for empty output', () => {
		expect(parseRemoteTagRefs('')).toEqual([])
	})
})

describe('parseReleaseTags', () => {
	test('reads tag_name values from GitHub release payloads', () => {
		expect(
			parseReleaseTags([
				{ tag_name: 'v26.12.2' },
				{ tag_name: ' v26.12.3 ' },
				{ tag_name: 42 },
				null,
			]),
		).toEqual(['v26.12.2', 'v26.12.3'])
	})

	test('returns an empty list for unexpected payloads', () => {
		expect(parseReleaseTags({ message: 'Not Found' })).toEqual([])
		expect(parseReleaseTags(null)).toEqual([])
	})
})
