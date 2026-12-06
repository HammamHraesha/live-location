import type { LocationUpload, UserLocation } from '../shared/types.ts'

import { MAX_NAME_LENGTH, STALE_AFTER_MS } from '../shared/types.ts'

export class LocationStore {
	private readonly locations = new Map<string, UserLocation>()

	list (): UserLocation[] {
		return [...this.locations.values()]
	}

	upsert (upload: LocationUpload): UserLocation {
		const location: UserLocation = { ...upload, updatedAt: new Date().toISOString() }
		this.locations.set(location.id, location)
		return location
	}

	remove (id: string): boolean {
		return this.locations.delete(id)
	}

	removeStale (now = Date.now()): string[] {
		const removed: string[] = []
		for (const [id, location] of this.locations) {
			if (now - Date.parse(location.updatedAt) > STALE_AFTER_MS) {
				this.locations.delete(id)
				removed.push(id)
			}
		}
		return removed
	}
}

function isFiniteNumber (value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value)
}

export function parseUpload (body: unknown): LocationUpload | string {
	if (typeof body !== 'object' || body === null) {
		return 'Body must be a JSON object.'
	}
	const { id, name, lat, lon, accuracy } = body as Record<string, unknown>
	if (typeof id !== 'string' || !/^[\w-]{8,64}$/.test(id)) {
		return 'Field "id" must be a string of 8 to 64 letters, digits, "_" or "-".'
	}
	if (typeof name !== 'string' || name.trim() === '' || name.trim().length > MAX_NAME_LENGTH) {
		return `Field "name" must be a non-empty string of at most ${String(MAX_NAME_LENGTH)} characters.`
	}
	if (!isFiniteNumber(lat) || lat < -90 || lat > 90) {
		return 'Field "lat" must be a number between -90 and 90.'
	}
	if (!isFiniteNumber(lon) || lon < -180 || lon > 180) {
		return 'Field "lon" must be a number between -180 and 180.'
	}
	if (!isFiniteNumber(accuracy) || accuracy < 0) {
		return 'Field "accuracy" must be a non-negative number.'
	}
	return { id, name: name.trim(), lat, lon, accuracy }
}
