import { describe, expect, test } from 'bun:test'
import {
	COMFY_KEYS,
	PNG_TEXT_KEY_PARAMETERS,
	PNG_TEXT_KEY_PROMPT,
	PNG_TEXT_KEY_WORKFLOW,
} from '../src/constants'
import {
	parseComfyParameters,
	readComfyMetadata,
	readPngParameters,
	readPngTextChunks,
	readWorkflowRoot,
} from '../src/lib/comfy'
import { buildTestPng } from './png'

describe('parseComfyParameters', () => {
	test('parses prompt, negative prompt, and parameter line', () => {
		const parameters = [
			'a cat',
			'Negative prompt: blurry, low quality',
			'Steps: 20, Sampler: euler, Schedule type: Karras, CFG scale: 7.5, Seed: 12345, Size: 1024x1024',
		].join('\n')

		expect(parseComfyParameters(parameters)).toEqual({
			[COMFY_KEYS.prompt]: 'a cat',
			[COMFY_KEYS.negativePrompt]: 'blurry, low quality',
			[COMFY_KEYS.steps]: '20',
			[COMFY_KEYS.sampler]: 'euler',
			[COMFY_KEYS.schedule]: 'Karras',
			[COMFY_KEYS.cfg]: '7.5',
			[COMFY_KEYS.seed]: '12345',
			[COMFY_KEYS.size]: '1024x1024',
		})
	})

	test('normalizes CRLF input', () => {
		expect(
			parseComfyParameters(
				'hello\r\nNegative prompt: bad\r\nSteps: 10, Sampler: dpmpp_2m',
			),
		).toEqual({
			[COMFY_KEYS.prompt]: 'hello',
			[COMFY_KEYS.negativePrompt]: 'bad',
			[COMFY_KEYS.steps]: '10',
			[COMFY_KEYS.sampler]: 'dpmpp_2m',
		})
	})

	test('handles a Steps-only parameter line', () => {
		expect(
			parseComfyParameters('Steps: 30, Sampler: euler, CFG scale: 5'),
		).toEqual({
			[COMFY_KEYS.steps]: '30',
			[COMFY_KEYS.sampler]: 'euler',
			[COMFY_KEYS.cfg]: '5',
		})
	})

	test('handles a negative-prompt-only body', () => {
		expect(parseComfyParameters('Negative prompt: lowres\nSteps: 5')).toEqual({
			[COMFY_KEYS.negativePrompt]: 'lowres',
			[COMFY_KEYS.steps]: '5',
		})
	})

	test('matches parameter keys case-insensitively', () => {
		expect(
			parseComfyParameters('A prompt\nSteps: 12, SAMPLER: Euler, SIZE: 64x64'),
		).toEqual({
			[COMFY_KEYS.prompt]: 'A prompt',
			[COMFY_KEYS.steps]: '12',
			[COMFY_KEYS.sampler]: 'Euler',
			[COMFY_KEYS.size]: '64x64',
		})
	})
})

describe('readPngTextChunks', () => {
	test('reads tEXt and uncompressed iTXt chunks and caches by bytes', () => {
		const bytes = buildTestPng([
			{ keyword: PNG_TEXT_KEY_PARAMETERS, value: 'Steps: 20' },
			{
				keyword: PNG_TEXT_KEY_PROMPT,
				value: 'api prompt',
				type: 'iTXt',
			},
			{
				keyword: PNG_TEXT_KEY_WORKFLOW,
				value: '\uFEFFworkflow-json\0',
				type: 'tEXt',
			},
			{ keyword: 'other', value: 'ignored' },
		])

		const chunks = readPngTextChunks(bytes)
		expect(chunks).toEqual({
			parameters: 'Steps: 20',
			prompt: 'api prompt',
			workflow: 'workflow-json',
		})
		expect(readPngTextChunks(bytes)).toBe(chunks)
	})

	test('ignores compressed iTXt chunks', () => {
		const bytes = buildTestPng([
			{
				keyword: PNG_TEXT_KEY_WORKFLOW,
				value: 'compressed',
				type: 'iTXt',
				compressed: true,
			},
		])

		expect(readPngTextChunks(bytes)).toEqual({
			parameters: null,
			prompt: null,
			workflow: null,
		})
	})

	test('returns null for non-PNG data', () => {
		expect(readPngTextChunks(new Uint8Array([1, 2, 3]))).toBeNull()
		expect(readPngTextChunks(new Uint8Array(8))).toBeNull()
	})

	test('stops cleanly on a truncated chunk', () => {
		const bytes = buildTestPng([
			{ keyword: PNG_TEXT_KEY_PARAMETERS, value: 'Steps: 20' },
		])
		const truncated = bytes.subarray(0, bytes.length - 2)

		expect(readPngTextChunks(truncated)).toEqual({
			parameters: null,
			prompt: null,
			workflow: null,
		})
	})

	test('replaces an empty text chunk with a later non-empty one', () => {
		const bytes = buildTestPng([
			{ keyword: PNG_TEXT_KEY_PARAMETERS, value: '' },
			{ keyword: PNG_TEXT_KEY_PARAMETERS, value: 'Steps: 5' },
		])

		expect(readPngTextChunks(bytes)?.parameters).toBe('Steps: 5')
	})

	test('keeps the first non-empty text chunk', () => {
		const bytes = buildTestPng([
			{ keyword: PNG_TEXT_KEY_PARAMETERS, value: 'Steps: 1' },
			{ keyword: PNG_TEXT_KEY_PARAMETERS, value: 'Steps: 2' },
		])

		expect(readPngTextChunks(bytes)?.parameters).toBe('Steps: 1')
	})
})

describe('readComfyMetadata', () => {
	test('returns only requested ComfyUI fields', () => {
		const bytes = buildTestPng([
			{
				keyword: PNG_TEXT_KEY_PARAMETERS,
				value: 'a cat\nSteps: 20, Seed: 42',
			},
		])

		expect(
			readComfyMetadata(bytes, [
				COMFY_KEYS.prompt,
				COMFY_KEYS.steps,
				COMFY_KEYS.size,
			]),
		).toEqual({
			[COMFY_KEYS.prompt]: 'a cat',
			[COMFY_KEYS.steps]: '20',
		})
	})

	test('merges model info from the prompt chunk when requested', () => {
		const prompt = JSON.stringify({
			'1': { inputs: { ckpt_name: 'checkpoint.safetensors' } },
			'2': {
				inputs: { loras: JSON.stringify([{ name: 'lora.safetensors' }]) },
			},
		})
		const bytes = buildTestPng([
			{ keyword: PNG_TEXT_KEY_PROMPT, value: prompt },
			{ keyword: PNG_TEXT_KEY_PARAMETERS, value: 'Steps: 12, Seed: 7' },
		])

		expect(
			readComfyMetadata(bytes, [
				COMFY_KEYS.steps,
				COMFY_KEYS.model,
				COMFY_KEYS.lora,
			]),
		).toEqual({
			[COMFY_KEYS.steps]: '12',
			[COMFY_KEYS.model]: 'checkpoint.safetensors',
			[COMFY_KEYS.lora]: 'lora.safetensors',
		})
	})
})

describe('cached PNG parsing', () => {
	test('reuses parsed parameters and workflow root per bytes object', () => {
		const bytes = buildTestPng([
			{
				keyword: PNG_TEXT_KEY_PARAMETERS,
				value: 'a cat\nSteps: 5, Sampler: euler',
			},
			{ keyword: PNG_TEXT_KEY_WORKFLOW, value: '{"nodes":[]}' },
		])

		const parameters = readPngParameters(bytes)
		expect(parameters).toEqual({
			[COMFY_KEYS.prompt]: 'a cat',
			[COMFY_KEYS.steps]: '5',
			[COMFY_KEYS.sampler]: 'euler',
		})
		expect(readPngParameters(bytes)).toBe(parameters)

		const root = readWorkflowRoot(bytes)
		expect(root).toEqual({ nodes: [] })
		expect(readWorkflowRoot(bytes)).toBe(root)
	})

	test('returns null without a parameters chunk or a valid workflow', () => {
		const plain = buildTestPng([])
		expect(readPngParameters(plain)).toBeNull()
		expect(readWorkflowRoot(plain)).toBeNull()

		const invalid = buildTestPng([
			{ keyword: PNG_TEXT_KEY_WORKFLOW, value: 'not json' },
		])
		expect(readWorkflowRoot(invalid)).toBeNull()
	})
})
