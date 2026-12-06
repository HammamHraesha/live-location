import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSettingsStore = defineStore('settings', () => {
	const showCampusWms = ref(true)
	const showBuildingsWfs = ref(true)

	return { showCampusWms, showBuildingsWfs }
})
