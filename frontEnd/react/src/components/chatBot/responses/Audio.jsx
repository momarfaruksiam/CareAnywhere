import { asItems, asText } from './responseData'
import safeUrl from './safeUrl'

export default function Audio({ data }) {
    return (
        <div className='grid gap-3'>
            {asItems(data).map(({ src, caption }, index) => {
                const url = safeUrl(src)
                if (!url) return null

                return (
                    <figure key={index}>
                        <audio src={url} controls preload='none' className='max-w-full rounded-lg' />
                        {asText(caption) && <figcaption className='text-sm text-subtext'>{asText(caption)}</figcaption>}
                    </figure>
                )
            })}
        </div>
    )
}
