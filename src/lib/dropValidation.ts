import {
	FEEDBACK_FILE_NOT_FOUND,
	FEEDBACK_UNSUPPORTED_FILE_TYPE,
} from '../constants'
import { getExtension, isSupportedImage } from './files'

export type DropValidationResult =
	{ ok: true; path: string } | { ok: false; message: string }

export async function validateDroppedPath(
	path: string,
	isFile: (path: string) => Promise<boolean>,
): Promise<DropValidationResult> {
	if (!isSupportedImage(path)) {
		const extension = getExtension(path)
		const message = extension
			? `${FEEDBACK_UNSUPPORTED_FILE_TYPE}: .${extension}`
			: FEEDBACK_UNSUPPORTED_FILE_TYPE
		return { ok: false, message }
	}
	// The extension is fine but the path is not an existing file (missing,
	// directory, archive entry, or no permission).
	const file = await isFile(path).catch(() => false)
	if (!file) return { ok: false, message: FEEDBACK_FILE_NOT_FOUND }
	return { ok: true, path }
}
