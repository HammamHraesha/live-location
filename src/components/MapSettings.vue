<script setup lang="ts">
import { useCampusStore } from '../stores/campus.ts'
import { useSettingsStore } from '../stores/settings.ts'

const settings = useSettingsStore()
const campusStore = useCampusStore()
</script>

<template>
	<section
		class="panel"
		aria-labelledby="settings-heading"
	>
		<h2 id="settings-heading">
			Map layers
		</h2>
		<fieldset class="layers">
			<legend class="visually-hidden">
				Visible map layers
			</legend>
			<label>
				<input
					v-model="settings.showCampusWms"
					type="checkbox"
				>
				Campus map (WMS)
			</label>
			<label>
				<input
					v-model="settings.showBuildingsWfs"
					type="checkbox"
				>
				Building outlines (WFS)
			</label>
		</fieldset>
		<p
			v-if="campusStore.error"
			class="error"
			role="alert"
		>
			{{ campusStore.error }}
		</p>
	</section>
</template>

<style scoped>
	.layers {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin: 0 0 0.75rem;
		padding: 0;
		border: none;
	}

	.layers label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.layers input {
		width: 1.25rem;
		height: 1.25rem;
	}
</style>
