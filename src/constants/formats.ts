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

// Display names derive the drop hint, so adding an extension keeps it in sync.
export const EXTENSION_DISPLAY_LABELS: Readonly<
	Record<SupportedExtension, string>
> = {
	jpg: 'JPG',
	jpeg: 'JPG',
	png: 'PNG',
	webp: 'WebP',
	heic: 'HEIC',
	avif: 'AVIF',
	tif: 'TIFF',
	tiff: 'TIFF',
}

export const SUPPORTED_FORMAT_LABELS: readonly string[] = [
	...new Set(
		SUPPORTED_EXTENSIONS.map(
			(extension) => EXTENSION_DISPLAY_LABELS[extension],
		),
	),
]
