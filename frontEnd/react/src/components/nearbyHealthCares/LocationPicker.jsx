import { useState } from 'react'
import { IoClose } from 'react-icons/io5'

import {
    MapContainer,
    TileLayer,
    CircleMarker,
    useMapEvents
} from 'react-leaflet'

import 'leaflet/dist/leaflet.css'


function LocationMarker({ location, setLocation }) {

    useMapEvents({

        click(e) {

            setLocation({
                lat: e.latlng.lat,
                lng: e.latlng.lng
            })

        }

    })

    return location && (
        <CircleMarker
            center={[location.lat, location.lng]}
            radius={9}
            pathOptions={{
                color: '#ffffff',
                fillColor: '#3b82f6',
                fillOpacity: 1,
                weight: 3
            }}
        />
    )
}


export default function LocationPicker({
    onClose,
    onConfirm,
    currentLocation
}) {

    const [location, setLocation] = useState(
        currentLocation || null
    )

    const defaultCenter = [23.8103, 90.4125]

    return (
        <div className='fixed inset-0 z-1000 bg-black/50 flex items-center justify-center p-4'>

            <div className='bg-card text-text border border-border rounded-xl w-full max-w-3xl max-h-[95dvh] overflow-y-auto p-4 flex flex-col gap-4'>

                {/* Header */}
                <div className='flex justify-between items-center'>

                    <h2 className='text-xl font-semibold'>
                        Choose location on map
                    </h2>

                    <button
                        onClick={onClose}
                        aria-label='Close location picker'
                        className='text-2xl cursor-pointer text-subtext'
                    >
                        <IoClose />
                    </button>

                </div>


                <p className='text-sm text-subtext'>
                    Click anywhere on the map to select a location.
                </p>


                {/* Map */}
                <div className='h-80 md:h-100 rounded-lg overflow-hidden border border-border relative z-0'>

                    <MapContainer
                        center={
                            currentLocation
                                ? [currentLocation.lat, currentLocation.lng]
                                : defaultCenter
                        }
                        zoom={13}
                        className='w-full h-full'
                    >

                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url='https://tile.openstreetmap.org/{z}/{x}/{y}.png'
                        />

                        <LocationMarker
                            location={location}
                            setLocation={setLocation}
                        />

                    </MapContainer>

                </div>


                {/* Selected coordinates */}
                {location && (

                    <div className='grid grid-cols-2 gap-3'>

                        <div className='border border-border rounded-lg p-3'>

                            <p className='text-xs text-subtext'>
                                Latitude
                            </p>

                            <p className='font-semibold'>
                                {location.lat.toFixed(6)}
                            </p>

                        </div>

                        <div className='border border-border rounded-lg p-3'>

                            <p className='text-xs text-subtext'>
                                Longitude
                            </p>

                            <p className='font-semibold'>
                                {location.lng.toFixed(6)}
                            </p>

                        </div>

                    </div>

                )}


                {/* Actions */}
                <div className='flex justify-end gap-2'>

                    <button
                        onClick={onClose}
                        className='border border-border rounded-lg px-4 py-2 cursor-pointer'
                    >
                        Cancel
                    </button>

                    <button
                        disabled={!location}
                        onClick={() => onConfirm(location)}
                        className='bg-main text-white rounded-lg px-4 py-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                    >
                        Confirm location
                    </button>

                </div>

            </div>

        </div>
    )
}