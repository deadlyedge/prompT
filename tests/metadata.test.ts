import { describe, expect, test } from 'bun:test'
import {
	COMFY_KEYS,
	EXIF_KEYS,
	GENERATION_PARAMS_KEY,
	WORKFLOW_PARSE_KEY,
} from '../src/constants'
import {
	getDisplayFields,
	getResolvedMetadata,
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
		expect(getResolvedMetadata(bytes)).toBeUndefined()
		const second = readMetadata(bytes)
		expect(first).toBe(second)

		const record = await first
		expect(getResolvedMetadata(bytes)).toBe(record)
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

	test('expands Generation Parameters only when selected and omits missing fields', async () => {
		const bytes = buildTestPng([
			{
				keyword: 'parameters',
				value: 'a cat\nSteps: 20, Sampler: euler, Seed: 1',
			},
		])
		const record = await readMetadata(bytes)
		if (record === null) throw new Error('expected metadata')

		expect(getDisplayFields(record, [GENERATION_PARAMS_KEY])).toEqual([
			{ key: COMFY_KEYS.steps, label: 'Steps', variant: 'badge' },
			{ key: COMFY_KEYS.sampler, label: 'Sampler', variant: 'badge' },
			{ key: COMFY_KEYS.seed, label: 'Seed', variant: 'badge' },
		])
		expect(
			getDisplayFields(record, [COMFY_KEYS.prompt, GENERATION_PARAMS_KEY]),
		).toEqual([
			{ key: COMFY_KEYS.prompt, label: 'Prompt' },
			{ key: COMFY_KEYS.steps, label: 'Steps', variant: 'badge' },
			{ key: COMFY_KEYS.sampler, label: 'Sampler', variant: 'badge' },
			{ key: COMFY_KEYS.seed, label: 'Seed', variant: 'badge' },
		])
		expect(getDisplayFields(record, [COMFY_KEYS.steps])).toEqual([])
	})

	test('orders prompt rows, badges, workflow fields, and EXIF rows', () => {
		const workflowFieldKey = `${WORKFLOW_PARSE_KEY}:0`
		const record: Record<string, unknown> = {
			[EXIF_KEYS.make]: 'Canon',
			[COMFY_KEYS.prompt]: 'a cat',
			[COMFY_KEYS.steps]: '20',
			[WORKFLOW_PARSE_KEY]: [{ key: workflowFieldKey, label: 'Positive #1' }],
			[workflowFieldKey]: 'workflow prompt',
		}

		expect(
			getDisplayFields(record, [
				EXIF_KEYS.make,
				COMFY_KEYS.prompt,
				GENERATION_PARAMS_KEY,
				WORKFLOW_PARSE_KEY,
			]).map((field) => [field.key, field.variant ?? 'row']),
		).toEqual([
			[COMFY_KEYS.prompt, 'row'],
			[COMFY_KEYS.steps, 'badge'],
			[workflowFieldKey, 'row'],
			[EXIF_KEYS.make, 'row'],
		])
	})

	test('reads prompt model info without counting it as saved parameters', async () => {
		const prompt = JSON.stringify({
			'1': { inputs: { unet_name: 'model.safetensors' } },
			'2': { inputs: { clip_name: 'clip.safetensors' } },
			'3': { inputs: { vae_name: 'vae.safetensors' } },
			'4': {
				inputs: { loras: JSON.stringify([{ name: 'lora.safetensors' }]) },
			},
		})
		const bytes = buildTestPng([
			{ keyword: 'workflow', value: workflow },
			{ keyword: 'prompt', value: prompt, type: 'iTXt' },
		])
		const record = await readMetadata(bytes)
		if (record === null) throw new Error('expected metadata')

		expect(record[COMFY_KEYS.model]).toBe('model.safetensors')
		expect(record[COMFY_KEYS.clip]).toBe('clip.safetensors')
		expect(record[COMFY_KEYS.vae]).toBe('vae.safetensors')
		expect(record[COMFY_KEYS.lora]).toBe('lora.safetensors')
		expect(shouldSuggestSaveNode(record)).toBe(true)
		expect(getDisplayFields(record, [GENERATION_PARAMS_KEY])).toEqual([
			{ key: COMFY_KEYS.model, label: 'Model' },
			{ key: COMFY_KEYS.clip, label: 'CLIP' },
			{ key: COMFY_KEYS.vae, label: 'VAE' },
			{ key: COMFY_KEYS.lora, label: 'LoRA' },
		])
	})

	test('returns null for images without metadata', async () => {
		const record = await readMetadata(buildTestPng([]))
		expect(record).toBeNull()
		expect(shouldSuggestSaveNode(record)).toBe(false)
	})

	test('hides groups without values but keeps missing fields in a shown group', () => {
		const record: Record<string, unknown> = {
			[EXIF_KEYS.make]: 'Canon',
			[COMFY_KEYS.prompt]: 'a cat',
		}

		expect(
			getDisplayFields(record, [
				EXIF_KEYS.make,
				EXIF_KEYS.model,
				COMFY_KEYS.prompt,
				COMFY_KEYS.negativePrompt,
			]).map((field) => field.key),
		).toEqual([
			COMFY_KEYS.prompt,
			COMFY_KEYS.negativePrompt,
			EXIF_KEYS.make,
			EXIF_KEYS.model,
		])

		expect(getDisplayFields(record, [EXIF_KEYS.software])).toEqual([])
		expect(getDisplayFields(record, [COMFY_KEYS.negativePrompt])).toEqual([])
		expect(getDisplayFields(record, [WORKFLOW_PARSE_KEY])).toEqual([])
	})
})
