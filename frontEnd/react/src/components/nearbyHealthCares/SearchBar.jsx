import { useState } from 'react'
import { CiLocationOn, CiMap } from 'react-icons/ci'

import LocationPicker from './LocationPicker'

export default function SearchBar({
    radius,
    setRadius,
    loading,
    getLocation,
    searchNearby,
    location
}) {

    const [openMap, setOpenMap] = useState(false)


    const handleConfirm = coords => {

        setOpenMap(false)

        searchNearby(coords)

    }


    return (
        <div className='flex flex-wrap items-center gap-3 text-sm'>

            {/* Current location */}
            <button
                onClick={getLocation}
                disabled={loading}
                className='flex items-center gap-2 bg-main text-white px-4 py-3 rounded-lg font-semibold cursor-pointer disabled:opacity-50'
            >
                <CiLocationOn className='text-xl' />

                {loading ? 'Searching...' : 'Search near me'}

            </button>


            {/* Radius */}
            <span className='text-subtext'>
                Radius
            </span>

            <select
                value={radius}
                aria-label='Search radius'
                onChange={e => setRadius(Number(e.target.value))}
                disabled={loading}
                className='bg-card border border-border rounded-lg p-2 outline-0'
            >
                <option value={1000}>1 km</option>
                <option value={3000}>3 km</option>
                <option value={5000}>5 km</option>
                <option value={10000}>10 km</option>
            </select>


            {/* Choose location */}
            <button
                onClick={() => setOpenMap(true)}
                disabled={loading}
                className='flex items-center gap-2 border border-border bg-card px-3 py-2 rounded-lg text-subtext hover:text-main cursor-pointer disabled:opacity-50'
            >
                <CiMap className='text-xl' />

                Choose location on map

            </button>


            {/* Location picker modal */}
            {openMap && (

                <LocationPicker
                    currentLocation={location}
                    onClose={() => setOpenMap(false)}
                    onConfirm={handleConfirm}
                />

            )}

        </div>
    )
}