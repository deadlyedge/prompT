import { useState } from 'react'

interface PreviewProps {
	url: string
	filename: string
}

export function Preview({ url, filename }: PreviewProps) {
	const [failedUrl, setFailedUrl] = useState<string | null>(null)

	if (failedUrl === url) {
		return (
			<p className="preview-fallback">Preview not available for this format</p>
		)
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
