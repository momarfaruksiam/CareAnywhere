const categories = [
    { name: 'All', value: 'all' },
    { name: 'Hospitals', value: 'hospital' },
    { name: 'Clinics', value: 'clinic' },
    { name: 'Pharmacies', value: 'pharmacy' },
    { name: 'Doctors', value: 'doctors' }
]

export default function Categories({ category, setCategory }) {

    return (
        <div className='flex flex-wrap gap-2'>

            {categories.map(item => (

                <button
                    key={item.value}
                    type='button'
                    aria-pressed={category === item.value}
                    onClick={() => setCategory(item.value)}
                    className={`px-4 py-2 text-sm rounded-full border cursor-pointer transition-colors ${
                        category === item.value
                            ? 'border-main text-main bg-main/5'
                            : 'border-border bg-card text-subtext hover:border-main'
                    }`}
                >
                    {item.name}
                </button>

            ))}

        </div>
    )
}