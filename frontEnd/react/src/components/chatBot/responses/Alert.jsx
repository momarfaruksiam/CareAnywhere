import { asText } from './responseData'

const styles = {
    info: 'border-main',
    information: 'border-main',
    success: 'border-green-500',
    warning: 'border-amber-500',
    danger: 'border-red-500',
}

export default function Alert({ data }) {
    if (!data || typeof data !== 'object') return null
    const variant = data.variant ?? data.severity
    const style = typeof variant === 'string' && Object.hasOwn(styles, variant) ? styles[variant] : styles.info

    return (
        <section role='note' className={`rounded border-l-4 bg-card p-3 ${style}`}>
            <strong>{asText(data.title)}</strong>
            <p>{asText(data.message)}</p>
        </section>
    )
}
