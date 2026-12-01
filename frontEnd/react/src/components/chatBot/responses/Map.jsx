import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { divIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { asItems, asText } from './responseData'

const icon = divIcon({ className: '', html: '📍', iconSize: [24, 24], iconAnchor: [12, 24] })

export default function Map({ data }) {
    const points = asItems(data?.points).filter(({ lat, lng }) => (
        Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ))
    if (!points.length) return <p className='text-subtext'>No valid locations</p>

    return (
        <MapContainer center={[points[0].lat, points[0].lng]} zoom={12} scrollWheelZoom={false} className='z-0 h-72 rounded-lg'>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' url='https://tile.openstreetmap.org/{z}/{x}/{y}.png' />
            {points.map(({ lat, lng, title }, index) => (
                <Marker key={index} icon={icon} position={[lat, lng]}>
                    {asText(title) && <Popup>{asText(title)}</Popup>}
                </Marker>
            ))}
        </MapContainer>
    )
}
