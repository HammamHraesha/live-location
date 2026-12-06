import express from 'express'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket, WebSocketServer } from 'ws'

import type { LiveMessage } from '../shared/types.ts'

import { LocationStore, parseUpload } from './store.ts'

const PORT = Number(process.env.PORT ?? 3000)
const distDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')

const store = new LocationStore()
const app = express()
const server = createServer(app)
const wss = new WebSocketServer({ server, path: '/api/live' })

function broadcast (message: LiveMessage): void {
	const data = JSON.stringify(message)
	for (const client of wss.clients) {
		if (client.readyState === WebSocket.OPEN) {
			client.send(data)
		}
	}
}

app.use(express.json({ limit: '2kb' }))

app.get('/api/locations', (_req, res) => {
	res.json(store.list())
})

app.post('/api/locations', (req, res) => {
	const upload = parseUpload(req.body)
	if (typeof upload === 'string') {
		res.status(400).json({ error: upload })
		return
	}
	const location = store.upsert(upload)
	broadcast({ type: 'update', location })
	res.status(200).json(location)
})

app.delete('/api/locations/:id', (req, res) => {
	const { id } = req.params
	if (store.remove(id)) {
		broadcast({ type: 'remove', id })
	}
	res.status(204).end()
})

wss.on('connection', (socket) => {
	const snapshot: LiveMessage = { type: 'snapshot', locations: store.list() }
	socket.send(JSON.stringify(snapshot))
})

setInterval(() => {
	for (const id of store.removeStale()) {
		broadcast({ type: 'remove', id })
	}
}, 15_000)

if (existsSync(distDir)) {
	app.use(express.static(distDir))
}

server.listen(PORT, () => {
	console.info(`Live location server running on http://localhost:${String(PORT)}`)
})
