import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
	plugins: [vue()],
	build: {
		chunkSizeWarningLimit: 1500,
		sourcemap: true,
	},
	server: {
		host: true,
		proxy: Object.fromEntries([
			['/api', { target: 'http://localhost:3000', ws: true }],
		]),
	},
})
