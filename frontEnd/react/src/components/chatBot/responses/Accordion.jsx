import { asItems, asText } from './responseData'

export default function Accordion({ data }) {
    return (
        <div className='space-y-2'>
            {asItems(data?.items).map(({ title, description }, index) => (
                <details key={index} className='rounded border border-border p-3'>
                    <summary className='cursor-pointer font-medium'>{asText(title)}</summary>
                    <p className='mt-2 whitespace-pre-wrap'>{asText(description)}</p>
                </details>
            ))}
        </div>
    )
}
