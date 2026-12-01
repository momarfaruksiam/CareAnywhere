import { asItems } from './responseData'

const actions = new Set(['send_message', 'nearby_healthcares', 'submit_form', 'request_appointment', 'request_reminder'])

export default function Button({ data, onAction }) {
    return (
        <div className='flex flex-wrap gap-2'>
            {asItems(data).filter(item => typeof item.label === 'string' && item.label.trim()).map((item, index) => {
                const enabled = typeof onAction === 'function' && actions.has(item.action)
                return (
                    <button key={index} type='button' disabled={!enabled} onClick={enabled ? () => onAction(item) : undefined}
                        className='rounded-lg border border-border px-3 py-2 disabled:opacity-40'>
                        {item.label}
                    </button>
                )
            })}
        </div>
    )
}
