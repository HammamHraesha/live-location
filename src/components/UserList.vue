<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

import type { UserLocation } from '../../shared/types.ts'

import { colorForId, distanceInMetres, formatDistance } from '../geo.ts'
import { useCampusStore } from '../stores/campus.ts'
import { useLocationStore } from '../stores/location.ts'
import { useMapStore } from '../stores/map.ts'

const locationStore = useLocationStore()
const campusStore = useCampusStore()
const mapStore = useMapStore()

// Re-render relative times ("12 s ago") every few seconds.
const now = ref(Date.now())
const timer = window.setInterval(() => {
	now.value = Date.now()
}, 5000)
onBeforeUnmount(() => {
	window.clearInterval(timer)
})

function secondsAgo (location: UserLocation): number {
	return Math.max(0, Math.round((now.value - Date.parse(location.updatedAt)) / 1000))
}

function describe (location: UserLocation): string {
	const parts: string[] = []
	const place = campusStore.describePlace(location.lon, location.lat)
	if (place) {
		parts.push(place)
	}
	const own = locationStore.ownPosition
	if (own) {
		parts.push(`${formatDistance(distanceInMetres(own, location))} away`)
	}
	parts.push(`updated ${String(secondsAgo(location))} s ago`)
	return parts.join(' · ')
}

const summary = computed(() => {
	const count = locationStore.others.length
	if (count === 0) {
		return 'Nobody else is sharing their location right now.'
	}
	return count === 1 ? '1 other person is sharing their location.' : `${String(count)} other people are sharing their location.`
})
</script>

<template>
	<section
		class="panel"
		aria-labelledby="people-heading"
	>
		<h2 id="people-heading">
			People nearby
		</h2>
		<!-- Polite live region: screen readers announce when people start or stop sharing. -->
		<p
			class="muted"
			role="status"
			aria-live="polite"
		>
			{{ summary }}
		</p>
		<ul
			v-if="locationStore.others.length > 0"
			class="people"
		>
			<li
				v-for="location of locationStore.others"
				:key="location.id"
				class="person"
			>
				<span
					class="dot"
					:style="{ backgroundColor: colorForId(location.id) }"
					aria-hidden="true"
				/>
				<div class="person-text">
					<span class="person-name">{{ location.name }}</span>
					<span class="person-details">{{ describe(location) }}</span>
				</div>
				<button
					type="button"
					class="button button--secondary button--small"
					:aria-label="`Show ${location.name} on the map`"
					@click="mapStore.focus(location.lon, location.lat)"
				>
					Show
				</button>
			</li>
		</ul>
	</section>
</template>

<style scoped>
	.people {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.person {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.5rem 0;
		border-top: 1px solid var(--border);
	}

	.dot {
		flex: none;
		width: 0.875rem;
		height: 0.875rem;
		border-radius: 50%;
		border: 2px solid var(--surface);
		box-shadow: 0 0 0 1px var(--border);
	}

	.person-text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.person-name {
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.person-details {
		font-size: 0.875rem;
		color: var(--text-muted);
	}
</style>
