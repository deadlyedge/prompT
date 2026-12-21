import {
	COMFY_KEYS,
	COMFY_LORA_INPUT_NAME,
	COMFY_LORA_NAME_KEY,
	COMFY_MODEL_INFO_FIELD_KEYS,
	COMFY_MODEL_INPUT_FIELD_MAP,
	COMFY_MODEL_VALUE_SEPARATOR,
} from '../constants'

const modelInputFieldByInputName = new Map<string, string>(
	COMFY_MODEL_INPUT_FIELD_MAP,
)

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function addValue(
	valuesByField: Map<string, string[]>,
	fieldKey: string,
	rawValue: unknown,
): void {
	if (typeof rawValue !== 'string') return
	const value = rawValue.trim()
	if (value === '') return
	const values = valuesByField.get(fieldKey)
	if (values === undefined) {
		valuesByField.set(fieldKey, [value])
		return
	}
	if (!values.includes(value)) values.push(value)
}

function addLoraNames(
	valuesByField: Map<string, string[]>,
	rawValue: unknown,
): void {
	let parsed: unknown = rawValue
	if (typeof rawValue === 'string') {
		try {
			parsed = JSON.parse(rawValue)
		} catch {
			return
		}
	}
	if (!Array.isArray(parsed)) return
	for (const item of parsed) {
		if (!isRecord(item)) continue
		addValue(valuesByField, COMFY_KEYS.lora, item[COMFY_LORA_NAME_KEY])
	}
}

export function parseModelInfo(
	promptText: string | null,
): Record<string, string> | null {
	if (promptText === null) return null
	let parsed: unknown
	try {
		parsed = JSON.parse(promptText)
	} catch {
		return null
	}
	if (!isRecord(parsed)) return null

	const valuesByField = new Map<string, string[]>()
	for (const node of Object.values(parsed)) {
		if (!isRecord(node)) continue
		const inputs = node.inputs
		if (!isRecord(inputs)) continue
		for (const [inputName, rawValue] of Object.entries(inputs)) {
			const fieldKey = modelInputFieldByInputName.get(inputName)
			if (fieldKey !== undefined) {
				addValue(valuesByField, fieldKey, rawValue)
				continue
			}
			if (inputName === COMFY_LORA_INPUT_NAME) {
				addLoraNames(valuesByField, rawValue)
			}
		}
	}

	const result: Record<string, string> = {}
	for (const key of COMFY_MODEL_INFO_FIELD_KEYS) {
		const values = valuesByField.get(key)
		if (values !== undefined && values.length > 0) {
			result[key] = values.join(COMFY_MODEL_VALUE_SEPARATOR)
		}
	}
	return Object.keys(result).length > 0 ? result : null
}
