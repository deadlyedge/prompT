import { WINDOW_BOUNDS_MIN_VISIBLE_PX } from '../constants'

export interface WindowBounds {
	x: number
	y: number
	width: number
	height: number
	maximized: boolean
}

export interface DisplayArea {
	x: number
	y: number
	width: number
	height: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null
}

function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value)
}

export function parseWindowBounds(raw: string | null): WindowBounds | null {
	if (raw === null) return null
	try {
		const parsed: unknown = JSON.parse(raw)
		if (!isRecord(parsed)) return null
		const { x, y, width, height, maximized } = parsed
		if (
			!isFiniteNumber(x) ||
			!isFiniteNumber(y) ||
			!isFiniteNumber(width) ||
			!isFiniteNumber(height)
		) {
			return null
		}
		if (width <= 0 || height <= 0) return null
		return { x, y, width, height, maximized: maximized === true }
	} catch {
		return null
	}
}

// A saved position is only useful when a monitor still covers enough of it.
export function isVisibleOnDisplays(
	bounds: Pick<WindowBounds, 'x' | 'y' | 'width' | 'height'>,
	displays: readonly DisplayArea[],
): boolean {
	return displays.some((display) => {
		const overlapX =
			Math.min(bounds.x + bounds.width, display.x + display.width) -
			Math.max(bounds.x, display.x)
		const overlapY =
			Math.min(bounds.y + bounds.height, display.y + display.height) -
			Math.max(bounds.y, display.y)
		return (
			overlapX >= WINDOW_BOUNDS_MIN_VISIBLE_PX &&
			overlapY >= WINDOW_BOUNDS_MIN_VISIBLE_PX
		)
	})
}
