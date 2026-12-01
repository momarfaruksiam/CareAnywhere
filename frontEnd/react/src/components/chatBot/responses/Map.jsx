import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import { divIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { asItems, asText } from './responseData'

const icon = divIcon({ className: '', html: '📍', iconSize: [24, 24], iconAnchor: [12, 24] })
const originIcon = divIcon({ className: '', html: '🔵', iconSize: [24, 24], iconAnchor: [12, 12] })

function FitPoints({ points }) {
    const map = useMap()
    useEffect(() => {
        map.fitBounds(points.map(({ lat, lng }) => [lat, lng]), { padding: [20, 20], maxZoom: 15 })
    }, [map, points])
    return null
}

export default function Map({ data }) {
    const sourcePoints = data?.points
    const points = useMemo(() => asItems(sourcePoints).filter(({ lat, lng }) => (
        Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    )), [sourcePoints])
    if (!points.length) return <p className='text-subtext'>No valid locations</p>

    const isNearbyMap = data.source === 'nearby-healthcare'
    return (
        <MapContainer center={[points[0].lat, points[0].lng]} zoom={isNearbyMap ? 15 : 12} scrollWheelZoom={false} className='z-0 h-72 rounded-lg'>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' url='https://tile.openstreetmap.org/{z}/{x}/{y}.png' />
            {isNearbyMap && points.length > 1 && <FitPoints points={points} />}
            {points.map(({ lat, lng, title, origin }, index) => (
                <Marker key={index} icon={isNearbyMap && origin ? originIcon : icon} position={[lat, lng]}>
                    {asText(title) && <Popup>{asText(title)}</Popup>}
                </Marker>
            ))}
        </MapContainer>
    )
}
