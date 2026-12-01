const legends = [
    { name: 'Search location', color: 'bg-blue-500' },
    { name: 'Hospital', color: 'bg-red-500' },
    { name: 'Clinic / Doctor', color: 'bg-green-500' },
    { name: 'Pharmacy', color: 'bg-purple-600' }
]

export default function MapLegend() {

    return (
        <div className='flex flex-wrap gap-4 text-xs text-subtext'>

            {legends.map(item => (

                <div
                    key={item.name}
                    className='flex items-center gap-1'
                >

                    <span className={`size-2 rounded-full ${item.color}`} />

                    {item.name}

                </div>

            ))}

        </div>
    )
}