import { useState } from 'react'
import { PREVIEW_FALLBACK_TEXT } from '../constants'

interface PreviewProps {
	url: string
	filename: string
}

export function Preview({ url, filename }: PreviewProps) {
	const [failedUrl, setFailedUrl] = useState<string | null>(null)

	if (failedUrl === url) {
		return <p className="preview-fallback">{PREVIEW_FALLBACK_TEXT}</p>
	}

	return (
		<img
			className="preview-image"
			src={url}
			alt={filename}
			onError={() => setFailedUrl(url)}
		/>
	)
}
