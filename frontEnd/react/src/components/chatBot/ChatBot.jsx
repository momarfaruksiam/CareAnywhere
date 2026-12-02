import { lazy, Suspense } from 'react'
import Accordion from './responses/Accordion'
import Alert from './responses/Alert'
import Audio from './responses/Audio'
import Button from './responses/Button'
import Card from './responses/Card'
import Citation from './responses/Citation'
import Code from './responses/Code'
import Comparison from './responses/Comparison'
import Diagram from './responses/Diagram'
import Divider from './responses/Divider'
import File from './responses/File'
import Image from './responses/Image'
import Link from './responses/Link'
import Markdown from './responses/Markdown'
import Math from './responses/Math'
import Statistics from './responses/Statistics'
import Table from './responses/Table'
import Text from './responses/Text'
import Timeline from './responses/Timeline'
import Video from './responses/Video'

const Chart = lazy(() => import('./responses/Chart'))
const LocationMap = lazy(() => import('./responses/Map').catch(() => ({
    default: function MapUnavailable() {
        return <p role='status' className='text-subtext'>The map couldn’t load. Refresh the page to try again.</p>
    }
})))

const components = {
    accordion: Accordion, alert: Alert, audio: Audio, button: Button, card: Card,
    chart: Chart, citation: Citation, code: Code, comparison: Comparison, diagram: Diagram,
    divider: Divider, file: File, image: Image, link: Link, map: LocationMap,
    markdown: Markdown, math: Math, statistics: Statistics, table: Table, text: Text,
    timeline: Timeline, video: Video,
}

export default function ChatBot({ conversation, status, loading, onAction }) {
    const messages = Array.isArray(conversation) ? conversation : []

    return (
        <div className='flex flex-col gap-6'>
            {messages.map((msg, index) => {
                if (!Array.isArray(msg?.content)) return null

                return (
                    <div
                        key={msg.id ?? index}
                        className={`min-w-0 ${msg.role === 'user'
                            ? 'bg-card border border-border rounded-xl p-3 ml-auto w-fit max-w-[80%]'
                            : 'w-full'
                        }`}
                    >
                        <div className='flex flex-col gap-3'>
                            {msg.content.map((item, blockIndex) => {
                                if (typeof item?.type !== 'string' || !Object.hasOwn(components, item.type)) return null
                                const Component = components[item.type]

                                if (item.type === 'image' && msg.role === 'user') {
                                    return <Image key={blockIndex} data={item.data} attachment />
                                }

                                return (
                                    <Suspense key={blockIndex} fallback={<p className='text-sm text-subtext'>Loading response content…</p>}>
                                        <Component data={item.data} onAction={loading ? undefined : onAction} />
                                    </Suspense>
                                )
                            })}
                        </div>
                    </div>
                )
            })}

            {loading && (
                <div role='status' className='flex items-center gap-2 text-sm text-subtext'>
                    <span aria-hidden='true' className='size-4 animate-spin rounded-full border-2 border-border border-t-main' />
                    <span>{status || 'Generating response...'}</span>
                </div>
            )}
        </div>
    )
}
