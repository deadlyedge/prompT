// Win+Ctrl+Numpad . mirrors the Arke "Open with" shortcut habit. The string is
// the accelerator syntax parsed by the global shortcut plugin.
export const DEFAULT_TOGGLE_SHORTCUT = 'Super+Control+NumpadDecimal'

const MODIFIER_TOKENS = ['Super', 'Control', 'Alt', 'Shift'] as const
type ModifierToken = (typeof MODIFIER_TOKENS)[number]
const MODIFIER_TOKEN_SET: ReadonlySet<string> = new Set(MODIFIER_TOKENS)

// DOM KeyboardEvent.code values that the global shortcut parser accepts.
const KEY_CODE_PATTERN =
	/^(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-9]|2[0-4])|Numpad(?:[0-9]|Decimal|Add|Subtract|Multiply|Divide|Enter|Equal)|Arrow(?:Up|Down|Left|Right)|Backquote|Backslash|BracketLeft|BracketRight|Comma|Equal|Minus|Period|Quote|Semicolon|Slash|Space|Tab|Enter|Escape|Backspace|Delete|Insert|Home|End|PageUp|PageDown|CapsLock|NumLock|ScrollLock|PrintScreen|Pause)$/

const KEY_LABELS: Record<string, string> = {
	ArrowUp: '↑',
	ArrowDown: '↓',
	ArrowLeft: '←',
	ArrowRight: '→',
	Backquote: '`',
	Backslash: '\\',
	BracketLeft: '[',
	BracketRight: ']',
	Comma: ',',
	Equal: '=',
	Minus: '-',
	Period: '.',
	Quote: "'",
	Semicolon: ';',
	Slash: '/',
	Space: 'Space',
	Tab: 'Tab',
	Enter: 'Enter',
	Escape: 'Esc',
	Backspace: 'Backspace',
	Delete: 'Del',
	Insert: 'Insert',
	Home: 'Home',
	End: 'End',
	PageUp: 'Page Up',
	PageDown: 'Page Down',
	CapsLock: 'Caps Lock',
	NumLock: 'Num Lock',
	ScrollLock: 'Scroll Lock',
	PrintScreen: 'Print Screen',
	Pause: 'Pause',
}

const NUMPAD_LABELS: Record<string, string> = {
	Decimal: 'Numpad .',
	Add: 'Numpad +',
	Subtract: 'Numpad -',
	Multiply: 'Numpad *',
	Divide: 'Numpad /',
	Enter: 'Numpad Enter',
	Equal: 'Numpad =',
}

export interface ShortcutKeyEvent {
	code: string
	ctrlKey: boolean
	altKey: boolean
	shiftKey: boolean
	metaKey: boolean
}

// Builds the accelerator string for a key press. Returns null for modifier-only
// presses, unsupported keys, and combinations without a modifier (a bare key
// would be taken from every other application).
export function acceleratorFromKeyEvent(
	event: ShortcutKeyEvent,
): string | null {
	if (!KEY_CODE_PATTERN.test(event.code)) return null
	const modifiers: ModifierToken[] = []
	if (event.metaKey) modifiers.push('Super')
	if (event.ctrlKey) modifiers.push('Control')
	if (event.altKey) modifiers.push('Alt')
	if (event.shiftKey) modifiers.push('Shift')
	if (modifiers.length === 0) return null
	return [...modifiers, event.code].join('+')
}

export function isValidAccelerator(value: string): boolean {
	const tokens = value.split('+')
	if (tokens.length < 2) return false
	const key = tokens[tokens.length - 1] ?? ''
	if (!KEY_CODE_PATTERN.test(key)) return false
	const modifiers = tokens.slice(0, -1)
	if (modifiers.some((token) => !MODIFIER_TOKEN_SET.has(token))) return false
	return new Set(modifiers).size === modifiers.length
}

function keyLabel(token: string): string {
	if (token.startsWith('Key')) return token.slice(3)
	if (token.startsWith('Digit')) return token.slice(5)
	if (token.startsWith('Numpad')) {
		const suffix = token.slice(6)
		if (/^[0-9]$/.test(suffix)) return `Numpad ${suffix}`
		return NUMPAD_LABELS[suffix] ?? token
	}
	return KEY_LABELS[token] ?? token
}

export function formatShortcut(accelerator: string): string {
	const tokens = accelerator.split('+')
	const key = tokens[tokens.length - 1] ?? ''
	const modifiers = tokens.slice(0, -1).map((token) => {
		switch (token) {
			case 'Super':
				return 'Win'
			case 'Control':
				return 'Ctrl'
			default:
				return token
		}
	})
	return [...modifiers, keyLabel(key)].join('+')
}
