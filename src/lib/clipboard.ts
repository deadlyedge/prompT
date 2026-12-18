import { writeText } from '@tauri-apps/plugin-clipboard-manager'

export async function copyText(text: string): Promise<void> {
	try {
		await writeText(text)
	} catch (error) {
		if (typeof navigator !== 'undefined' && navigator.clipboard) {
			await navigator.clipboard.writeText(text)
			return
		}
		throw error
	}
}
