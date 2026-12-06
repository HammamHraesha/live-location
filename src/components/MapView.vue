<script setup lang="ts">
import Feature from 'ol/Feature.js'
import { Circle as CircleGeometry, Point } from 'ol/geom.js'
import { circular } from 'ol/geom/Polygon.js'
import ImageLayer from 'ol/layer/Image.js'
import TileLayer from 'ol/layer/Tile.js'
import VectorLayer from 'ol/layer/Vector.js'
import OlMap from 'ol/Map.js'
import { fromLonLat } from 'ol/proj.js'
import ImageWMS from 'ol/source/ImageWMS.js'
import OSM from 'ol/source/OSM.js'
import VectorSource from 'ol/source/Vector.js'
import { Circle, Fill, Stroke, Style, Text } from 'ol/style.js'
import View from 'ol/View.js'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

import type { Position, UserLocation } from '../../shared/types.ts'

import { CAMPUS_CENTER, colorForId, MAP_PROJECTION } from '../geo.ts'
import { GEOSERVER_URL, useCampusStore } from '../stores/campus.ts'
import { useLocationStore } from '../stores/location.ts'
import { useMapStore } from '../stores/map.ts'
import { useSettingsStore } from '../stores/settings.ts'
import 'ol/ol.css'

const mapElement = useTemplateRef<HTMLDivElement>('mapElement')
const locationStore = useLocationStore()
const campusStore = useCampusStore()
const mapStore = useMapStore()
const settings = useSettingsStore()

// WMS: rendered campus map. GeoServer reprojects it to the map projection for us.
const campusWmsLayer = new ImageLayer({
	source: new ImageWMS({
		url: `${GEOSERVER_URL}/wms`,
		params: {
			LAYERS: 'campus_kiel:outdoor',
			FORMAT: 'image/png',
			TRANSPARENT: true,
			VERSION: '1.3.0',
		},
		projection: MAP_PROJECTION,
		attributions: 'Campus data: HAW Kiel GeoServer',
	}),
	opacity: 0.9,
})

// WFS: building outlines as vector features (also used to say "in C12").
const buildingSource = new VectorSource()
const buildingStyle = new Style({
	stroke: new Stroke({ color: '#0b5cad', width: 2 }),
	fill: new Fill({ color: 'rgba(11, 92, 173, 0.08)' }),
})
const buildingLayer = new VectorLayer({ source: buildingSource, style: buildingStyle })

// Live locations of everyone (including ourselves).
const userSource = new VectorSource()
const userLayer = new VectorLayer({ source: userSource, zIndex: 10 })

function userStyle (location: UserLocation, isSelf: boolean): Style[] {
	const color = colorForId(location.id)
	return [
		new Style({
			image: new Circle({
				radius: isSelf ? 10 : 8,
				fill: new Fill({ color }),
				stroke: new Stroke({ color: '#ffffff', width: 3 }),
			}),
			text: new Text({
				text: isSelf ? `${location.name} (you)` : location.name,
				offsetY: -22,
				font: '600 14px system-ui, sans-serif',
				fill: new Fill({ color: '#111111' }),
				stroke: new Stroke({ color: '#ffffff', width: 4 }),
			}),
			zIndex: isSelf ? 2 : 1,
		}),
	]
}

function accuracyFeature (position: Position): Feature {
	// A geodesic circle in WGS 84, transformed to the map projection.
	const polygon = circular([position.lon, position.lat], position.accuracy, 48).transform('EPSG:4326', MAP_PROJECTION)
	const feature = new Feature(polygon)
	feature.setStyle(new Style({
		fill: new Fill({ color: 'rgba(11, 92, 173, 0.12)' }),
		stroke: new Stroke({ color: 'rgba(11, 92, 173, 0.6)', width: 1 }),
	}))
	return feature
}

function renderUsers (): void {
	userSource.clear()
	const features: Feature[] = []
	for (const location of Object.values(locationStore.locations)) {
		const isSelf = location.id === locationStore.clientId
		if (isSelf && locationStore.ownPosition) {
			// Our own marker uses the freshest local position instead of the last server echo.
			continue
		}
		const feature = new Feature(new Point(fromLonLat([location.lon, location.lat], MAP_PROJECTION)))
		feature.setStyle(userStyle(location, isSelf))
		features.push(feature)
	}
	const own = locationStore.ownPosition
	if (own) {
		features.push(accuracyFeature(own))
		const self: UserLocation = {
			id: locationStore.clientId,
			name: locationStore.name.trim() || 'You',
			...own,
			updatedAt: new Date().toISOString(),
		}
		const feature = new Feature(new Point(fromLonLat([own.lon, own.lat], MAP_PROJECTION)))
		feature.setStyle(userStyle(self, true))
		features.push(feature)
	}
	userSource.addFeatures(features)
}

let map: OlMap | null = null

onMounted(() => {
	if (!mapElement.value) {
		return
	}
	map = new OlMap({
		target: mapElement.value,
		layers: [
			new TileLayer({ source: new OSM() }),
			campusWmsLayer,
			buildingLayer,
			userLayer,
		],
		view: new View({
			projection: MAP_PROJECTION,
			center: fromLonLat(CAMPUS_CENTER, MAP_PROJECTION),
			zoom: 17,
			maxZoom: 21,
		}),
	})
	renderUsers()
})

onBeforeUnmount(() => {
	map?.setTarget(undefined)
	map = null
})

watch(() => campusStore.buildings, (buildings) => {
	buildingSource.clear()
	buildingSource.addFeatures(buildings)
}, { immediate: true })

watch(() => [locationStore.locations, locationStore.ownPosition, locationStore.name], renderUsers, { deep: true })

watch(() => settings.showCampusWms, (visible) => {
	campusWmsLayer.setVisible(visible)
}, { immediate: true })

watch(() => settings.showBuildingsWfs, (visible) => {
	buildingLayer.setVisible(visible)
}, { immediate: true })

watch(() => mapStore.focusTarget, (target) => {
	if (target && map) {
		map.getView().animate({ center: fromLonLat([target.lon, target.lat], MAP_PROJECTION), zoom: 18, duration: 600 })
	}
})

// Center on our own position the first time we get one.
let hasCenteredOnSelf = false
watch(() => locationStore.ownPosition, (position) => {
	if (position && !hasCenteredOnSelf && map) {
		hasCenteredOnSelf = true
		const view = map.getView()
		view.fit(new CircleGeometry(fromLonLat([position.lon, position.lat], MAP_PROJECTION), Math.max(position.accuracy * 3, 100)), {
			duration: 600,
			maxZoom: 18,
		})
	}
})
</script>

<template>
	<div
		ref="mapElement"
		class="map"
		role="region"
		aria-label="Map of the HAW Kiel campus with live locations. Use the arrow keys to pan and plus or minus to zoom. The list of people next to the map contains the same information as text."
		tabindex="0"
	/>
</template>

<style scoped>
	.map {
		width: 100%;
		height: 100%;
		min-height: 320px;
		background: var(--surface-muted);
	}

	/*
	 * OpenLayers sets "touch-action: pan-x pan-y" on its viewport, so on phones a one-finger
	 * swipe scrolls the page (and cancels the map drag) whenever the page is scrollable.
	 * The map should keep all touch gestures; the page scrolls from outside the map.
	 */
	.map,
	.map :deep(.ol-viewport) {
		touch-action: none;
	}

	.map:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: -3px;
	}
</style>
