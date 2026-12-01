import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

const components = {
    img: ({ alt }) => alt || null,
    table: ({ children }) => <div className='overflow-x-auto'><table>{children}</table></div>,
}

export default function Markdown({ data }) {
    if (typeof data !== 'string') return null

    return (
        <div className='ai-response min-w-0 wrap-anywhere'>
            <ReactMarkdown skipHtml remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]} components={components}>
                {data}
            </ReactMarkdown>
        </div>
    )
}
