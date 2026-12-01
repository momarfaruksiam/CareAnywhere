import { useEffect } from 'react'
import { latLng } from 'leaflet'
import { Circle, CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const colors = { hospital: '#ef4444', clinic: '#22c55e', doctors: '#22c55e', pharmacy: '#9333ea' }

function MapView({ location, radius, selected }) {
    const map = useMap()

    useEffect(() => {
        if (location) {
            map.fitBounds(latLng(location.lat, location.lng).toBounds(radius * 2), { padding: [16, 16], maxZoom: 15 })
        }
    }, [map, location, radius])

    useEffect(() => {
        if (selected) map.panTo([selected.lat, selected.lng])
    }, [map, selected])

    return null
}

export default function Map({ location, places, radius, selected, setSelected }) {
    if (!location) return <p className='rounded-lg border border-border p-4 text-sm text-subtext'>Choose a location to display the search area.</p>

    const center = [location.lat, location.lng]
    return (
        <MapContainer center={center} zoom={12} scrollWheelZoom={false} className='z-0 h-80 rounded-lg'>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' url='https://tile.openstreetmap.org/{z}/{x}/{y}.png' />
            <MapView location={location} radius={radius} selected={selected} />
            <Circle center={center} radius={radius} pathOptions={{ color: '#3b82f6', fillOpacity: 0.08 }} interactive={false} />
            <CircleMarker center={center} radius={7} pathOptions={{ color: '#3b82f6', fillOpacity: 1 }}>
                <Popup>Search location</Popup>
            </CircleMarker>
            {places.map(place => (
                <CircleMarker key={place.id} center={[place.lat, place.lng]} radius={selected?.id === place.id ? 10 : 7}
                    pathOptions={{ color: colors[place.type], fillOpacity: 0.85 }}
                    eventHandlers={{ click: () => setSelected(place) }}>
                    <Popup>{place.name}</Popup>
                </CircleMarker>
            ))}
        </MapContainer>
    )
}
