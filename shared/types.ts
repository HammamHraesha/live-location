// Types shared between the client (Vue app) and the server (Express + WebSocket).

export interface Position {
	lat: number
	lon: number
	accuracy: number
}

export interface LocationUpload extends Position {
	id: string
	name: string
}

export interface UserLocation extends LocationUpload {
	updatedAt: string
}

export type LiveMessage =
	| { type: 'snapshot', locations: UserLocation[] }
	| { type: 'update', location: UserLocation }
	| { type: 'remove', id: string }

export const STALE_AFTER_MS = 2 * 60 * 1000

export const MAX_NAME_LENGTH = 30
