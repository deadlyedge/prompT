import { describe, expect, test } from 'bun:test'
import {
	acceleratorFromKeyEvent,
	DEFAULT_TOGGLE_SHORTCUT,
	formatShortcut,
	isValidAccelerator,
} from '../src/lib/shortcut'

describe('shortcut accelerator', () => {
	test('builds the accelerator from modifiers and a key', () => {
		expect(
			acceleratorFromKeyEvent({
				code: 'NumpadDecimal',
				ctrlKey: true,
				altKey: false,
				shiftKey: false,
				metaKey: true,
			}),
		).toBe('Super+Control+NumpadDecimal')
		expect(
			acceleratorFromKeyEvent({
				code: 'KeyN',
				ctrlKey: true,
				altKey: true,
				shiftKey: false,
				metaKey: false,
			}),
		).toBe('Control+Alt+KeyN')
	})

	test('rejects modifier-only keys, bare keys, and unknown codes', () => {
		expect(
			acceleratorFromKeyEvent({
				code: 'ControlLeft',
				ctrlKey: true,
				altKey: false,
				shiftKey: false,
				metaKey: false,
			}),
		).toBeNull()
		expect(
			acceleratorFromKeyEvent({
				code: 'KeyN',
				ctrlKey: false,
				altKey: false,
				shiftKey: false,
				metaKey: false,
			}),
		).toBeNull()
		expect(
			acceleratorFromKeyEvent({
				code: 'IntlBackslash',
				ctrlKey: true,
				altKey: false,
				shiftKey: false,
				metaKey: false,
			}),
		).toBeNull()
	})

	test('validates stored accelerators', () => {
		expect(isValidAccelerator(DEFAULT_TOGGLE_SHORTCUT)).toBe(true)
		expect(isValidAccelerator('Control+F5')).toBe(true)
		expect(isValidAccelerator('Control')).toBe(false)
		expect(isValidAccelerator('Control+NotAKey')).toBe(false)
		expect(isValidAccelerator('Control+Control+KeyN')).toBe(false)
	})

	test('formats accelerators for display', () => {
		expect(formatShortcut(DEFAULT_TOGGLE_SHORTCUT)).toBe('Win+Ctrl+Numpad .')
		expect(formatShortcut('Control+Alt+KeyN')).toBe('Ctrl+Alt+N')
		expect(formatShortcut('Shift+ArrowUp')).toBe('Shift+↑')
	})
})
