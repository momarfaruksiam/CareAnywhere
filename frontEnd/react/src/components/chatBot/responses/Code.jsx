import { useState } from 'react'
import { asText } from './responseData'

export default function Code({ data }) {
    const [status, setStatus] = useState('')
    if (typeof data?.code !== 'string') return null

    async function copyCode() {
        try {
            await navigator.clipboard.writeText(data.code)
            setStatus('Copied')
        } catch {
            setStatus('Copy failed')
        }
    }

    return (
        <section className='min-w-0 overflow-hidden rounded-lg border border-border'>
            <header className='flex flex-wrap justify-between gap-2 bg-card p-2'>
                <span>{asText(data.language) || 'Code'}</span>
                <button type='button' onClick={copyCode}>Copy</button>
                {status && <span role='status'>{status}</span>}
            </header>
            <pre className='overflow-x-auto p-3'><code>{data.code}</code></pre>
        </section>
    )
}
