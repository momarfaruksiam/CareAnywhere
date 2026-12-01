import { asText } from './responseData'

export default function Table({ data }) {
    const { title, columns, rows } = data ?? {}
    if (!Array.isArray(columns) || !columns.length || !Array.isArray(rows)) return null

    return (
        <section className='min-w-0'>
            {asText(title) && <h3 className='font-semibold'>{asText(title)}</h3>}
            <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                    <thead>
                        <tr>
                            {columns.map((column, index) => (
                                <th key={index} scope='col' className='border border-border p-2 text-left'>{asText(column)}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.filter(Array.isArray).map((row, index) => (
                            <tr key={index}>
                                {columns.map((_, column) => <td key={column} className='border border-border p-2'>{asText(row[column])}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    )
}
