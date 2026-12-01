export function asText(value) {
    return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

export function asItems(value) {
    const items = Array.isArray(value) ? value : [value]
    return items.filter(item => item && typeof item === 'object' && !Array.isArray(item))
}
