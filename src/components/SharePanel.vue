<script setup lang="ts">
import { computed } from 'vue'

import { MAX_NAME_LENGTH } from '../../shared/types.ts'
import { toUtm32 } from '../geo.ts'
import { useCampusStore } from '../stores/campus.ts'
import { useLocationStore } from '../stores/location.ts'
import { useMapStore } from '../stores/map.ts'

const locationStore = useLocationStore()
const campusStore = useCampusStore()
const mapStore = useMapStore()

const ownPlace = computed(() => {
	const position = locationStore.ownPosition
	return position ? campusStore.describePlace(position.lon, position.lat) : null
})

const utm = computed(() => {
	const position = locationStore.ownPosition
	if (!position) {
		return null
	}
	const [easting, northing] = toUtm32(position)
	return { easting: easting.toFixed(1), northing: northing.toFixed(1) }
})

function toggleSharing (): void {
	if (locationStore.isSharing) {
		locationStore.stopSharing()
	} else {
		locationStore.startSharing()
	}
}

function focusSelf (): void {
	const position = locationStore.ownPosition
	if (position) {
		mapStore.focus(position.lon, position.lat)
	}
}
</script>

<template>
	<section
		class="panel"
		aria-labelledby="share-heading"
	>
		<h2 id="share-heading">
			Share your location
		</h2>
		<form
			class="share-form"
			@submit.prevent="toggleSharing"
		>
			<label for="name-input">Your name</label>
			<input
				id="name-input"
				v-model="locationStore.name"
				type="text"
				autocomplete="nickname"
				:maxlength="MAX_NAME_LENGTH"
				:disabled="locationStore.isSharing"
				:aria-invalid="locationStore.error !== null && !locationStore.isNameValid"
				aria-describedby="share-hint"
				required
			>
			<button
				type="submit"
				class="button"
				:class="{ 'button--danger': locationStore.isSharing }"
				:aria-pressed="locationStore.isSharing"
			>
				{{ locationStore.isSharing ? 'Stop sharing' : 'Start sharing' }}
			</button>
		</form>
		<p
			id="share-hint"
			class="hint"
		>
			Your position is only shared while this page is open and sharing is on.
		</p>
		<p
			v-if="locationStore.error"
			class="error"
			role="alert"
		>
			{{ locationStore.error }}
		</p>
		<div
			v-if="locationStore.ownPosition"
			class="own-position"
		>
			<p>
				<strong>You are {{ ownPlace ?? 'off campus' }}</strong>
				<span class="muted"> (±{{ Math.round(locationStore.ownPosition.accuracy) }} m)</span>
			</p>
			<dl class="coordinates">
				<dt>WGS 84 (EPSG:4326)</dt>
				<dd>{{ locationStore.ownPosition.lat.toFixed(6) }}°, {{ locationStore.ownPosition.lon.toFixed(6) }}°</dd>
				<template v-if="utm">
					<dt>UTM 32N (EPSG:25832)</dt>
					<dd>E {{ utm.easting }}, N {{ utm.northing }}</dd>
				</template>
			</dl>
			<button
				type="button"
				class="button button--secondary"
				@click="focusSelf"
			>
				Show me on the map
			</button>
		</div>
		<p
			v-else-if="locationStore.isSharing"
			class="muted"
			role="status"
		>
			Determining your position…
		</p>
	</section>
</template>

<style scoped>
	.share-form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}

	.share-form label {
		flex-basis: 100%;
		font-weight: 600;
	}

	.share-form input {
		flex: 1 1 10rem;
		min-width: 0;
	}

	.hint {
		font-size: 0.875rem;
		color: var(--text-muted);
	}

	.own-position {
		margin-top: 0.75rem;
	}

	.coordinates {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.25rem 0.75rem;
		margin: 0.5rem 0 0.75rem;
		font-size: 0.875rem;
	}

	.coordinates dt {
		color: var(--text-muted);
	}

	.coordinates dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
</style>
