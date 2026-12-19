import logoUrl from '../assets/logo-pt-128.png'

export function DropZone() {
	return (
		<div className="drop-zone">
			<img className="drop-zone-logo" src={logoUrl} alt="promp-t" />
			<p className="drop-zone-title">promp-t</p>
			<p className="drop-zone-hint">
				View ComfyUI prompts and image metadata locally.
			</p>
		</div>
	)
}
