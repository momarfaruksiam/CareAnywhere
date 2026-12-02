const attachmentTypes = new Set(['image', 'file'])
const maxAttachments = 4
const maxAttachmentBytes = 5 * 1024 * 1024
const fileTypes = {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    txt: 'text/plain',
    md: 'text/markdown',
    csv: 'text/csv',
    tsv: 'text/tsv',
    json: 'application/json'
}

function detectImageType(encoded) {
    const header = Buffer.from(encoded.slice(0, 16), 'base64')
    if (header.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
    if (header.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg'

    const container = header.toString('ascii', 0, 4)
    const format = header.toString('ascii', 8, 12)
    if (container === 'RIFF' && format === 'WEBP') return 'image/webp'

    return null
}

function attachmentInput(block) {
    const { src, name, size } = block.data ?? {}
    const maxDataUrlLength = Math.ceil(maxAttachmentBytes / 3) * 4 + 256
    if (typeof src !== 'string' || src.length > maxDataUrlLength) return null

    const match = /^data:[^,]*;base64,([A-Za-z0-9+/]+={0,2})$/i.exec(src)
    if (!match) return null

    const encoded = match[1]
    if (encoded.length % 4 !== 0) return null

    const byteLength = Buffer.byteLength(encoded, 'base64')
    if (byteLength > maxAttachmentBytes) return null

    // Upload metadata can be empty or incorrect on mobile browsers.
    const imageType = detectImageType(encoded)
    if (imageType) {
        return {
            type: 'input_image',
            image_url: `data:${imageType};base64,${encoded}`,
            detail: 'auto'
        }
    }
    if (block.type === 'image') return null

    if (typeof name !== 'string' || name.length > 255) return null
    if (/[\\/\u0000-\u001f]/.test(name) || size !== byteLength) return null

    const extension = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase()
    if (!extension || !Object.hasOwn(fileTypes, extension)) return null

    return { type: 'input_file', filename: name, file_data: `data:${fileTypes[extension]};base64,${encoded}` }
}

function savedUserContent(blocks) {
    return blocks.flatMap(block => {
        if (['text', 'markdown'].includes(block?.type) && typeof block.data === 'string') {
            return [{ type: block.type, data: block.data.trim().slice(0, 40000) }]
        }
        if (!attachmentTypes.has(block?.type)) return []
        const { src, name, alt, mimeType, size } = block.data
        if (block.type === 'image') {
            return [{ type: 'image', data: { src, alt: typeof alt === 'string' ? alt.slice(0, 255) : '', mimeType: detectImageType(src.split(',')[1]) } }]
        }
        return [{ type: 'file', data: {
            src,
            name: typeof name === 'string' ? name.slice(0, 255) : 'Attachment',
            size: Number.isInteger(size) ? size : 0,
            mimeType: typeof mimeType === 'string' ? mimeType.slice(0, 100) : ''
        } }]
    })
}

module.exports = { attachmentTypes, maxAttachments, attachmentInput, savedUserContent }
