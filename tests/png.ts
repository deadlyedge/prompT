import { PNG_SIGNATURE } from '../src/constants'

export interface TestTextChunk {
	keyword: string
	value: string
	type?: 'tEXt' | 'iTXt'
	compressed?: boolean
}

const textEncoder = new TextEncoder()

function encodeText(text: string): Uint8Array {
	return textEncoder.encode(text)
}

function concatParts(parts: readonly Uint8Array[]): Uint8Array {
	const totalLength = parts.reduce((total, part) => total + part.length, 0)
	const result = new Uint8Array(totalLength)
	let offset = 0
	for (const part of parts) {
		result.set(part, offset)
		offset += part.length
	}
	return result
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
	const chunk = new Uint8Array(12 + data.length)
	const view = new DataView(chunk.buffer)
	view.setUint32(0, data.length)
	chunk.set(encodeText(type), 4)
	chunk.set(data, 8)
	// The parser only needs chunk length/type and data; CRC bytes are skipped.
	return chunk
}

export function buildTestPng(chunks: readonly TestTextChunk[]): Uint8Array {
	const parts: Uint8Array[] = [Uint8Array.from(PNG_SIGNATURE)]

	for (const chunk of chunks) {
		const keyword = encodeText(chunk.keyword)
		const value = encodeText(chunk.value)
		const dataParts: Uint8Array[] = [keyword, Uint8Array.of(0)]
		if (chunk.type === 'iTXt') {
			dataParts.push(
				Uint8Array.of(chunk.compressed ? 1 : 0, 0),
				Uint8Array.of(0, 0),
			)
		}
		dataParts.push(value)
		parts.push(makeChunk(chunk.type ?? 'tEXt', concatParts(dataParts)))
	}

	return concatParts(parts)
}
