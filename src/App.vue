<script setup lang="ts">
import { computed, onMounted } from 'vue'

import MapSettings from './components/MapSettings.vue'
import MapView from './components/MapView.vue'
import SharePanel from './components/SharePanel.vue'
import UserList from './components/UserList.vue'
import { useCampusStore } from './stores/campus.ts'
import { useLocationStore } from './stores/location.ts'

const locationStore = useLocationStore()
const campusStore = useCampusStore()


const connectionLabel = computed(() => {
	switch (locationStore.connection) {
		case 'open': {
			return 'Live'
		}
		case 'connecting': {
			return 'Connecting…'
		}
		default: {
			return 'Offline – reconnecting'
		}
	}
})

onMounted(() => {
	locationStore.connect()
	void campusStore.load()
})
</script>

<template>
	<a
		class="skip-link"
		href="#sidebar"
	>Skip to controls and list of people</a>
	<header class="header">
		<h1>Live location <span class="subtitle">Campus Kiel</span></h1>
		<p
			class="connection"
			:class="`connection--${locationStore.connection}`"
			role="status"
		>
			<span
				class="connection-dot"
				aria-hidden="true"
			/>
			{{ connectionLabel }}
		</p>
	</header>
	<main class="layout">
		<div class="map-wrapper">
			<MapView />
		</div>
		<aside
			id="sidebar"
			class="sidebar"
			tabindex="-1"
			aria-label="Controls and people"
		>
			<SharePanel />
			<UserList />
			<MapSettings />
		</aside>
	</main>
</template>

<style scoped>
	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.5rem 1rem;
		background: var(--brand);
		color: var(--on-brand);
	}

	h1 {
		margin: 0;
		font-size: 1.25rem;
	}

	.subtitle {
		font-weight: 400;
		opacity: 0.9;
	}

	.connection {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0;
		font-size: 0.875rem;
	}

	.connection-dot {
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
		background: #ffd54f;
	}

	.connection--open .connection-dot {
		background: #7cff9b;
	}

	.layout {
		display: grid;
		flex: 1;
		grid-template-columns: 1fr 22rem;
		min-height: 0;
	}

	.map-wrapper {
		min-height: 0;
	}

	.sidebar {
		overflow-y: auto;
		border-left: 1px solid var(--border);
		background: var(--surface);
	}

	.sidebar:focus {
		outline: none;
	}

	/* Phones in portrait mode: map on top, controls below. */
	@media (width <= 48rem) {
		.layout {
			grid-template-columns: 1fr;
			grid-template-rows: 55vh auto;
		}

		.sidebar {
			overflow-y: visible;
			border-left: none;
			border-top: 1px solid var(--border);
		}
	}

	/* Phones in landscape mode: little height, so keep map and controls side by side. */
	@media (height <= 30rem) and (orientation: landscape) {
		.layout {
			grid-template-columns: 1fr 18rem;
			grid-template-rows: none;
		}

		.sidebar {
			overflow-y: auto;
			border-top: none;
			border-left: 1px solid var(--border);
		}
	}
</style>
