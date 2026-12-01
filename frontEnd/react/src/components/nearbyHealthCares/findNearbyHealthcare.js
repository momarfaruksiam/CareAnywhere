export const facilityTypes = ['hospital', 'clinic', 'pharmacy', 'doctors']
const recentSearches = new Map()
const cacheLifetime = 60 * 1000
const maxCachedSearches = 20

export function validCoordinates(lat, lng) {
    return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
}

function distanceBetween(origin, lat, lng) {
    const radians = degrees => degrees * Math.PI / 180
    const latitudeDistance = Math.sin(radians(lat - origin.lat) / 2) ** 2
    const longitudeDistance = Math.cos(radians(origin.lat)) * Math.cos(radians(lat))
        * Math.sin(radians(lng - origin.lng) / 2) ** 2
    const haversine = latitudeDistance + longitudeDistance
    return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, haversine)))
}

export async function findNearbyHealthcare(coords, searchRadius, signal, category = 'all') {
    signal.throwIfAborted()
    const facilityType = facilityTypes.includes(category) ? category : null
    const key = JSON.stringify([coords.lat, coords.lng, searchRadius, facilityType])
    const cached = recentSearches.get(key)
    if (cached && cached.expiresAt > Date.now()) return cached.places
    recentSearches.delete(key)

    const filter = facilityType
        ? `["amenity"="${facilityType}"]`
        : `["amenity"~"^(${facilityTypes.join('|')})$"]`
    const area = `(around:${searchRadius},${coords.lat},${coords.lng})`
    const includeClinicTag = !facilityType || facilityType === 'clinic'
    const query = `[out:json][timeout:15];(nwr${filter}${area};${includeClinicTag ? `nwr["healthcare"="clinic"]${area};` : ''});out center;`
    const params = new URLSearchParams({ data: query })
    const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(22000)])
    // The regional provider covers Bangladesh and the nearby border areas.
    const useAsiaEndpoint = coords.lat >= 20 && coords.lat <= 27 && coords.lng >= 87 && coords.lng <= 93
    const response = useAsiaEndpoint
        ? await fetch(`https://ovp.dresel.systems/api-as/interpreter?${params}`, {
            signal: requestSignal,
            referrerPolicy: 'strict-origin'
        })
        : await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: params,
            signal: requestSignal
        })
    if (!response.ok) throw new Error(`Facility lookup returned HTTP ${response.status}`)
    const data = await response.json()
    if (!Array.isArray(data?.elements) || data.remark) throw new Error('Incomplete Overpass response')

    const places = data.elements.flatMap(item => {
        const lat = item?.lat ?? item?.center?.lat
        const lng = item?.lon ?? item?.center?.lon
        const tags = item?.tags
        const type = includeClinicTag && tags?.healthcare === 'clinic' &&
            (facilityType === 'clinic' || !facilityTypes.includes(tags.amenity)) ? 'clinic' : tags?.amenity
        if (!validCoordinates(lat, lng) || !facilityTypes.includes(type) || (facilityType && type !== facilityType)) return []

        return [{
            id: `${item.type}-${item.id}`,
            name: tags.name || tags['name:en'] || 'Unnamed facility',
            type,
            lat,
            lng,
            address: [tags['addr:housenumber'], tags['addr:street'], tags['addr:city']].filter(Boolean).join(', '),
            phone: tags.phone || tags['contact:phone'],
            distance: distanceBetween(coords, lat, lng)
        }]
    }).sort((a, b) => a.distance - b.distance)

    signal.throwIfAborted()
    if (recentSearches.size >= maxCachedSearches) {
        recentSearches.delete(recentSearches.keys().next().value)
    }
    recentSearches.set(key, { places, expiresAt: Date.now() + cacheLifetime })
    return places
}
