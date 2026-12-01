import { asItems, asText } from './responseData'

export default function Card({ data }) {
    const cards = asItems(data)
    if (!cards.length) return null

    return (
        <div className='grid gap-3 sm:grid-cols-2'>
            {cards.map(({ title, value, description }, index) => (
                <section key={index} className='min-w-0 wrap-anywhere rounded-lg border border-border bg-card p-4'>
                    <p className='text-subtext'>{asText(title)}</p>
                    <h3 className='text-xl font-bold'>{asText(value)}</h3>
                    <p>{asText(description)}</p>
                </section>
            ))}
        </div>
    )
}
