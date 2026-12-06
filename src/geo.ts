import { register } from 'ol/proj/proj4.js'
import proj4 from 'proj4'

import type { Position } from '../shared/types.ts'

export const MAP_PROJECTION = 'EPSG:3857'

export const UTM_32N = 'EPSG:25832'

proj4.defs(UTM_32N, '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs')
register(proj4)

export const CAMPUS_CENTER: [number, number] = [10.1794997, 54.3302375]

const EARTH_RADIUS_M = 6_371_008.8

function toRadians (degrees: number): number {
	return degrees * Math.PI / 180
}

export function distanceInMetres (a: Pick<Position, 'lat' | 'lon'>, b: Pick<Position, 'lat' | 'lon'>): number {
	const dLat = toRadians(b.lat - a.lat)
	const dLon = toRadians(b.lon - a.lon)
	const h = Math.sin(dLat / 2) ** 2 +
		Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2
	return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h))
}

export function formatDistance (metres: number): string {
	if (metres < 1000) {
		return `${String(Math.round(metres))} m`
	}
	return `${(metres / 1000).toFixed(1)} km`
}

export function toUtm32 (position: Pick<Position, 'lat' | 'lon'>): [number, number] {
	const [easting = 0, northing = 0] = proj4('EPSG:4326', UTM_32N, [position.lon, position.lat])
	return [easting, northing]
}

export function colorForId (id: string): string {
	let hash = 0
	for (const char of id) {
		hash = (hash * 31 + char.charCodeAt(0)) >>> 0
	}
	return `hsl(${String(hash % 360)} 75% 38%)`
}
