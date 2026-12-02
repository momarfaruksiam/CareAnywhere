const nearbyCategories = ['location', 'all', 'hospital', 'clinic', 'pharmacy', 'doctors']
const nearbyTool = {
    type: 'function',
    name: 'show_nearby_healthcare',
    description: 'Offer to show the user’s location or search for nearby healthcare after they share their location.',
    strict: true,
    parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['category', 'radiusKm'],
        properties: {
            category: {
                type: 'string',
                enum: nearbyCategories,
                description: 'Use location to show only the user’s position, or all for any healthcare facility.'
            },
            radiusKm: {
                type: 'integer',
                description: 'A search radius of 1 to 10 km. Use 3 km by default.'
            }
        }
    }
}

function nearbyButton(args) {
    try {
        const { category, radiusKm } = JSON.parse(args)
        if (!nearbyCategories.includes(category) || !Number.isInteger(radiusKm) || radiusKm < 1 || radiusKm > 10) return null

        return {
            action: 'nearby_healthcares',
            label: category === 'location' ? 'Share location to show my map' : 'Share location to find nearby care',
            category,
            radiusKm
        }
    } catch {
        return null
    }
}

module.exports = { nearbyTool, nearbyButton }
