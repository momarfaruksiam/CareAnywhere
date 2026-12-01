import { useEffect, useRef, useState } from 'react'
import SearchBar from '../components/nearbyHealthCares/SearchBar'
import Categories from '../components/nearbyHealthCares/Categories'
import Map from '../components/nearbyHealthCares/Map'
import NearbyPlaces from '../components/nearbyHealthCares/NearbyPlaces'
import MapLegend from '../components/nearbyHealthCares/MapLegend'

import { findNearbyHealthcare, validCoordinates } from '../components/nearbyHealthCares/findNearbyHealthcare'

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
            const results = await findNearbyHealthcare(coords, searchRadius, controller.signal)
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
    let searchStatus = 'Use Search near me or choose a location on the map.'
    if (loading) {
        searchStatus = 'Searching nearby healthcare facilities…'
    } else if (error) {
        searchStatus = 'Search could not be completed.'
    } else if (location) {
        searchStatus = `${filteredPlaces.length} matching facilities in the ${radius / 1000} km search area.`
    }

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
                    {searchStatus}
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
