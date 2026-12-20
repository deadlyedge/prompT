import { execFileSync } from 'node:child_process'
import { nextCalendarVersion } from '../src/lib/version'

function readLines(command: string, args: string[]): string[] {
	try {
		return execFileSync(command, args, {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
		})
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter((line) => line !== '')
	} catch {
		return []
	}
}

const versions = [
	...readLines('git', ['tag', '-l', 'v*']),
	...readLines('gh', [
		'release',
		'list',
		'--limit',
		'100',
		'--json',
		'tagName',
		'--jq',
		'.[].tagName',
	]),
]

console.log(nextCalendarVersion(new Date(), versions))
