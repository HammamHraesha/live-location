import mainConfig from '@dataport/eslint-config-geodev'
import browserConfig from '@dataport/eslint-config-geodev/browser'
import nodeConfig from '@dataport/eslint-config-geodev/node'
import tsConfig from '@dataport/eslint-config-geodev/typescript'
import tsVueConfig from '@dataport/eslint-config-geodev/typescript-vue'
import vueConfig from '@dataport/eslint-config-geodev/vue'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
	globalIgnores(['dist/**', 'node_modules/**']),
	{
		files: ['**/*.js', '**/*.ts', '**/*.vue'],
		extends: [mainConfig],
	},
	{
		files: ['src/**/*.ts', 'src/**/*.vue'],
		extends: [browserConfig],
	},
	{
		files: ['server/**/*.ts', 'scripts/**/*.ts', '*.config.ts', '*.config.js'],
		extends: [nodeConfig],
	},
	{
		files: ['**/*.ts'],
		extends: [tsConfig],
	},
	{
		files: ['**/*.vue'],
		extends: [tsConfig, tsVueConfig, vueConfig],
		rules: {
			'vue/html-indent': ['warn', 'tab'],
		},
	},
])
