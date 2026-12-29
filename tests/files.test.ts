import { describe, expect, test } from 'bun:test'
import { DEFAULT_MIME_TYPE, NATURAL_SORT_OPTIONS } from '../src/constants'
import {
	basename,
	dirname,
	findPathIndex,
	getExtension,
	includesTargetPath,
	isSameListing,
	isSupportedExtension,
	isSupportedImage,
	joinPath,
	mimeForPath,
	reconcileListing,
} from '../src/lib/files'

describe('path helpers', () => {
	test('basename handles Windows, POSIX, and trailing separators', () => {
		expect(basename('C:\\Users\\me\\photo.png')).toBe('photo.png')
		expect(basename('/a/b/c.jpg/')).toBe('c.jpg')
		expect(basename('photo.png')).toBe('photo.png')
	})

	test('dirname handles roots, Windows drives, and UNC paths', () => {
		expect(dirname('C:\\Users\\me\\photo.png')).toBe('C:\\Users\\me')
		expect(dirname('C:\\photo.png')).toBe('C:\\')
		expect(dirname('/a/b.png')).toBe('/a')
		expect(dirname('/a.png')).toBe('/')
		expect(dirname('photo.png')).toBe('.')
		expect(dirname('\\\\server\\share\\dir\\photo.png')).toBe(
			'\\\\server\\share\\dir',
		)
	})

	test('joinPath preserves separator style', () => {
		expect(joinPath('.', 'a.png')).toBe('a.png')
		expect(joinPath('', 'a.png')).toBe('a.png')
		expect(joinPath('C:\\dir', 'a.png')).toBe('C:\\dir\\a.png')
		expect(joinPath('/dir/', 'a.png')).toBe('/dir/a.png')
	})
})

describe('image format helpers', () => {
	test('getExtension normalizes case and rejects hidden files', () => {
		expect(getExtension('a.PNG')).toBe('png')
		expect(getExtension('a.tar.gz')).toBe('gz')
		expect(getExtension('noext')).toBe('')
		expect(getExtension('.hidden')).toBe('')
	})

	test('supports configured image extensions and MIME types', () => {
		expect(isSupportedExtension('png')).toBe(true)
		expect(isSupportedExtension('txt')).toBe(false)
		expect(isSupportedImage('cover.JPG')).toBe(true)
		expect(isSupportedImage('capture.tiff')).toBe(true)
		expect(isSupportedImage('notes.txt')).toBe(false)
		expect(isSupportedImage('.png')).toBe(false)
		expect(mimeForPath('cover.jpg')).toBe('image/jpeg')
		expect(mimeForPath('cover.PNG')).toBe('image/png')
		expect(mimeForPath('cover.txt')).toBe(DEFAULT_MIME_TYPE)
	})

	test('natural sort puts img2 before img10', () => {
		const sorted = ['img10.png', 'img2.png', 'img1.png'].sort((a, b) =>
			a.localeCompare(b, undefined, NATURAL_SORT_OPTIONS),
		)
		expect(sorted).toEqual(['img1.png', 'img2.png', 'img10.png'])
	})

	test('findPathIndex prefers exact matches and unique case-insensitive matches', () => {
		expect(findPathIndex(['C:/a.png', 'C:/b.png'], 'C:/b.png')).toBe(1)
		expect(findPathIndex(['C:/A.png', 'C:/B.png'], 'c:/a.png')).toBe(0)
		expect(findPathIndex(['C:/A.png', 'C:/a.png'], 'C:/a.png')).toBe(1)
		expect(findPathIndex(['C:/A.png', 'C:/a.png'], 'c:/a.png')).toBe(-1)
		expect(findPathIndex(['C:/A.png', 'C:/a.png'], 'C:/b.png')).toBe(-1)
	})
})

describe('reconcileListing', () => {
	test('keeps the current file selected when files are reordered', () => {
		expect(reconcileListing(['a.png', 'b.png'], 1, ['b.png', 'a.png'])).toEqual(
			{
				files: ['b.png', 'a.png'],
				index: 0,
			},
		)
	})

	test('falls back to case-insensitive matching', () => {
		expect(
			reconcileListing(['C:/A.png', 'C:/B.png'], 0, ['C:/a.png', 'C:/B.png']),
		).toEqual({
			files: ['C:/a.png', 'C:/B.png'],
			index: 0,
		})
	})

	test('clamps the index when the current file disappears', () => {
		expect(
			reconcileListing(['a.png', 'b.png', 'c.png'], 2, ['a.png', 'b.png']),
		).toEqual({
			files: ['a.png', 'b.png'],
			index: 1,
		})
	})

	test('handles empty listings and initial selection', () => {
		expect(reconcileListing(['a.png'], 0, [])).toEqual({
			files: [],
			index: -1,
		})
		expect(reconcileListing([], -1, ['a.png', 'b.png'])).toEqual({
			files: ['a.png', 'b.png'],
			index: 0,
		})
	})
})

describe('listing and watch helpers', () => {
	test('detects identical and changed listings', () => {
		expect(isSameListing(['a.png', 'b.png'], ['a.png', 'b.png'])).toBe(true)
		expect(isSameListing(['a.png'], ['a.png', 'b.png'])).toBe(false)
		expect(isSameListing(['a.png', 'b.png'], ['b.png', 'a.png'])).toBe(false)
	})

	test('matches changed paths by full path or file name', () => {
		const target = 'C:\\Images\\a.png'
		expect(includesTargetPath([target], target)).toBe(true)
		expect(includesTargetPath(['C:\\IMAGES\\A.PNG'], target)).toBe(true)
		expect(includesTargetPath(['a.png'], target)).toBe(true)
		expect(includesTargetPath(['C:\\Images\\b.png'], target)).toBe(false)
		expect(includesTargetPath([target], undefined)).toBe(false)
		expect(includesTargetPath([], target)).toBe(false)
	})
})
