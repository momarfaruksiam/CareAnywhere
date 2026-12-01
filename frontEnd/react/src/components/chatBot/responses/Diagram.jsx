import { asItems, asText } from './responseData'

export default function Diagram({ data }) {
    return (
        <div className='flex flex-col items-center gap-2'>
            {asItems(data?.nodes).map(({ label }, index) => (
                <div key={index} className='flex flex-col items-center gap-2'>
                    {index > 0 && <span aria-hidden='true'>↓</span>}
                    <div className='rounded border border-border bg-card p-3'>{asText(label)}</div>
                </div>
            ))}
        </div>
    )
}
