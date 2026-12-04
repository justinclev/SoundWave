# SoundWave World

An early frontend MVP for turning music into a small world to orbit and explore. The app is React + Vite + TypeScript with React Three Fiber; it has no backend.

## Run it

```sh
npm ci
npm run dev
```

Open `http://localhost:5173`. Browse the open-license Internet Archive music catalog from the world view, select a track to stream it, and the browser analyzes its audio while it plays. No login or file upload is required. Drag the 3D scene to orbit, scroll to zoom, pick a different world in the right panel, and click its objects to reveal small discoveries.

## Audio source

The app searches Internet Archive's `netlabels` audio collection, filters results to tracks with a Creative Commons or public-domain license, and shows attribution and license links for each selection. The catalog is free to browse and does not need a listener account or API key. Its selection is mostly independent and archival music rather than a mainstream catalog.

Archive.org must be allowed by the environment's network policy for catalog search, metadata, and streaming.

## Current MVP boundaries

- All six theme palettes and object sets are procedural Three.js geometry; Meshy model generation and asset caching are not connected yet.
- Theme suggestions currently choose from the built-in themes. OpenAI metadata/audio based generation is not connected.
- Audio comes from tracks whose Archive.org metadata declares a Creative Commons or public-domain license; check each track's linked terms if reusing it outside this app.
- There is no server, account database, shared asset store, analytics, or hosted deployment configuration.
