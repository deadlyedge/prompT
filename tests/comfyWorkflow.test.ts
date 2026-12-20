import { describe, expect, test } from 'bun:test'
import { extractWorkflowTextFields } from '../src/lib/comfyWorkflow'

describe('extractWorkflowTextFields', () => {
	test('extracts named and positional widgets and skips ignored nodes', () => {
		const workflow = JSON.stringify({
			nodes: [
				{
					id: 1,
					type: 'CLIPTextEncode',
					title: 'Positive',
					widgets_values_named: { text: 'hello' },
				},
				{
					id: 2,
					type: 'CLIPTextEncode',
					widgets_values: ['positional'],
				},
				{
					id: 3,
					type: 'MarkdownNote',
					widgets_values_named: { text: 'ignored' },
				},
				{
					id: 4,
					type: 'CLIPTextEncode',
					mode: 2,
					widgets_values_named: { text: 'muted' },
				},
			],
		})

		expect(extractWorkflowTextFields(workflow, null)).toEqual([
			{ key: 'ComfyWorkflow:0', label: 'Positive #1', value: 'hello' },
			{
				key: 'ComfyWorkflow:1',
				label: 'CLIPTextEncode #2',
				value: 'positional',
			},
		])
	})

	test('falls back to API prompt graph when workflow yields no fields', () => {
		const prompt = JSON.stringify({
			3: {
				class_type: 'CLIPTextEncode',
				inputs: { text: 'api prompt', seed: 1 },
			},
		})

		expect(
			extractWorkflowTextFields(JSON.stringify({ nodes: [] }), prompt),
		).toEqual([
			{
				key: 'ComfyWorkflow:0',
				label: 'CLIPTextEncode #3',
				value: 'api prompt',
			},
		])
	})
})
