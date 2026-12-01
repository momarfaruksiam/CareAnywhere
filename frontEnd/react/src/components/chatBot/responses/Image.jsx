import { useState } from 'react'
import { asText } from './responseData'
import safeUrl from './safeUrl'

export default function Image({ data, attachment = false }) {
    const [failedSource, setFailedSource] = useState(null)

    const src = data?.src
    const alt = asText(data?.alt) || 'Image attachment'
    const caption = asText(data?.caption)

    if (typeof src !== 'string') return null

    const validSource =
        safeUrl(src) ||
        /^data:image\/(jpeg|png|webp);base64,/.test(src)

    if (!validSource) return null

    if (attachment) {
        return (
            <figure className='w-56 max-w-full'>
                {failedSource === src ? (
                    <figcaption className='text-sm text-subtext'>Preview unavailable for {alt}</figcaption>
                ) : (
                    <img
                        src={src}
                        alt={alt}
                        className='block h-auto max-h-56 w-full rounded-lg object-contain'
                        referrerPolicy='no-referrer'
                        onError={() => setFailedSource(src)}
                    />
                )}
            </figure>
        )
    }

    return (
        <figure className='flex flex-col gap-2'>

            <img
                src={src}
                alt={alt}
                className='max-w-full max-h-96 object-contain rounded-lg'
                loading='lazy'
                referrerPolicy='no-referrer'
            />

            {caption && (

                <figcaption className='text-xs text-subtext'>
                    {caption}
                </figcaption>

            )}

        </figure>
    )
}
