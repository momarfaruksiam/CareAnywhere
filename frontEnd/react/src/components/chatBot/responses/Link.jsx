import { asItems, asText } from './responseData'
import safeUrl from './safeUrl'

export default function Link({ data }) {
    return (
        <div className='flex flex-col gap-2'>
            {asItems(data).map((item, index) => {
                const url = safeUrl(item.url)
                if (!url) return null

                return (
                    <a key={index} href={url} target='_blank' rel='noopener noreferrer' className='wrap-anywhere text-main underline'>
                        {asText(item.title) || asText(item.label) || url}
                    </a>
                )
            })}
        </div>
    )
}
