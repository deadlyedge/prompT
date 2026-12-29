// Dedupe rule for OS-provided open paths.
//
// StrictMode mounts twice and the startup path is both stored and emitted, so
// the same path arrives twice in a row while it is still the displayed image.
// Once the user navigates elsewhere, opening that path again is intentional.
export function shouldHandleOpenPath(
	lastHandledPath: string | null,
	currentPath: string | undefined,
	nextPath: string,
): boolean {
	return !(lastHandledPath === nextPath && currentPath === nextPath)
}
