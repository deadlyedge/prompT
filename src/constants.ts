import packageJson from '../package.json'

// Application identity, timing, and navigation
export const APP_NAME = 'promp-t'
export const APP_VERSION = packageJson.version
export const APP_TAGLINE = 'View ComfyUI prompts and image metadata locally.'
export const APP_REPO_URL = 'https://github.com/deadlyedge/prompT'
export const APP_REPO_DISPLAY = 'github.com/deadlyedge/prompT'
export const APP_RELEASES_URL = `${APP_REPO_URL}/releases/latest`
export const APP_RELEASES_DISPLAY =
	'github.com/deadlyedge/prompT/releases/latest'
export const ARKE_REPO_URL = 'https://github.com/Koimsurai/Arke'
export const ARKE_REPO_DISPLAY = 'github.com/Koimsurai/Arke'
export const ARKE_SELECTION_EVENT = 'arke-selection'
export const WINDOWS_EXPLORER_SELECTION_EVENT = 'windows-explorer-selection'
export const FEEDBACK_DURATION_MS = 5000
export const FOLDER_WATCH_DELAY_MS = 300
export const IMAGE_CACHE_LIMIT = 3
export const NAVIGATION_DELTA_PREVIOUS = -1
export const NAVIGATION_DELTA_NEXT = 1
export const WHEEL_NAVIGATION_THRESHOLD = 40
export const WHEEL_GESTURE_IDLE_MS = 150
export const WHEEL_LINE_DELTA_PX = 16
export const WHEEL_PAGE_DELTA_PX = 400
export const WHEEL_DELTA_MODE_LINE = 1
export const WHEEL_DELTA_MODE_PAGE = 2

// Persistence
export const FIELDS_STORAGE_KEY = 'promp-t:fields'
export const WORKFLOW_DEFAULT_MIGRATION_KEY = 'promp-t:fields-workflow-default'
export const GENERATION_PARAMS_MIGRATION_KEY =
	'promp-t:fields-generation-params'
export const ALWAYS_ON_TOP_STORAGE_KEY = 'promp-t:always-on-top'
export const FOLLOW_ARKE_STORAGE_KEY = 'promp-t:follow-arke'
export const FOLLOW_WINDOWS_EXPLORER_STORAGE_KEY =
	'promp-t:follow-windows-explorer'
export const REMEMBER_WINDOW_BOUNDS_STORAGE_KEY =
	'promp-t:remember-window-bounds'
export const WINDOW_BOUNDS_STORAGE_KEY = 'promp-t:window-bounds'
export const WINDOW_BOUNDS_MIN_VISIBLE_PX = 64
export const STORAGE_FLAG_TRUE = '1'
export const STORAGE_FLAG_FALSE = '0'

// Supported image formats
export const SUPPORTED_EXTENSIONS = [
	'jpg',
	'jpeg',
	'png',
	'webp',
	'heic',
	'avif',
	'tif',
	'tiff',
] as const

export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number]

export const MIME_BY_EXTENSION: Readonly<Record<SupportedExtension, string>> = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	webp: 'image/webp',
	heic: 'image/heic',
	avif: 'image/avif',
	tif: 'image/tiff',
	tiff: 'image/tiff',
}

export const DEFAULT_MIME_TYPE = 'application/octet-stream'

export const NATURAL_SORT_OPTIONS: Readonly<Intl.CollatorOptions> = {
	numeric: true,
	sensitivity: 'base',
}

// Field schema
export interface MetadataField {
	readonly key: string
	readonly label: string
	readonly variant?: 'badge'
}

export interface MetadataFieldGroup {
	readonly key: string
	readonly label: string
	readonly fields: readonly MetadataField[]
	readonly separated?: boolean
}

export const EXIF_KEYS = {
	make: 'Make',
	model: 'Model',
	lensModel: 'LensModel',
	focalLength: 'FocalLength',
	fNumber: 'FNumber',
	exposureTime: 'ExposureTime',
	iso: 'ISO',
	dateTimeOriginal: 'DateTimeOriginal',
	exposureCompensation: 'ExposureCompensation',
	flash: 'Flash',
	whiteBalance: 'WhiteBalance',
	imageWidth: 'ImageWidth',
	exifImageWidth: 'ExifImageWidth',
	exifImageHeight: 'ExifImageHeight',
	gpsLatitude: 'GPSLatitude',
	gpsLongitude: 'GPSLongitude',
	software: 'Software',
} as const

export const EXIF_FIELDS: readonly MetadataField[] = [
	{ key: EXIF_KEYS.make, label: 'Make' },
	{ key: EXIF_KEYS.model, label: 'Model' },
	{ key: EXIF_KEYS.lensModel, label: 'Lens Model' },
	{ key: EXIF_KEYS.focalLength, label: 'Focal Length' },
	{ key: EXIF_KEYS.fNumber, label: 'F Number' },
	{ key: EXIF_KEYS.exposureTime, label: 'Exposure Time' },
	{ key: EXIF_KEYS.iso, label: 'ISO' },
	{ key: EXIF_KEYS.dateTimeOriginal, label: 'Date Taken' },
	{ key: EXIF_KEYS.exposureCompensation, label: 'Exposure Compensation' },
	{ key: EXIF_KEYS.flash, label: 'Flash' },
	{ key: EXIF_KEYS.whiteBalance, label: 'White Balance' },
	{ key: EXIF_KEYS.imageWidth, label: 'Image Width' },
	{ key: EXIF_KEYS.exifImageWidth, label: 'Exif Image Width' },
	{ key: EXIF_KEYS.exifImageHeight, label: 'Image Height' },
	{ key: EXIF_KEYS.gpsLatitude, label: 'GPS Latitude' },
	{ key: EXIF_KEYS.gpsLongitude, label: 'GPS Longitude' },
	{ key: EXIF_KEYS.software, label: 'Software' },
]

export const EXIF_FIELD_KEYS: readonly string[] = EXIF_FIELDS.map(
	(field) => field.key,
)

export const DEFAULT_FIELD_KEYS: readonly string[] = [
	EXIF_KEYS.make,
	EXIF_KEYS.model,
	EXIF_KEYS.lensModel,
	EXIF_KEYS.focalLength,
	EXIF_KEYS.fNumber,
	EXIF_KEYS.exposureTime,
	EXIF_KEYS.iso,
	EXIF_KEYS.dateTimeOriginal,
]

export const COMFY_KEYS = {
	prompt: 'ComfyPrompt',
	negativePrompt: 'ComfyNegativePrompt',
	steps: 'ComfySteps',
	sampler: 'ComfySampler',
	schedule: 'ComfySchedule',
	cfg: 'ComfyCfg',
	seed: 'ComfySeed',
	size: 'ComfySize',
	model: 'ComfyModel',
	clip: 'ComfyClip',
	vae: 'ComfyVae',
	lora: 'ComfyLora',
	generationParams: 'ComfyGenerationParams',
	workflowParse: 'ComfyWorkflow',
} as const

export const WORKFLOW_PARSE_KEY = COMFY_KEYS.workflowParse
export const GENERATION_PARAMS_KEY = COMFY_KEYS.generationParams

export const COMFY_PROMPT_FIELDS: readonly MetadataField[] = [
	{ key: COMFY_KEYS.prompt, label: 'Prompt' },
	{ key: COMFY_KEYS.negativePrompt, label: 'Negative Prompt' },
]

export const COMFY_GENERATION_PARAMETER_FIELDS: readonly MetadataField[] = [
	{ key: COMFY_KEYS.steps, label: 'Steps' },
	{ key: COMFY_KEYS.sampler, label: 'Sampler' },
	{ key: COMFY_KEYS.schedule, label: 'Schedule Type' },
	{ key: COMFY_KEYS.cfg, label: 'CFG Scale' },
	{ key: COMFY_KEYS.seed, label: 'Seed' },
	{ key: COMFY_KEYS.size, label: 'Size' },
	{ key: COMFY_KEYS.model, label: 'Model' },
	{ key: COMFY_KEYS.clip, label: 'CLIP' },
	{ key: COMFY_KEYS.vae, label: 'VAE' },
	{ key: COMFY_KEYS.lora, label: 'LoRA' },
]

export const COMFY_MODEL_INFO_FIELD_KEYS: readonly string[] = [
	COMFY_KEYS.model,
	COMFY_KEYS.clip,
	COMFY_KEYS.vae,
	COMFY_KEYS.lora,
]

export const LEGACY_GENERATION_PARAMS_KEYS: readonly string[] = [
	COMFY_KEYS.steps,
	COMFY_KEYS.sampler,
	COMFY_KEYS.schedule,
	COMFY_KEYS.cfg,
	COMFY_KEYS.seed,
	COMFY_KEYS.size,
]

// Keys parsed from the parameters chunk that count as saved parameters
// (model info comes from the prompt chunk and does not imply parameters).
export const COMFY_PARAMETER_DATA_KEYS: readonly string[] = [
	COMFY_KEYS.prompt,
	COMFY_KEYS.negativePrompt,
	...LEGACY_GENERATION_PARAMS_KEYS,
]

export const COMFY_FIELDS: readonly MetadataField[] = [
	...COMFY_PROMPT_FIELDS,
	{ key: GENERATION_PARAMS_KEY, label: 'Generation Parameters' },
	{ key: WORKFLOW_PARSE_KEY, label: 'Workflow Parse' },
]

export const COMFY_FIELD_KEYS: readonly string[] = COMFY_FIELDS.map(
	(field) => field.key,
)

export const COMFY_DATA_FIELDS: readonly MetadataField[] = [
	...COMFY_PROMPT_FIELDS,
	...COMFY_GENERATION_PARAMETER_FIELDS,
]

export const COMFY_DATA_FIELD_KEYS: readonly string[] = COMFY_DATA_FIELDS.map(
	(field) => field.key,
)

export const COMFY_PARSE_KEYS: readonly string[] = [
	...COMFY_DATA_FIELD_KEYS,
	WORKFLOW_PARSE_KEY,
]

export const ALL_FIELDS: readonly MetadataField[] = [
	...EXIF_FIELDS,
	...COMFY_FIELDS,
]

export const FIELD_GROUPS: readonly MetadataFieldGroup[] = [
	{
		key: 'parameter',
		label: 'Parameter',
		fields: COMFY_FIELDS.filter((field) => field.key !== WORKFLOW_PARSE_KEY),
	},
	{
		key: 'workflow',
		label: 'Workflow',
		fields: COMFY_FIELDS.filter((field) => field.key === WORKFLOW_PARSE_KEY),
	},
	{
		key: 'general',
		label: 'General',
		fields: EXIF_FIELDS,
		separated: true,
	},
]

export const INITIAL_FIELD_KEYS: readonly string[] = [
	...DEFAULT_FIELD_KEYS,
	...COMFY_FIELD_KEYS,
]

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

// ComfyUI workflow graph parsing
export const WORKFLOW_FIELD_PREFIX = `${WORKFLOW_PARSE_KEY}:`
export const WORKFLOW_KEY_SEPARATOR = '\u0000'
export const WORKFLOW_LABEL_INPUT_SEPARATOR = ' · '
export const WORKFLOW_LABEL_NODE_ID_PREFIX = ' #'
export const WORKFLOW_FALLBACK_NODE_NAME = 'Node'
export const WORKFLOW_STRING_TYPE = 'STRING'

export const WORKFLOW_IGNORED_NODE_TYPES: ReadonlySet<string> = new Set([
	'MarkdownNote',
	'Note',
	'Reroute',
	'PrimitiveNode',
])

export const WORKFLOW_IGNORED_NODE_MODES: ReadonlySet<number> = new Set([2, 4])

// Native nodes serialize their text widgets even when node.inputs carries no widget descriptor.
export const KNOWN_TEXT_WIDGETS: Readonly<Record<string, readonly string[]>> = {
	PrimitiveString: ['value'],
	PrimitiveStringMultiline: ['value'],
	CLIPTextEncode: ['text'],
	CLIPTextEncodeSDXL: ['text_g', 'text_l'],
	CLIPTextEncodeFlux: ['clip_l', 't5xxl'],
	TextEncodeSDXL: ['text_g', 'text_l'],
	TextEncodeFlux: ['clip_l', 't5xxl'],
	TextEncodeQwenImageEdit: ['prompt'],
	TextEncodeQwenImageEditPlus: ['prompt'],
	StringFormat: ['f_string'],
	StringConcatenate: ['string_a', 'string_b'],
	TextGenerateV2: ['prompt'],
}

// Older frontends only serialize widgets_values positionally; map the common text nodes best-effort.
export const KNOWN_WIDGET_INDEX: Readonly<
	Record<string, readonly { readonly index: number; readonly name: string }[]>
> = {
	PrimitiveString: [{ index: 0, name: 'value' }],
	PrimitiveStringMultiline: [{ index: 0, name: 'value' }],
	CLIPTextEncode: [{ index: 0, name: 'text' }],
	StringFormat: [{ index: 0, name: 'f_string' }],
	StringConcatenate: [
		{ index: 0, name: 'string_a' },
		{ index: 1, name: 'string_b' },
	],
}

export const API_TEXT_INPUT_NAMES: ReadonlySet<string> = new Set([
	'value',
	'text',
	'text_g',
	'text_l',
	'prompt',
	'negative_prompt',
	'f_string',
	'string_a',
	'string_b',
	'clip_l',
	't5xxl',
])

// Workflow copy payload
export const WORKFLOW_COPY_STATUS_OK = 'ok'
export const WORKFLOW_COPY_STATUS_NO_WORKFLOW = 'no-workflow'
export const NOTE_NODE_TYPE = 'Note'
export const NOTE_NODE_TITLE = 'Prompt'
export const NOTE_NODE_SIZE: readonly [number, number] = [560, 480]
export const NOTE_NODE_GAP = 80
export const NOTE_TEXT_PROMPT_PREFIX = 'Prompt:'
export const NOTE_TEXT_NEGATIVE_PROMPT_PREFIX = 'Negative Prompt:'
export const NOTE_TEXT_NEWLINE = '\n'
export const NOTE_TEXT_SECTION_SEPARATOR = '\n\n'

// Feedback and error messages
export const FEEDBACK_KIND_SUCCESS = 'success'
export const FEEDBACK_KIND_ERROR = 'error'
export const FEEDBACK_COPIED = 'Copied'
export const FEEDBACK_FAILED = 'Failed'
export const FEEDBACK_NO_WORKFLOW = 'No Comfy workflow data'
export const FEEDBACK_ALWAYS_ON_TOP_FAILED = 'Failed to set always on top'
export const FEEDBACK_OPEN_LINK_FAILED = 'Failed to open link'
export const FEEDBACK_UNSUPPORTED_FILE_TYPE = 'Unsupported file type'
export const ERROR_UNKNOWN = 'Unknown error'
export const ERROR_READ_FILE_PREFIX = 'Failed to read file'

// UI copy
export const EMPTY_VALUE = '—'
export const LOADING_TEXT = 'Loading...'
export const PANEL_TITLE_METADATA = 'Metadata'
export const PANEL_NO_METADATA = 'No metadata'
export const PANEL_SAVE_HINT_PREFIX =
	'No parameters or prompt data found. Save images using the ComfyUI'
export const PANEL_SAVE_HINT_NODE = 'basic_data_handling/save_IMAGE_to_file'
export const PANEL_SAVE_HINT_SUFFIX = 'node to store the optimized prompt.'
export const PANEL_DROP_TITLE = 'Drop your image'
export const PANEL_DROP_HINT = 'Supports JPG / PNG / WebP / HEIC / AVIF / TIFF'
export const PANEL_COPY_HINT = 'Click to copy'
export const PANEL_OPEN_HINT = 'Open in browser'
export const PANEL_FILENAME_LABEL = 'Filename'
export const PANEL_PATH_LABEL = 'Path'
export const PANEL_WORKFLOW_ROW_LABEL = 'Workflow + Prompt'
export const PANEL_WORKFLOW_ROW_VALUE = 'Copy ComfyUI workflow'
export const SETTINGS_TITLE = 'Settings'
export const SETTINGS_ALWAYS_ON_TOP_LABEL = 'Always on top'
export const SETTINGS_FOLLOW_ARKE_LABEL = 'Follow Arke'
export const SETTINGS_FOLLOW_ARKE_HINT =
	'Updates the image as you select files in Arke, a fast file manager for Windows.'
export const SETTINGS_FOLLOW_WINDOWS_EXPLORER_LABEL = 'Follow Windows Explorer'
export const SETTINGS_FOLLOW_WINDOWS_EXPLORER_HINT =
	'Updates the image as you select files in the foreground Windows Explorer window (Windows only).'
export const SETTINGS_REMEMBER_WINDOW_BOUNDS_LABEL =
	'Remember window position and size'
export const SETTINGS_REMEMBER_WINDOW_BOUNDS_HINT =
	'Saves the window position and size when closing the app and restores them on the next launch.'
export const SETTINGS_FIELDS_TITLE = 'Fields'
export const SETTINGS_ABOUT_TITLE = 'About'
export const SETTINGS_VERSION_LABEL = 'Version'
export const SETTINGS_GITHUB_LABEL = 'GitHub'
export const SETTINGS_RELEASES_LABEL = 'Latest release'
export const PREVIEW_FALLBACK_TEXT = 'Preview not available for this format'
export const PREVIEW_UNAVAILABLE_TEXT = 'Preview unavailable'

// Value formatting
export const BOOLEAN_TRUE_LABEL = 'Yes'
export const BOOLEAN_FALSE_LABEL = 'No'
export const MAX_DECIMAL_PLACES = 2
export const EXPOSURE_SECONDS_SUFFIX = 's'
export const F_NUMBER_PREFIX = 'f/'
export const FOCAL_LENGTH_SUFFIX = 'mm'
