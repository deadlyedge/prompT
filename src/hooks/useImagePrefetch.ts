import { useEffect } from 'react'
import { prefetchImage } from '../lib/imageCache'

export function useImagePrefetch(
	currentPath: string | undefined,
	previousPath: string | undefined,
	nextPath: string | undefined,
): void {
	useEffect(() => {
		if (currentPath === undefined) return
		if (previousPath !== undefined) prefetchImage(previousPath)
		if (nextPath !== undefined) prefetchImage(nextPath)
	}, [currentPath, previousPath, nextPath])
}
