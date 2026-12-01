import Link from './Link'

export default function Citation({ data }) {
    if (data?.source !== 'medical-book') return <Link data={data} />

    const pages = Array.isArray(data.pages)
        ? [...new Set(data.pages.filter(page => Number.isInteger(page) && page > 0))]
        : []
    if (!pages.length) return null
    const heading = data.retrievedOnly ? 'Retrieved book passages' : 'Book references'

    return (
        <aside aria-label={heading} className='rounded-lg border border-border bg-card p-3 text-sm'>
            <p className='font-semibold'>{heading}</p>
            <ul className='mt-1 ml-5 list-disc text-subtext'>
                {pages.map(page => {
                    const range = data.lineRanges?.[page]
                    let lineLabel = ''
                    if (Array.isArray(range) && Number.isInteger(range[0]) && Number.isInteger(range[1]) &&
                        range[0] > 0 && range[1] >= range[0]) {
                        lineLabel = range[0] === range[1] ? `, line ${range[0]}` : `, lines ${range[0]}–${range[1]}`
                    }
                    return <li key={page}>Medical_book.pdf · PDF page {page}{lineLabel}</li>
                })}
            </ul>
        </aside>
    )
}
