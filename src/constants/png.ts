import { COMFY_KEYS } from './fields'

// PNG chunk parsing
export const PNG_SIGNATURE = [
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
] as const

export const PNG_CHUNK_HEADER_SIZE = 12
export const PNG_CHUNK_TYPE_OFFSET = 4
export const PNG_CHUNK_TYPE_LENGTH = 4
export const PNG_CHUNK_DATA_OFFSET = 8
export const PNG_CHUNK_CRC_SIZE = 4
export const PNG_CHUNK_TEXT = 'tEXt'
export const PNG_CHUNK_ITXT = 'iTXt'
export const PNG_CHUNK_IEND = 'IEND'
export const PNG_TEXT_KEY_PARAMETERS = 'parameters'
export const PNG_TEXT_KEY_PROMPT = 'prompt'
export const PNG_TEXT_KEY_WORKFLOW = 'workflow'
export const PNG_TEXT_SEPARATOR = 0
export const PNG_ITXT_COMPRESSION_HEADER_SIZE = 2
export const TEXT_ENCODING_UTF8 = 'utf-8'
export const TEXT_ENCODING_LATIN1 = 'iso-8859-1'
export const UTF8_BOM_PATTERN = /^\uFEFF/
export const TRAILING_NULL_PATTERN = /\0+$/

// ComfyUI "parameters" text chunk
export const COMFY_PARAMETER_CRLF = '\r\n'
export const COMFY_PARAMETER_LF = '\n'
export const COMFY_STEPS_PREFIX = 'Steps:'
export const COMFY_NEGATIVE_PROMPT_PREFIX = 'Negative prompt:'
export const COMFY_PARAMETER_SEPARATOR = ','
export const COMFY_PARAMETER_KEY_VALUE_SEPARATOR = ':'

export const COMFY_PARAMETER_FIELD_MAP: ReadonlyArray<
	readonly [string, string]
> = [
	['steps', COMFY_KEYS.steps],
	['sampler', COMFY_KEYS.sampler],
	['schedule type', COMFY_KEYS.schedule],
	['cfg scale', COMFY_KEYS.cfg],
	['seed', COMFY_KEYS.seed],
	['size', COMFY_KEYS.size],
]

// ComfyUI API "prompt" graph model inputs
export const COMFY_MODEL_INPUT_FIELD_MAP: ReadonlyArray<
	readonly [string, string]
> = [
	['ckpt_name', COMFY_KEYS.model],
	['unet_name', COMFY_KEYS.model],
	['gguf_name', COMFY_KEYS.model],
	['clip_name', COMFY_KEYS.clip],
	['clip_name1', COMFY_KEYS.clip],
	['clip_name2', COMFY_KEYS.clip],
	['clip_name3', COMFY_KEYS.clip],
	['vae_name', COMFY_KEYS.vae],
	['lora_name', COMFY_KEYS.lora],
]

export const COMFY_LORA_INPUT_NAME = 'loras'
export const COMFY_LORA_NAME_KEY = 'name'
export const COMFY_MODEL_VALUE_SEPARATOR = '\n'
