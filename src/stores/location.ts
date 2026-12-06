import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { LiveMessage, LocationUpload, Position, UserLocation } from '../../shared/types.ts'

import { MAX_NAME_LENGTH } from '../../shared/types.ts'

export type ConnectionState = 'connecting' | 'open' | 'closed'

const ID_KEY = 'live-location:id'
const NAME_KEY = 'live-location:name'
const MIN_UPLOAD_INTERVAL_MS = 3000
const HEARTBEAT_INTERVAL_MS = 30_000
const RECONNECT_DELAY_MS = 3000

function getClientId (): string {
	let id = localStorage.getItem(ID_KEY)
	if (!id) {
		id = crypto.randomUUID()
		localStorage.setItem(ID_KEY, id)
	}
	return id
}

function describeGeolocationError (error: GeolocationPositionError): string {
	switch (error.code) {
		case error.PERMISSION_DENIED: {
			return 'Location access was denied. Allow location access for this site in your browser settings.'
		}
		case error.POSITION_UNAVAILABLE: {
			return 'Your position is currently unavailable.'
		}
		case error.TIMEOUT: {
			return 'Determining your position took too long. Still trying…'
		}
		default: {
			return error.message
		}
	}
}

function liveUrl (): string {
	const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
	return `${protocol}//${window.location.host}/api/live`
}


export const useLocationStore = defineStore('location', () => {
	const clientId = getClientId()
	const name = ref(localStorage.getItem(NAME_KEY) ?? '')
	const isSharing = ref(false)
	const ownPosition = ref<Position | null>(null)
	const error = ref<string | null>(null)
	const connection = ref<ConnectionState>('connecting')
	const locations = ref<Record<string, UserLocation>>({})

	/** Everyone else, sorted by name. */
	const others = computed(() => Object.values(locations.value)
		.filter((location) => location.id !== clientId)
		.sort((a, b) => a.name.localeCompare(b.name)))

	const isNameValid = computed(() => {
		const trimmed = name.value.trim()
		return trimmed.length > 0 && trimmed.length <= MAX_NAME_LENGTH
	})

	let watchId: number | null = null
	let heartbeatId: number | null = null
	let lastUploadAt = 0
	let socket: WebSocket | null = null

	function handleMessage (message: LiveMessage): void {
		switch (message.type) {
			case 'snapshot': {
				locations.value = Object.fromEntries(message.locations.map((location) => [location.id, location]))
				break
			}
			case 'update': {
				locations.value = { ...locations.value, [message.location.id]: message.location }
				break
			}
			case 'remove': {
				locations.value = Object.fromEntries(Object.entries(locations.value)
					.filter(([id]) => id !== message.id))
				break
			}
		}
	}

	function connect (): void {
		connection.value = 'connecting'
		socket = new WebSocket(liveUrl())
		socket.addEventListener('open', () => {
			connection.value = 'open'
		})
		socket.addEventListener('message', (event: MessageEvent<unknown>) => {
			if (typeof event.data === 'string') {
				handleMessage(JSON.parse(event.data) as LiveMessage)
			}
		})
		socket.addEventListener('close', () => {
			connection.value = 'closed'
			socket = null
			window.setTimeout(connect, RECONNECT_DELAY_MS)
		})
	}

	async function upload (): Promise<void> {
		if (!ownPosition.value || !isSharing.value) {
			return
		}
		lastUploadAt = Date.now()
		const body: LocationUpload = { id: clientId, name: name.value.trim(), ...ownPosition.value }
		try {
			const response = await fetch('/api/locations', {
				method: 'POST',
				headers: [['Content-Type', 'application/json']],
				body: JSON.stringify(body),
			})
			if (!response.ok) {
				const { error: message } = await response.json() as { error?: string }
				error.value = message ?? `Upload failed with status ${String(response.status)}.`
			} else if (error.value?.startsWith('Upload')) {
				error.value = null
			}
		} catch {
			error.value = 'Upload failed: the server is not reachable.'
		}
	}

	function onPosition (position: GeolocationPosition): void {
		const { latitude, longitude, accuracy } = position.coords
		ownPosition.value = { lat: latitude, lon: longitude, accuracy }
		error.value = null
		if (Date.now() - lastUploadAt >= MIN_UPLOAD_INTERVAL_MS) {
			void upload()
		}
	}

	function startSharing (): void {
		if (!isNameValid.value) {
			error.value = `Please enter a name with 1 to ${String(MAX_NAME_LENGTH)} characters.`
			return
		}
		if (!('geolocation' in navigator)) {
			error.value = 'Your browser does not support the Geolocation API.'
			return
		}
		localStorage.setItem(NAME_KEY, name.value.trim())
		isSharing.value = true
		error.value = null
		watchId = navigator.geolocation.watchPosition(onPosition, (geoError) => {
			error.value = describeGeolocationError(geoError)
			if (geoError.code === geoError.PERMISSION_DENIED) {
				stopSharing()
			}
		}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20_000 })
		heartbeatId = window.setInterval(() => {
			void upload()
		}, HEARTBEAT_INTERVAL_MS)
		void upload()
	}

	function stopSharing (): void {
		if (watchId !== null) {
			navigator.geolocation.clearWatch(watchId)
			watchId = null
		}
		if (heartbeatId !== null) {
			window.clearInterval(heartbeatId)
			heartbeatId = null
		}
		isSharing.value = false
		void fetch(`/api/locations/${encodeURIComponent(clientId)}`, { method: 'DELETE' }).catch(() => undefined)
	}

	return {
		clientId,
		name,
		isNameValid,
		isSharing,
		ownPosition,
		error,
		connection,
		locations,
		others,
		connect,
		startSharing,
		stopSharing,
	}
})
