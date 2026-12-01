import { asText } from './responseData'

export default function Text({ data }) {
    return <p className='whitespace-pre-wrap wrap-break-word'>{asText(data)}</p>
}
