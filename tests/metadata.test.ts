import { describe, expect, test } from 'bun:test'
import { COMFY_KEYS, EXIF_KEYS, WORKFLOW_PARSE_KEY } from '../src/constants'
import {
	getDisplayFields,
	readMetadata,
	shouldSuggestSaveNode,
} from '../src/lib/metadata'
import { buildTestPng } from './png'

const workflow = JSON.stringify({
	nodes: [
		{
			id: 1,
			type: 'CLIPTextEncode',
			title: 'Positive',
			widgets_values: ['workflow prompt'],
		},
	],
})

describe('metadata cache and display fields', () => {
	test('parses complete metadata once per bytes object', async () => {
		const bytes = buildTestPng([
			{
				keyword: 'parameters',
				value: [
					'a cat',
					'Negative prompt: blurry',
					'Steps: 20, Sampler: euler, Schedule type: Karras, CFG scale: 7, Seed: 1, Size: 512x512',
				].join('\n'),
			},
			{ keyword: 'workflow', value: workflow, type: 'iTXt' },
		])

		const first = readMetadata(bytes)
		const second = readMetadata(bytes)
		expect(first).toBe(second)

		const record = await first
		expect(record).not.toBeNull()
		if (record === null) throw new Error('expected metadata')

		expect(record[COMFY_KEYS.prompt]).toBe('a cat')
		expect(record[COMFY_KEYS.steps]).toBe('20')
		expect(Array.isArray(record[WORKFLOW_PARSE_KEY])).toBe(true)

		expect(getDisplayFields(record, [COMFY_KEYS.prompt])).toEqual([
			{ key: COMFY_KEYS.prompt, label: 'Prompt' },
		])
		expect(getDisplayFields(record, [])).toEqual([])

		const workflowFields = getDisplayFields(record, [WORKFLOW_PARSE_KEY])
		expect(workflowFields).toHaveLength(1)
		expect(workflowFields[0]?.label).toBe('Positive #1')
		expect(workflowFields[0]?.key).toBe(`${WORKFLOW_PARSE_KEY}:0`)

		expect(shouldSuggestSaveNode(record)).toBe(false)
	})

	test('suggests the save node for workflow-only records', async () => {
		const bytes = buildTestPng([{ keyword: 'workflow', value: workflow }])
		const record = await readMetadata(bytes)
		expect(record).not.toBeNull()
		if (record === null) throw new Error('expected metadata')

		expect(shouldSuggestSaveNode(record)).toBe(true)
		expect(getDisplayFields(record, [EXIF_KEYS.make])).toEqual([])
		expect(getDisplayFields(record, [WORKFLOW_PARSE_KEY])).toHaveLength(1)
	})

	test('returns null for images without metadata', async () => {
		const record = await readMetadata(buildTestPng([]))
		expect(record).toBeNull()
		expect(shouldSuggestSaveNode(record)).toBe(false)
	})
})
