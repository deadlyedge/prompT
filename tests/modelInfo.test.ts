import { describe, expect, test } from 'bun:test'
import { COMFY_KEYS } from '../src/constants'
import { parseModelInfo } from '../src/lib/modelInfo'

describe('parseModelInfo', () => {
	test('extracts model, CLIP, VAE, and LoRA names with deduplication', () => {
		const prompt = JSON.stringify({
			'1': { inputs: { unet_name: 'model-a.safetensors' } },
			'2': { inputs: { unet_name: 'model-a.safetensors' } },
			'3': {
				inputs: {
					clip_name1: 'clip-a.safetensors',
					clip_name2: 'clip-b.safetensors',
					clip_name: 'clip-a.safetensors',
				},
			},
			'4': { inputs: { vae_name: 'vae-a.safetensors' } },
			'5': {
				inputs: {
					loras: JSON.stringify([
						{ name: 'lora-a.safetensors' },
						{ name: 'lora-b.safetensors' },
						{ name: 'lora-a.safetensors' },
					]),
				},
			},
			'6': { inputs: { lora_name: 'lora-c.safetensors' } },
		})

		expect(parseModelInfo(prompt)).toEqual({
			[COMFY_KEYS.model]: 'model-a.safetensors',
			[COMFY_KEYS.clip]: 'clip-a.safetensors, clip-b.safetensors',
			[COMFY_KEYS.vae]: 'vae-a.safetensors',
			[COMFY_KEYS.lora]:
				'lora-a.safetensors, lora-b.safetensors, lora-c.safetensors',
		})
	})

	test('supports checkpoint and gguf model inputs and ignores invalid values', () => {
		const prompt = JSON.stringify({
			'1': { inputs: { ckpt_name: '  checkpoint.safetensors  ' } },
			'2': {
				inputs: {
					gguf_name: 'model.gguf',
					clip_name3: 'clip-c.safetensors',
					vae_name: 123,
					loras: '[{"name": 42}, {"name": "lora-json.safetensors"}]',
				},
			},
			'3': { inputs: { loras: 'not-json' } },
			'4': { inputs: { unrelated: 'ignored.safetensors' } },
		})

		expect(parseModelInfo(prompt)).toEqual({
			[COMFY_KEYS.model]: 'checkpoint.safetensors, model.gguf',
			[COMFY_KEYS.clip]: 'clip-c.safetensors',
			[COMFY_KEYS.lora]: 'lora-json.safetensors',
		})
	})

	test('returns null for missing, invalid, or unrelated prompt data', () => {
		expect(parseModelInfo(null)).toBeNull()
		expect(parseModelInfo('{not-json')).toBeNull()
		expect(parseModelInfo('[]')).toBeNull()
		expect(
			parseModelInfo(JSON.stringify({ '7': { inputs: { other: 'value' } } })),
		).toBeNull()
		expect(parseModelInfo(JSON.stringify({ '8': 'not-a-node' }))).toBeNull()
	})
})
