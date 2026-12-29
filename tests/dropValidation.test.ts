import { describe, expect, test } from 'bun:test'
import {
	FEEDBACK_FILE_NOT_FOUND,
	FEEDBACK_UNSUPPORTED_FILE_TYPE,
} from '../src/constants'
import { validateDroppedPath } from '../src/lib/dropValidation'

describe('validateDroppedPath', () => {
	test('rejects unsupported extensions with the extension name', async () => {
		expect(
			await validateDroppedPath('C:/tmp/readme.txt', async () => true),
		).toEqual({
			ok: false,
			message: `${FEEDBACK_UNSUPPORTED_FILE_TYPE}: .txt`,
		})
	})

	test('rejects files without an extension', async () => {
		expect(
			await validateDroppedPath('C:/tmp/README', async () => true),
		).toEqual({
			ok: false,
			message: FEEDBACK_UNSUPPORTED_FILE_TYPE,
		})
	})

	test('rejects a directory even when its name has an image extension', async () => {
		expect(
			await validateDroppedPath('C:/tmp/album.png', async () => false),
		).toEqual({
			ok: false,
			message: FEEDBACK_FILE_NOT_FOUND,
		})
	})

	test('rejects when the file check rejects', async () => {
		expect(
			await validateDroppedPath('C:/tmp/photo.jpg', async () => {
				throw new Error('stat failed')
			}),
		).toEqual({
			ok: false,
			message: FEEDBACK_FILE_NOT_FOUND,
		})
	})

	test('accepts a supported image file', async () => {
		expect(
			await validateDroppedPath('C:/tmp/photo.JPG', async () => true),
		).toEqual({
			ok: true,
			path: 'C:/tmp/photo.JPG',
		})
	})
})
