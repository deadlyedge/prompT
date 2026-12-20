import { useCallback, useEffect, useState } from 'react'
import { ALL_FIELDS } from '../constants'
import { loadSelectedFields, saveSelectedFields } from '../lib/fields'

export function useSelectedFields(): {
	selectedKeys: string[]
	handleToggleField: (key: string, checked: boolean) => void
} {
	const [selectedKeys, setSelectedKeys] = useState<string[]>(() =>
		loadSelectedFields(),
	)

	useEffect(() => {
		saveSelectedFields(selectedKeys)
	}, [selectedKeys])

	const handleToggleField = useCallback((key: string, checked: boolean) => {
		setSelectedKeys((current) => {
			const selected = new Set(current)
			if (checked) {
				selected.add(key)
			} else {
				selected.delete(key)
			}
			return ALL_FIELDS.filter((field) => selected.has(field.key)).map(
				(field) => field.key,
			)
		})
	}, [])

	return { selectedKeys, handleToggleField }
}
