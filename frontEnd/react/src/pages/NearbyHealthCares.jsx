import { useEffect, useRef, useState } from 'react'
import SearchBar from '../components/nearbyHealthCares/SearchBar'
import Categories from '../components/nearbyHealthCares/Categories'
import Map from '../components/nearbyHealthCares/Map'
import NearbyPlaces from '../components/nearbyHealthCares/NearbyPlaces'
import MapLegend from '../components/nearbyHealthCares/MapLegend'

const facilityTypes = ['hospital', 'clinic', 'pharmacy', 'doctors']

function validCoordinates(lat, lng) {
    return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
}

function distanceBetween(origin, lat, lng) {
    const radians = degrees => degrees * Math.PI / 180
    const a = Math.sin(radians(lat - origin.lat) / 2) ** 2 +
        Math.cos(radians(origin.lat)) * Math.cos(radians(lat)) * Math.sin(radians(lng - origin.lng) / 2) ** 2
    return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)))
}

export default function NearbyHealthCares() {
    const [location, setLocation] = useState(null)
    const [radius, setRadius] = useState(3000)
    const [category, setCategory] = useState('all')
    const [places, setPlaces] = useState([])
    const [selected, setSelected] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const activeSearch = useRef(null)

    useEffect(() => () => activeSearch.current?.abort(), [])

    async function searchNearby(coords, searchRadius = radius) {
        if (!validCoordinates(coords?.lat, coords?.lng)) {
            setError('Choose a valid location.')
            setLoading(false)
            return
        }

        activeSearch.current?.abort()
        const controller = new AbortController()
        activeSearch.current = controller
        setLoading(true)
        setError('')
        setLocation(coords)
        setSelected(null)
        setPlaces([])

        try {
            const query = `[out:json][timeout:25];nwr["amenity"~"^(${facilityTypes.join('|')})$"](around:${searchRadius},${coords.lat},${coords.lng});out center;`
            const response = await fetch('https://overpass-api.de/api/interpreter', {
                method: 'POST',
                body: new URLSearchParams({ data: query }),
                signal: AbortSignal.any([controller.signal, AbortSignal.timeout(35000)])
            })
            if (!response.ok) throw new Error('Overpass request failed')
            const data = await response.json()
            if (!Array.isArray(data?.elements) || data.remark) throw new Error('Incomplete Overpass response')

            const results = data.elements.flatMap(item => {
                const lat = item?.lat ?? item?.center?.lat
                const lng = item?.lon ?? item?.center?.lon
                const tags = item?.tags
                if (!validCoordinates(lat, lng) || !facilityTypes.includes(tags?.amenity)) return []

                return [{
                    id: `${item.type}-${item.id}`,
                    name: tags.name || tags['name:en'] || 'Unnamed facility',
                    type: tags.amenity,
                    lat,
                    lng,
                    address: [tags['addr:housenumber'], tags['addr:street'], tags['addr:city']].filter(Boolean).join(', '),
                    phone: tags.phone || tags['contact:phone'],
                    distance: distanceBetween(coords, lat, lng)
                }]
            }).sort((a, b) => a.distance - b.distance)

            if (!controller.signal.aborted) setPlaces(results)
        } catch (failure) {
            if (!controller.signal.aborted) {
                setError(failure.name === 'TimeoutError'
                    ? 'The search timed out. Try a smaller radius.'
                    : 'Unable to load nearby facilities. Please try again.')
            }
        } finally {
            if (!controller.signal.aborted) setLoading(false)
        }
    }

    function getLocation() {
        if (!navigator.geolocation) {
            setError('Geolocation is unavailable. Choose a location on the map.')
            return
        }

        activeSearch.current?.abort()
        const controller = new AbortController()
        activeSearch.current = controller
        setLoading(true)
        setError('')
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                if (!controller.signal.aborted) void searchNearby({ lat: coords.latitude, lng: coords.longitude })
            },
            ({ code }) => {
                if (controller.signal.aborted) return
                setError(code === 1
                    ? 'Location access was denied. Choose a location on the map.'
                    : 'Your location could not be found. Try again or choose a location on the map.')
                setLoading(false)
            },
            { timeout: 15000, maximumAge: 60000 }
        )
    }

    function changeRadius(value) {
        setRadius(value)
        if (location) void searchNearby(location, value)
    }

    const filteredPlaces = places.filter(place => category === 'all' || place.type === category)

    return (
        <main className='flex-1 overflow-y-auto px-2'>
            <div className='container mx-auto flex flex-col gap-4 px-2 py-6'>
                <div>
                    <h1 className='text-2xl font-semibold'>Find Nearby Healthcare</h1>
                    <p className='mt-1 text-sm text-subtext'>Explore hospitals, clinics, pharmacies and doctors around a location you choose.</p>
                </div>

                <SearchBar radius={radius} setRadius={changeRadius} loading={loading} getLocation={getLocation}
                    searchNearby={searchNearby} location={location} />
                <Categories category={category} setCategory={value => {
                    setCategory(value)
                    setSelected(null)
                }} />

                <p role='status' className='text-sm text-subtext'>
                    {loading ? 'Searching nearby healthcare facilities…'
                        : error ? 'Search could not be completed.'
                            : location ? `${filteredPlaces.length} matching facilities in the ${radius / 1000} km search area.`
                                : 'Use Search near me or choose a location on the map.'}
                </p>
                {error && <p role='alert' className='rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm'>{error}</p>}

                <div className='grid grid-cols-1 gap-4 lg:grid-cols-5'>
                    <div className='flex min-w-0 flex-col gap-2 lg:col-span-3'>
                        <Map location={location} places={filteredPlaces} radius={radius} selected={selected} setSelected={setSelected} />
                        {location && <MapLegend />}
                    </div>
                    <div className='min-w-0 lg:col-span-2'>
                        <NearbyPlaces places={filteredPlaces} selected={selected} setSelected={setSelected} location={location} loading={loading} />
                    </div>
                </div>

                <p className='text-xs text-subtext'>
                    Searches share the chosen coordinates with Overpass API. Map tiles and directions use OpenStreetMap.
                    Facility information may be incomplete. Distances are straight-line estimates.
                </p>
            </div>
        </main>
    )
}
