import { ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { asItems, asText } from './responseData'

const colors = ['var(--main)', '#16a34a', '#d97706', '#9333ea', '#0891b2']
const tooltipStyle = { background: 'var(--card)', color: 'var(--text)', borderColor: 'var(--border)' }

export default function Chart({ data }) {
    const chart = Array.isArray(data) ? { values: data, xKey: 'day' } : data
    const { title, chartType = 'line', values, xKey = 'name', yKey = 'value', unit } = chart ?? {}
    if (typeof xKey !== 'string' || typeof yKey !== 'string') return null

    const points = asItems(values).flatMap(point => {
        if (!Object.hasOwn(point, xKey) || !Object.hasOwn(point, yKey)) return []
        const value = point[yKey]
        if (!Number.isFinite(value) || (chartType === 'pie' && value < 0)) return []
        return [{ label: asText(point[xKey]), value }]
    })
    if (!points.length || (chartType === 'pie' && !points.some(point => point.value > 0))) return null

    const CartesianChart = chartType === 'bar' ? BarChart : LineChart
    return (
        <figure className='min-w-0 rounded-lg border border-border p-3'>
            {asText(title) && <figcaption className='font-semibold'>{asText(title)}</figcaption>}
            <div className='h-72 w-full min-w-0'>
                <ResponsiveContainer width='100%' height='100%' minWidth={0}>
                    {chartType === 'pie' ? (
                        <PieChart>
                            <Pie data={points} dataKey='value' nameKey='label' label isAnimationActive={false}>
                                {points.map((_, index) => <Cell key={index} fill={colors[index % colors.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={tooltipStyle} />
                            <Legend />
                        </PieChart>
                    ) : (
                        <CartesianChart data={points}>
                            <CartesianGrid stroke='var(--border)' />
                            <XAxis dataKey='label' stroke='var(--subtext)' minTickGap={12} />
                            <YAxis stroke='var(--subtext)' unit={asText(unit)} />
                            <Tooltip contentStyle={tooltipStyle} />
                            {chartType === 'bar'
                                ? <Bar dataKey='value' fill='var(--main)' isAnimationActive={false} />
                                : <Line dataKey='value' stroke='var(--main)' strokeWidth={2} isAnimationActive={false} />}
                        </CartesianChart>
                    )}
                </ResponsiveContainer>
            </div>
        </figure>
    )
}
