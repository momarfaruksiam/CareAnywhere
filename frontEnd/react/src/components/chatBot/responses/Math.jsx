import Markdown from './Markdown'

export default function Math({ data }) {
    const latex = typeof data === 'string' ? data : data?.latex
    if (typeof latex !== 'string' || !latex.trim()) return null

    return <Markdown data={`$$\n${latex}\n$$`} />
}
