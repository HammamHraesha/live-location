import type Feature from 'ol/Feature.js'

import { getCenter } from 'ol/extent.js'
import GeoJSON from 'ol/format/GeoJSON.js'
import { fromLonLat } from 'ol/proj.js'
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'

import { MAP_PROJECTION } from '../geo.ts'

const MAX_ROOM_DISTANCE_M = 40

export const GEOSERVER_URL = 'https://geoserver.haw-kiel.campusfinder.de/geoserver'

export function wfsGetFeatureUrl (typeName: string): string {
	const params = new URLSearchParams({
		SERVICE: 'WFS',
		VERSION: '2.0.0',
		REQUEST: 'GetFeature',
		typeNames: typeName,
		outputFormat: 'application/json',
		srsName: MAP_PROJECTION,
	})
	return `${GEOSERVER_URL}/wfs?${params.toString()}`
}

async function fetchFeatures (typeName: string): Promise<Feature[]> {
	const response = await fetch(wfsGetFeatureUrl(typeName))
	if (!response.ok) {
		throw new Error(`WFS request for ${typeName} failed with status ${String(response.status)}`)
	}
	const json: unknown = await response.json()
	return new GeoJSON().readFeatures(json)
}


export const useCampusStore = defineStore('campus', () => {
	const buildings = shallowRef<Feature[]>([])
	const outline = shallowRef<Feature[]>([])
	const rooms = shallowRef<Feature[]>([])
	const error = shallowRef<string | null>(null)

	async function load (): Promise<void> {
		try {
			const [areas, outlineFeatures, indoorAreas] = await Promise.all([
				fetchFeatures('campus_kiel:outdoor_areas'),
				fetchFeatures('campus_kiel:outline'),
				fetchFeatures('campus_kiel:indoor_areas'),
			])
			buildings.value = areas.filter((feature) => feature.get('type') === 'building')
			outline.value = outlineFeatures
			rooms.value = indoorAreas.filter((feature) => typeof feature.get('ref') === 'string')
			error.value = null
		} catch (cause) {
			console.error(cause)
			error.value = 'Campus buildings could not be loaded.'
		}
	}


	function buildingRefAt (coordinate: number[], building: Feature): string | null {
		const ref: unknown = building.get('ref')
		if (typeof ref === 'string') {
			return ref
		}
		let nearestRef: string | null = null
		let nearestDistance = MAX_ROOM_DISTANCE_M
		for (const room of rooms.value) {
			const extent = room.getGeometry()?.getExtent()
			const roomRef: unknown = room.get('ref')
			if (extent === undefined || typeof roomRef !== 'string') {
				continue
			}
			const [x = 0, y = 0] = getCenter(extent)
			const distance = Math.hypot(x - (coordinate[0] ?? 0), y - (coordinate[1] ?? 0))
			if (distance < nearestDistance) {
				nearestDistance = distance
				nearestRef = roomRef
			}
		}
		return nearestRef ? (/^[A-Z]\d+/.exec(nearestRef)?.[0] ?? null) : null
	}

	function describePlace (lon: number, lat: number): string | null {
		const coordinate = fromLonLat([lon, lat], MAP_PROJECTION)
		const building = buildings.value.find((feature) => feature.getGeometry()?.intersectsCoordinate(coordinate))
		if (building) {
			const ref = buildingRefAt(coordinate, building)
			return ref ? `in ${ref}` : 'in a campus building'
		}
		if (outline.value.some((feature) => feature.getGeometry()?.intersectsCoordinate(coordinate))) {
			return 'on campus'
		}
		return null
	}

	return { buildings, outline, rooms, error, load, describePlace }
})
