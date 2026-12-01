const types = { hospital: 'Hospital', clinic: 'Clinic', pharmacy: 'Pharmacy', doctors: 'Doctor' }

export default function NearbyPlaces({ places, selected, setSelected, location, loading }) {
    return (
        <section aria-labelledby='nearby-results'>
            <h2 id='nearby-results' className='mb-2 text-lg font-semibold'>Healthcare facilities</h2>
            {location && !loading && places.length > 0 && (
                <ul className='max-h-80 space-y-2 overflow-y-auto pr-1'>
                    {places.map(place => {
                        const endpoints = `${location.lat},${location.lng};${place.lat},${place.lng}`
                        const directions = `https://www.openstreetmap.org/directions?route=${encodeURIComponent(endpoints)}`
                        return (
                            <li key={place.id} className={`rounded-lg border bg-card p-3 ${selected?.id === place.id ? 'border-main' : 'border-border'}`}>
                                <button type='button' aria-pressed={selected?.id === place.id} onClick={() => setSelected(place)}
                                    className='block w-full text-left font-semibold text-main hover:underline'>
                                    {place.name}
                                </button>
                                <p className='text-sm text-subtext'>{types[place.type]} · {place.distance.toFixed(1)} km</p>
                                {place.address && <p className='text-sm'>{place.address}</p>}
                                {place.phone && <p className='text-sm'>{place.phone}</p>}
                                <a href={directions} target='_blank' rel='noopener noreferrer' className='text-sm text-main underline'>Directions</a>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
