# Shart TV — status

The implementation side reads only `docs/`. Sections not marked final may change. The
hardware/software sweep and the scored inventory live at the PROJECT ROOT (`../SWEEP-REPORT.md`),
not here, because they contain facts inferred from the stock APKs ([I]) that the implementation
side must not read.

## Spec stages
- 2026-10-22, stage 0: device swept, scored inventory final (`../SWEEP-REPORT.md`). Samba ACR +
  6 telemetry/ad packages disabled on-device (reversible). APKs pulled; toolchain installed.
- `launcher-spec.md`: FINAL — sections 0-11 + open questions (HOME role, becoming default home,
  input switching via public APIs, Sony customizer config, permission map, home-screen layout,
  ads/telemetry NOT to copy, what to keep, test plan).
- 2026-10-22, stage 2: `launcher-spec.md` sections **4.4** (layout measurements of the stock
  launcher on this panel: margins, card sizes, focus scale/timing, top bar, type scale, colours,
  evidence gaps) and **13** (capability inventory with SHOULD/CAN'T/WON'T verdicts and a
  prioritized SHOULD list) FINAL.
- `remote-spec.md`: FINAL — remote stack (remote/pairing service kept, soft remote via public
  mechanism, global-key hardware-button remap via RRO, UEI QuickSet IR/CEC kept, voice/mic path
  disabled by default).

## Implementation
- `app/` : not started. Shart TV launcher built from `launcher-spec.md` + public AOSP Leanback
  launcher only. Never from the pulled APKs.

## On-device changes applied (reversible via `scripts/sharttv.py rollback`)
- disabled-user (user 0): tv.samba.ssm, tv.samba.ssm.ui, com.sony.dtv.promos,
  com.sony.dtv.sonyselect, com.sonyericsson.idd.agent, com.sony.dtv.demosupport,
  com.google.android.feedback.

## 2026-12-11 — implemented launcher (supersedes the "not started" note)

- `app/launcher` is built and deployed: single vertical home (hero/forecast/Continue watching/Recent/My List/Inputs/Apps), local search, long-press menus, profiles, named HDMI/VIDEO inputs with the 51-card picker, NEW badges, 24-hour accent, hour chime, native radar, and the Open-Meteo/ECMWF weather engine.
- **Weather-FX**: the `sworrl/weather-fx` runtime is embedded as a transparent WebView layer (`WeatherFxOverlay`), with the launcher's visible card rects pushed as colliders; the air canvas is clipped at the cards so holiday art stays behind them and the surface canvas keeps ledge snow/frost. Runtime assets are bundled and auto-updated from GitHub releases (manifest + SHA-256, `WeatherFxUpdater`). Built-in effects are the fallback. Optional `WeatherFxSkyView` (WebGL sky) is experimental and renders black on this TV's WebView, so it is off by default.
- **Backdrops**: Appearance > Weather > Backdrop selects Weather / Aurora / Starfield (native ~20 fps procedural animations: aurora ribbons, starfield/nebula, shooting stars).
- **Power-off fix**: `HomeRedirectService` now redirects only for launcherx `home.HomeActivity` (not its power menu/dialogs) and never while the screen is going off; this fixed the TV refusing to power off during playback.
- **Attribution**: compact bottom-right "Weather-FX by Falcon Technix" credit; the package's full-width AGPL pill is suppressed by the licensor's own integration (see the weather-fx repo `AGENTS.md`).

## 2026-12-11 — HOME persistence, root attempt, launcherx

- **Root**: not available on this panel. `ro.build.type=user`, `ro.secure=1`, `ro.debuggable=0`, verified boot `green`, no `su` binary, and adbd runs as the shell user. Sony's BRAVIA bootloader is locked with no OEM-unlock path; no safe root without risking a brick.
- **Disabling launcherx**: tested `pm disable-user --user 0 com.google.android.apps.tv.launcherx`; HOME immediately resolved to `com.google.android.tungsten.setupwraith/.RecoveryActivity` (the setup-recovery screen). Re-enabled right away. It must stay installed as the fallback.
- **Force-stop** of launcherx/customizer works and Shart TV stays foreground, but HOME restarts launcherx and the redirect catches it.
- **Real cause of "ours isn't running"**: the HOME-redirect accessibility service had been unbound/cleared (`enabled_accessibility_services=null`), so HOME fell through to launcherx. Fixed with a self-healing guard:
  - `A11yGuard.ensure()` re-arms the service on every `LauncherActivity.onResume`.
  - `BootReceiver` re-arms it on `BOOT_COMPLETED` and tries to bring the launcher forward.
  - Uses a one-time adb grant: `pm grant com.sharttv.launcher android.permission.WRITE_SECURE_SETTINGS` (now granted; `scripts/sharttv.py` grants it during `configure`).
  - Verified by clearing the setting (resume re-armed it) and by a full `adb reboot` (TV came back into Shart TV with the service armed).

## 2026-12-11 — radar preload, full effect stack, update-proof HOME redirect

- **Radar preload**: `RadarCache` (24 MB tile-byte LRU + 10-min manifest cache) and `RadarPreloader` warm the Esri base/labels and all 13 RainViewer frames (450 tiles at a 1280×960 window around the TV) from the home. `RadarView` reads through the cache and posts the base map immediately; verified opening Weather after warm-up shows the radar loop without the loading state.
- **Weather-FX full effect stack**: the foreground host now mounts `AtmosphereWebGL` (rain-on-glass, mist, solar glare, frost-glass shaders) in addition to `AtmosphereLayer` (particles, holiday motifs, surface physics). The library deliberately has no painted cloud/sky background, so the launcher keeps its own sky and now draws pre-rendered multi-lobe cloud banks with independent parallax instead of the old three-circle placeholder.
- **Update-proof HOME redirect**: APK updates leave the accessibility setting "enabled" but unbound on this TV. `BootReceiver` now handles `MY_PACKAGE_REPLACED` and `A11yGuard` toggles the component when `HomeRedirectService.connected` is false, forcing a fresh bind. Verified after a plain `adb install -r`: service bound and HOME lands on Shart TV without a manual re-arm.

## 2026-12-17 — snow/collider alignment

- **Mirrored colliders were never being accepted**: Weather-FX's top-edge exposure test needs the collider's pointer-events:none parent to be the `elementsFromPoint` hit; `#wfx-surfaces` had `pointer-events:none`, so `#root` won and every collider was silently discarded (the visible "snow" was only CSS frost). The surface root/wrappers are now hit-testable, colliders appear, and `colliderOptions` selects only `[data-wfx-surface]` with `maxColliders: 48` (the TV's "potato" tier allowed 8).
- **True geometry**: collider ids include the view identity (YouTube appears in both Featured and Recent), rects use the real focus scale (`getWidth/getHeight` are unscaled), and the real corner radius per card (weather card 22dp, tiles 16dp) is sent instead of one uniform radius.
- **Smoothness**: the bridge measures in `onPreDraw` every frame and the page pulls synchronously (no 8 Hz polling / evaluateJavascript queue); focus-scale animations are mirrored in the WebView on the same clock; the collider's heavy frost styles stay on a child, with only an unstyled wrapper transformed (avoids ~240 ms forced style/layout per scroll frame); the air-canvas clip is updated with rounded holes matching each card's real corners.
- **Scroll**: RecyclerView's ~250 ms focus-reveal scroll was replaced by `InstantFocusLayoutManager` (jump), because this TV's separate WebView layer still presented a frame behind the native scroll for the whole animation.

## 2026-12-21 — blurred glass top bar, Play Store card, Manage home, STARZ

- **STARZ**: installed from the TV's own Play Store (`com.bydeluxe.d3.android.program.starz`); it now appears in APPS with its NEW badge (and in RECENT after use).
- **Collider drift fix**: `pendingMatch` could stay true forever after an interrupted focus-scale animation, freezing a collider slightly off-size (the faint "weather card is bigger" outline). After an animation the collider now adopts the next native snapshot unconditionally.
- **Blurred glass top bar**: the top bar is an overlay (`BlurBackdrop`) above a `stage` FrameLayout; it draws the stage under its strip through `RenderEffect.createBlurEffect` (API 31+) plus a translucent tint. The home scrolls under it instead of being cut off at the bar (home top padding = measured bar height). Weather-FX sits above the cards but below the glass bar.
- **Play Store card**: `com.android.vending` is pinned first in Featured (toggle in Manage home).
- **Manage home** (`ManageActivity`, from Appearance > Home layout > Manage home or an app's long-press menu): Rows tab reorders/renames/hides the home rows and toggles the Play Store card; Apps tab lists every launchable app with move up/down, hide/show, uninstall and app info. Persisted per profile in `HomePrefs` (`row_order`, `row_names`, `row_hidden`, `pin_play_store`).
