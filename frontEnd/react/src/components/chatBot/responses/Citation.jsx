import Link from './Link'

export default function Citation({ data }) {
    if (data?.source !== 'medical-book') return <Link data={data} />

    const pages = Array.isArray(data.pages)
        ? [...new Set(data.pages.filter(page => Number.isInteger(page) && page > 0))]
        : []
    // Previous conversations store page numbers and ranges separately.
    const entries = Array.isArray(data.entries)
        ? data.entries.filter(entry => typeof entry?.title === 'string' && Number.isInteger(entry.page) && entry.page > 0)
        : pages.map(page => ({
            title: 'Medical_book.pdf',
            page,
            startLine: data.lineRanges?.[page]?.[0],
            endLine: data.lineRanges?.[page]?.[1]
        }))
    if (!entries.length) return null
    const heading = data.retrievedOnly ? 'Retrieved book passages' : 'Book references'

    return (
        <aside aria-label={heading} className='rounded-lg border border-border bg-card p-3 text-sm'>
            <p className='font-semibold'>{heading}</p>
            <ul className='mt-1 ml-5 list-disc text-subtext'>
                {entries.map(({ sourceId, title, page, startLine, endLine }) => {
                    let lineLabel = ''
                    if (Number.isInteger(startLine) && Number.isInteger(endLine) && startLine > 0 && endLine >= startLine) {
                        lineLabel = startLine === endLine ? `, line ${startLine}` : `, lines ${startLine}–${endLine}`
                    }
                    const referenceLabel = !data.retrievedOnly && sourceId ? `[${sourceId}] ` : ''
                    return <li key={`${title}:${page}`} className='wrap-anywhere'>{referenceLabel}{title} · PDF page {page}{lineLabel}</li>
                })}
            </ul>
        </aside>
    )
}
