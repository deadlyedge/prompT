import logoUrl from '../assets/logo-pt-128.png'
import { APP_NAME, APP_TAGLINE } from '../constants'

export function DropZone() {
	return (
		<div className="drop-zone">
			<img className="drop-zone-logo" src={logoUrl} alt={APP_NAME} />
			<p className="drop-zone-title">{APP_NAME}</p>
			<p className="drop-zone-hint">{APP_TAGLINE}</p>
		</div>
	)
}
