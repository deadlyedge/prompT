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
