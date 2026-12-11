# ShartTV Weather-FX host

This folder is the web half of the Weather-FX integration. It builds the small React host page that
the launcher serves to a transparent `WebView` above the home (and, experimentally, an opaque
`mode=sky` WebView behind it).

- `src/host.js` — React shim for the standalone runtime, `setSurfaces()` bridge, card clip path,
  attribution credit, `layer`/`sky` modes.
- `index.html` — transparent page, small bottom-right credit.
- `build.mjs` — esbuild → `../app/launcher/src/main/assets/weatherfx/host/`.
- `fetch-release.mjs` — downloads and SHA-256 verifies the latest GitHub release for the bundled
  `assets/weatherfx/runtime/` fallback (development helper; the app also updates itself).
- `test-serve.mjs` — serves the launcher assets at the same `/assets/` URLs for browser smoke tests.

Build:

```sh
npm install
npm run build
```

The Android side is in `app/launcher/src/main/java/com/sharttv/launcher/`:

- `WeatherFxOverlay` — foreground transparency, surface polling, JS bridge, failure fallback.
- `WeatherFxSkyView` — optional `mode=sky` backdrop (disabled by default; black on this TV's WebView).
- `WeatherFxUpdater` — verified runtime updates from `github.com/sworrl/weather-fx` release assets.

The runtime source and host contract live in the Weather-FX repository under
`integrations/android-webview-host/`; that repo's `AGENTS.md` has the invariants to preserve when
changing the runtime's colliders, canvases, attribution mount, or release layout.

License note: Weather-FX is AGPL-3.0. This launcher is by the Weather-FX copyright owner, so it uses
the compact bottom-right credit instead of the package's full-width attribution bar; third-party
hosts must keep the bar or hold a commercial license key.
