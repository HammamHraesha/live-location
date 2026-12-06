/**
 * Simulates a few people walking around the campus, so the live map can be demonstrated
 * without having several phones at hand.
 *
 * Usage: `npm run simulate` (server must be running). Set SERVER_URL to use another server.
 */
import type { LocationUpload } from '../shared/types.ts'

const SERVER_URL = process.env.SERVER_URL ?? 'http://localhost:3000'
const INTERVAL_MS = 2000

interface Walker {
	id: string
	name: string
	route: [number, number][]
	progress: number
	speed: number
}

const walkers: Walker[] = [
	{
		id: 'sim-anna-0001',
		name: 'Anna',
		route: [[10.17950, 54.33024], [10.18015, 54.33055], [10.18080, 54.33010], [10.18010, 54.32975]],
		progress: 0,
		speed: 0.08,
	},
	{
		id: 'sim-ben-0002',
		name: 'Ben',
		route: [[10.17870, 54.33110], [10.17990, 54.33150], [10.18060, 54.33095], [10.17930, 54.33060]],
		progress: 1.5,
		speed: 0.06,
	},
	{
		id: 'sim-cem-0003',
		name: 'Cem',
		route: [[10.18120, 54.32940], [10.18200, 54.32990], [10.18150, 54.33040]],
		progress: 0.5,
		speed: 0.05,
	},
]

function positionOf (walker: Walker): [number, number] {
	const count = walker.route.length
	const index = Math.floor(walker.progress) % count
	const fraction = walker.progress - Math.floor(walker.progress)
	const [lonA, latA] = walker.route[index] ?? [0, 0]
	const [lonB, latB] = walker.route[(index + 1) % count] ?? [0, 0]
	return [lonA + (lonB - lonA) * fraction, latA + (latB - latA) * fraction]
}

async function tick (): Promise<void> {
	await Promise.all(walkers.map(async (walker) => {
		walker.progress += walker.speed
		const [lon, lat] = positionOf(walker)
		const body: LocationUpload = { id: walker.id, name: walker.name, lat, lon, accuracy: 8 }
		const response = await fetch(`${SERVER_URL}/api/locations`, {
			method: 'POST',
			headers: [['Content-Type', 'application/json']],
			body: JSON.stringify(body),
		})
		if (!response.ok) {
			console.error(`Upload for ${walker.name} failed: ${String(response.status)}`)
		}
	}))
}

console.info(`Simulating ${String(walkers.length)} people at ${SERVER_URL}. Press Ctrl+C to stop.`)
setInterval(() => {
	tick().catch((error: unknown) => {
		console.error('Server not reachable:', error)
	})
}, INTERVAL_MS)
