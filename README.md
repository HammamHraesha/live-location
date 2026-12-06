# Live location – Campus Kiel

Project for the course *Geographical web applications* (HAW Kiel, WiSe 26/27).

## Topic

> **Live location:** Retrieve your user's location using the browser's Geolocation API.
> Upload the user's location via an API to a server.
> Display the position of all users' locations with live updates on your map.

## What the application does

- Gets your position with the **Geolocation API** (`watchPosition`) and shows it with its accuracy circle.
- **Uploads** it to a small Node.js server (`POST /api/locations`) while sharing is on, at most every 3 s, plus a heartbeat every 30 s.
- Shows **everyone's location live**. The server pushes every change over a **WebSocket** (`/api/live`), so there is no polling.
- Uses the campus GeoServer from the course:
  - **WMS** `campus_kiel:outdoor` as the rendered campus map.
  - **WFS** `campus_kiel:outdoor_areas` (buildings), `campus_kiel:outline` (campus) and `campus_kiel:indoor_areas` (rooms). The buildings are drawn on the map. All three are also used to describe where people are: *"in C12"*, *"on campus"*, or a distance in metres.
- Shows your coordinates in **WGS 84 (EPSG:4326)** and **UTM 32N (EPSG:25832)**, converted with proj4.
- Lists all people as text, with a "Show" button for each. This is the accessible alternative to the map.
- Users who stop sending updates (closed tab, lost connection) are removed after 2 minutes.

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | Vue.js 3 (SFC, `<script setup>`), TypeScript, Pinia, Vite |
| Map | OpenLayers, OSM base map, WMS + WFS from `geoserver.haw-kiel.campusfinder.de` |
| CRS | EPSG:4326 (Geolocation API) → EPSG:3857 (map), EPSG:25832 (display, proj4) |
| Backend | Node.js, Express (REST), `ws` (WebSocket), TypeScript via `tsx` |
| Quality | ESLint with `@dataport/eslint-config-geodev`, `vue-tsc`, Lighthouse |

```
┌──────────────┐  POST /api/locations    ┌─────────────────────┐
│ Browser (Vue)│ ──────────────────────► │ Node.js server      │
│ Geolocation  │                         │ Express + ws        │
│ OpenLayers   │ ◄────────────────────── │ in-memory store     │
└──────┬───────┘  WebSocket /api/live    └─────────────────────┘
       │ WMS GetMap / WFS GetFeature
       ▼
┌──────────────────────────────┐
│ GeoServer campus Kiel (OGC)  │
└──────────────────────────────┘
```

## Build and run

Requirements: Node.js 20 or newer.

```bash
npm install
npm run build   # type-check and build the Vue app into dist/
npm start       # serves the app and the API on http://localhost:3000
```

### Development

```bash
npm run dev     # Vite dev server (http://localhost:5173) + API server with auto-reload
```

### Simulated users (for demos)

With the server running, open a second terminal:

```bash
npm run simulate   # three people (Anna, Ben, Cem) walk around the campus
```

### Using it on a phone

Browsers only allow the Geolocation API in a **secure context**: HTTPS, or `localhost`.
`http://<your-laptop-ip>:3000` works for viewing, but phones will refuse to share their position over it.
To test with real phones, put an HTTPS tunnel in front of the server, for example:

```bash
npx cloudflared tunnel --url http://localhost:3000
```

Then open the printed `https://….trycloudflare.com` URL on every device.

### Code quality

```bash
npm run lint        # ESLint with @dataport/eslint-config-geodev
npm run typecheck   # vue-tsc
```

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/locations` | All current locations |
| `POST` | `/api/locations` | Create or update your location. Body: `{ id, name, lat, lon, accuracy }` |
| `DELETE` | `/api/locations/:id` | Stop sharing |
| WebSocket | `/api/live` | Server pushes `snapshot`, `update` and `remove` messages |

The server validates every upload: id format, name length (1–30), and latitude/longitude ranges.
Locations are only kept in memory on purpose. A live location has no value once it is no longer live.

## Requirements checklist

| Requirement | How it is met |
| --- | --- |
| Semantic HTML | `header`, `main`, `aside`, `section` with headings, `form`, `fieldset`/`legend`, `ul`, `dl` |
| Tabs for indentation | Enforced by ESLint (`@stylistic/indent`, `vue/html-indent`) and `.editorconfig` |
| Responsive | CSS grid. Map and sidebar side by side on laptops and in phone landscape; stacked in phone portrait; tested on a real iPhone (Safari), portrait and landscape |
| CSS over JS | Layout and focus styles are pure CSS (custom properties, media queries) |
| TypeScript, no `any` | `strict` TypeScript. ESLint `strictTypeChecked` forbids `any` |
| ESLint | `npm run lint` passes with `@dataport/eslint-config-geodev` (0 errors, 0 warnings) |
| Vue.js | Vue 3 single-file components and Pinia stores |
| ≥ 1 WMS, ≥ 1 WFS | WMS `campus_kiel:outdoor`; WFS `outdoor_areas`, `outline`, `indoor_areas` |
| OpenLayers / POLAR | OpenLayers |
| Accessibility (WCAG) | Skip link, keyboard-operable map (`tabindex`, arrow keys, +/−), visible focus, text alternative to the map (people list), `aria-live` updates, labelled controls, sufficient contrast; tested with VoiceOver on macOS |
| Lighthouse | Accessibility **100** |
| Git + README | This repository |

## Project structure

```
server/        Express + WebSocket server, in-memory location store, validation
shared/        Types shared by client and server
scripts/       Demo simulator
src/
  components/  MapView, SharePanel, UserList, MapSettings
  stores/      Pinia stores: location (Geolocation + API + WebSocket), campus (WFS), map, settings
  geo.ts       Distances, CRS conversion (proj4), colors
```