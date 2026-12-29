import { describe, expect, test } from 'bun:test'
import {
	NOTE_NODE_GAP,
	NOTE_NODE_SIZE,
	NOTE_NODE_TITLE,
	NOTE_NODE_TYPE,
	WORKFLOW_COPY_STATUS_NO_WORKFLOW,
	WORKFLOW_COPY_STATUS_OK,
} from '../src/constants'
import { buildWorkflowCopy, hasCopyableWorkflow } from '../src/lib/workflowCopy'
import { buildTestPng } from './png'

const workflow = {
	last_node_id: 1,
	nodes: [
		{ id: 2, type: 'CLIPTextEncode', pos: [100, 200], size: [300, 100] },
		{ id: 5, type: 'SaveImage', pos: [500, 200], size: [200, 150] },
	],
	links: [[1, 2, 0, 5, 0, 'IMAGE']],
	groups: [{ title: 'Group' }],
	definitions: { subgraphs: [{ id: 'sg', name: 'Sub' }] },
	extra: { foo: 'bar' },
}

const workflowText = JSON.stringify(workflow)

describe('hasCopyableWorkflow', () => {
	test('returns true only for valid workflow JSON with a nodes array', () => {
		expect(
			hasCopyableWorkflow(
				buildTestPng([{ keyword: 'workflow', value: workflowText }]),
			),
		).toBe(true)
		expect(
			hasCopyableWorkflow(
				buildTestPng([
					{ keyword: 'workflow', value: '{"nodes":[]}', type: 'iTXt' },
				]),
			),
		).toBe(true)
	})

	test('returns false for missing, invalid, or non-workflow data', () => {
		expect(hasCopyableWorkflow(new Uint8Array([1, 2, 3]))).toBe(false)
		expect(
			hasCopyableWorkflow(
				buildTestPng([{ keyword: 'parameters', value: 'a cat' }]),
			),
		).toBe(false)
		expect(
			hasCopyableWorkflow(buildTestPng([{ keyword: 'workflow', value: '{' }])),
		).toBe(false)
		expect(
			hasCopyableWorkflow(
				buildTestPng([{ keyword: 'workflow', value: '{"nodes":{}}' }]),
			),
		).toBe(false)
	})
})

describe('buildWorkflowCopy', () => {
	test('returns no-workflow for non-PNG and PNG without workflow', () => {
		expect(buildWorkflowCopy(new Uint8Array([1, 2, 3]))).toEqual({
			status: WORKFLOW_COPY_STATUS_NO_WORKFLOW,
		})
		expect(
			buildWorkflowCopy(
				buildTestPng([{ keyword: 'parameters', value: 'a cat' }]),
			),
		).toEqual({ status: WORKFLOW_COPY_STATUS_NO_WORKFLOW })
	})

	test('returns no-workflow for invalid workflow JSON', () => {
		const bytes = buildTestPng([{ keyword: 'workflow', value: '{not-json' }])
		expect(buildWorkflowCopy(bytes)).toEqual({
			status: WORKFLOW_COPY_STATUS_NO_WORKFLOW,
		})
	})

	test('copies the original workflow when parameters has no prompts', () => {
		const bytes = buildTestPng([
			{ keyword: 'workflow', value: workflowText },
			{
				keyword: 'parameters',
				value: 'Steps: 20, Seed: 42',
			},
		])

		expect(buildWorkflowCopy(bytes)).toEqual({
			status: WORKFLOW_COPY_STATUS_OK,
			text: workflowText,
		})
	})

	test('injects a plain-text Note node with prompts', () => {
		const bytes = buildTestPng([
			{ keyword: 'workflow', value: workflowText },
			{
				keyword: 'parameters',
				value: 'a cat\nNegative prompt: blurry\nSteps: 20, Seed: 42',
			},
		])

		const result = buildWorkflowCopy(bytes)
		expect(result.status).toBe(WORKFLOW_COPY_STATUS_OK)
		const text = result.status === WORKFLOW_COPY_STATUS_OK ? result.text : ''
		const cloned = JSON.parse(text) as {
			last_node_id: number
			nodes: Record<string, unknown>[]
			links: unknown
			groups: unknown
			definitions: unknown
			extra: unknown
		}

		expect(cloned.last_node_id).toBe(6)
		expect(cloned.nodes).toHaveLength(3)
		const note = cloned.nodes.find((node) => node.type === NOTE_NODE_TYPE)
		expect(note).toBeDefined()
		expect(note?.id).toBe(6)
		expect(note?.title).toBe(NOTE_NODE_TITLE)
		expect(note?.size).toEqual([...NOTE_NODE_SIZE])
		expect(note?.pos).toEqual([500 + 200 + NOTE_NODE_GAP, 200])
		expect(note?.widgets_values).toEqual([
			'Prompt:\na cat\n\nNegative Prompt:\nblurry',
		])
		expect(cloned.links).toEqual(workflow.links)
		expect(cloned.groups).toEqual(workflow.groups)
		expect(cloned.definitions).toEqual(workflow.definitions)
		expect(cloned.extra).toEqual(workflow.extra)
	})

	test('writes only the positive prompt section when negative is absent', () => {
		const bytes = buildTestPng([
			{ keyword: 'workflow', value: workflowText },
			{ keyword: 'parameters', value: 'a cat\nSteps: 20' },
		])

		const result = buildWorkflowCopy(bytes)
		expect(result.status).toBe(WORKFLOW_COPY_STATUS_OK)
		const text = result.status === WORKFLOW_COPY_STATUS_OK ? result.text : ''
		const cloned = JSON.parse(text) as {
			nodes: Record<string, unknown>[]
		}
		const note = cloned.nodes.find((node) => node.type === NOTE_NODE_TYPE)
		expect(note?.widgets_values).toEqual(['Prompt:\na cat'])
	})

	test('returns the same payload when called twice for the same bytes', () => {
		const bytes = buildTestPng([
			{ keyword: 'workflow', value: workflowText },
			{ keyword: 'parameters', value: 'a cat\nSteps: 20' },
		])

		const first = buildWorkflowCopy(bytes)
		const second = buildWorkflowCopy(bytes)

		expect(first.status).toBe(WORKFLOW_COPY_STATUS_OK)
		expect(second).toEqual(first)
	})
})
