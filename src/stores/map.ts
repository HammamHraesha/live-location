import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface FocusTarget {
	lon: number
	lat: number
	requestedAt: number
}

export const useMapStore = defineStore('map', () => {
	const focusTarget = ref<FocusTarget | null>(null)

	function focus (lon: number, lat: number): void {
		focusTarget.value = { lon, lat, requestedAt: Date.now() }
	}

	return { focusTarget, focus }
})
