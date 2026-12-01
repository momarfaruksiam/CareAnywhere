import { asItems, asText } from './responseData'

export default function Timeline({ data }) {
    return (
        <ol className='ml-2 space-y-4 border-l border-border pl-4'>
            {asItems(data?.items).map(({ time, title, description }, index) => (
                <li key={index}>
                    <small className='text-subtext'>{asText(time)}</small>
                    <h3 className='font-semibold'>{asText(title)}</h3>
                    <p>{asText(description)}</p>
                </li>
            ))}
        </ol>
    )
}
