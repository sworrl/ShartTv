# Shart TV

An ad-free home screen for a Sony BRAVIA Google TV, plus a one-command tool that installs it and
switches off the stock launcher's ads, Samba TV's screen fingerprinting, and Sony's telemetry.

It keeps what the Google TV home gets right (apps up front, inputs one click away, a clock that
pops over whatever's playing at the top of the hour) and drops the sponsored rows. The weather is
built in, packed edge to edge: live conditions, 20 metrics, our own animated radar, the next 24
hours, and a six-day forecast. Every app and input card has its own painted art, and the whole UI
shifts color over the 24 hours with the real sun.

Built for one TV, a Sony BRAVIA 4K VH21 (`BRAVIA_VH21_UC`, Android 12 / Google TV, SDK 31), on a
locked bootloader. No root, nothing exploited: everything goes through adb on the owner's own set.

Owner: sworrl <agent.jearl@gmail.com>

## Screenshots

Taken on the TV. The place name and the radar map are blurred.

| | |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Home, app rows](docs/screenshots/home-rows.png) |
| **Home.** The weather card (now, the next 8 hours, 8 metrics, 5 days) beside the Featured strip, the top bar with the hour clock and the profile avatar, then Recent. | **Rows.** Recent (the app you just left comes first), the inputs, then every app. Each card has its own painted scene, captioned with the app's real icon and name. |
| ![Weather](docs/screenshots/weather.png) | ![Hour chime](docs/screenshots/chime.png) |
| **Weather.** Current conditions with moon phase and today's rain and sun times, 20 metrics colored by value, the animated radar (blurred here), the next 24 hours, and six days with range bars, rain chance and wind. | **Hour chime.** At the top of every hour a glass card rolls the clock over (17:59 → 18:00) above whatever is playing, with the weather now and for the next hour. Playback and audio aren't touched. |
| ![Profiles](docs/screenshots/profiles.png) | ![Appearance](docs/screenshots/settings.png) |
| **Who's watching?** Household profiles, each with its own theme, recents and learned apps. | **Appearance.** Section cards with their own art down the left, the controls on the right. The Inputs section lists every port. |
| ![Name an input](docs/screenshots/input-editor.png) | |
| **Name an input.** Long-press an input (or open it from Appearance) to call it "Steam Deck", "Mac mini" or anything else, and pick its card from 50 paintings: every console generation, PC handhelds, retro and FPGA systems, computers and media boxes. | |

The hour clock comes in six animated styles: Split-flap, Odometer, Ember, Nixie, Gothic and
Classic. Each one tints with the time of day.

![Hour clock styles](docs/screenshots/clock-styles.png)

## Quick start

You need Python 3 and Android platform-tools (`adb`). To build from source you also need JDK 17
and Gradle 8 (see [Building](#building)).

```sh
scripts/sharttv.py
```

That's the whole setup, and it's safe to run as often as you like. Each step checks the TV first
and only changes what isn't already right:

1. **Find the TV.** It tries the last address it used, adb's mDNS, then a sweep of your LAN for
   adb on port 5555. A Sony that answers SSDP but has adb off still shows up, and the tool walks
   you through turning adb on.
2. **Turn on network adb** (first time only). It prints the steps, waits for the port to open,
   then waits for you to accept the "Allow USB debugging?" prompt on the TV. Firmware that only
   has Wireless debugging is handled with a pairing code.
3. **Build** the launcher if the sources are newer than the APK.
4. **Install** it, only if the TV's copy differs (it compares SHA-256 hashes).
5. **Configure:** turn on Location (Wi-Fi-based, for the weather), grant permissions, set Shart TV
   as the default launcher, and arm the HOME-redirect service.
6. **Debloat:** disable Samba TV ACR, the stock launcher's ad and content feeds, telemetry, the
   voice stack, and the camera-sensing stack.
7. **Screensaver:** keep the Google Photos screensaver (Ambient) on its factory build. Its October
   2026 Play update can't get its photo token from the built-in Chromecast service on this TV, so it
   shows a black screen with only the clock. Pass `--keep-ambient-update` to leave it alone.
8. **Sony's hourly clock:** turn off Sony's "Auto clock display", which otherwise pops up under
   the hour chime and stays after it. Only Sony's own apps can write that setting, so the script
   opens Timers & Clock and sets it to Off with the D-pad, and only when nothing is playing.

Other commands:

```sh
scripts/sharttv.py status      # what's set and what isn't; changes nothing
scripts/sharttv.py --dry-run   # what a deploy would change
scripts/sharttv.py discover    # just find the TV
scripts/sharttv.py guide       # the steps to turn on network adb
scripts/sharttv.py rollback    # re-enable everything it disabled
scripts/sharttv.py --tv 192.168.1.50 --groups samba,launcher   # skip discovery, pick groups
```

The tool writes nothing about your TV or network into the repo. It keeps the last-found address
and the list of what it changed in `~/.config/sharttv/state.json`.

### Turning on network adb by hand

1. Settings > System > About. Highlight **Android TV OS build** and press OK 7 times.
2. Settings > System > Developer options: turn on **USB debugging**, and **Network debugging**
   if your firmware shows it.
3. Run `scripts/sharttv.py` and accept the prompt on the TV, ticking "Always allow".

## What gets disabled

Everything is `pm disable-user`: nothing is uninstalled, and `rollback` puts it all back.

| Group | Packages | Why |
|---|---|---|
| `samba` | `tv.samba.ssm`, `tv.samba.ssm.ui` | Samba TV ACR fingerprints whatever is on screen and reports it. It rotates domains and hardcoded IPs, so DNS blocking doesn't stop it. Disabling it does. |
| `launcher` | `com.sony.dtv.sonytab`, `com.netflix.partner.ncm`, `com.sony.dtv.promos`, `com.sony.dtv.sonyselect`, `com.sony.dtv.launcherxcustomizer` | The stock launcher's sponsored rows, Sony tab, and partner feeds |
| `telemetry` | `com.sonyericsson.idd.agent`, `com.sony.dtv.demosupport`, `com.google.android.feedback` | Usage reporting and store-demo mode |
| `voice` | `com.sony.dtv.voicesearch`, `…voicerecognitionconfirmation`, `…assistantadapter` | Sony's voice stack (the mic is in the remote) |
| `sensing` | five `com.sony.dtv.sensingcamera*` / gesture / distance packages | BRAVIA CAM sensing; no camera is attached |
| `dlna` (optional) | `com.sonyericsson.dlna`, `com.sony.huey.dlna.*` | DLNA renderer. Chromecast is separate and keeps working. |

### Why the stock launcher stays installed

On this locked build Sony routes the HOME button to `launcherx` no matter what the default
launcher is set to. If you disable launcherx, HOME falls through to Sony's setup-recovery screen,
which is worse. So Shart TV leaves it enabled and works around it:

- **HOME redirect.** An accessibility service (`HomeRedirectService`) sees launcherx come up and
  brings Shart TV to the front. It reacts to launcherx's first drawn frame, so HOME from the Google
  TV phone app (which also ends the screensaver) lands on Shart TV in about 125 ms. From the remote
  you may see one frame of the stock launcher; without root that can't be avoided.
- **Self-healing redirect.** Installing an APK unbinds accessibility services, and on this TV a power
  cycle can clear the binding too. `BootReceiver` plus `A11yGuard` re-arm the service on boot and on
  every resume, using a one-time adb grant (`WRITE_SECURE_SETTINGS`, granted by
  `scripts/sharttv.py`). Verified across a full reboot: the TV comes back into Shart TV. Without that
  grant the app still works; just re-run `scripts/sharttv.py configure` after an update.
- **Left running on purpose.** Android keeps whichever app owns HOME resident (it's exempt from
  standby buckets and background kills, and adb's shell user can't disable its components). Cutting
  its background data and execution would be possible, but the Photos screensaver gets your
  personal albums through it, and without that it falls back to Google's stock gallery. Its ad
  feeds are off anyway, since the `launcher` group disables them.

The accessibility service only reads which app is in front, to drive the redirect, the Recent
row, and the hour chime. It ignores the contents of other apps.

## Features

- **Home.** One scrolling page. The weather hero sits beside a Featured strip of your pinned and
  most-used apps. Below come Recent (the app you were just in is focused when you come back),
  the inputs, and all apps. No ads, no sponsored rows, nothing from the stock launcher's feeds.
  The top bar is a glass overlay: the hero and shelves scroll beneath it and are blurred behind it.
  A Play Store card is pinned at the front of Featured. **Manage home** (Appearance > Home layout,
  or an app's long-press menu) reorders, renames and hides rows, reorders/hides/uninstalls apps,
  and toggles the Play Store card.
- **Bespoke art.** Every installed app, HDMI 1 to 4, composite video, and every Appearance section
  have their own painted card art in the home's gothic night style. App art carries no logos; the
  caption shows the app's own icon and name. Long input names like "HDMI 3 (eARC/ARC)" become a
  title plus a small caption, and labels shrink to fit their card. (Appearance > Home layout
  switches app cards back to banners or icons.)
- **Named inputs.** Long-press OK on an input to name what's plugged in and give it a card from
  50 paintings, grouped:
  - **PC & handheld:** Steam Deck, ROG Ally, Legion Go, gaming PC, handheld
  - **Nintendo:** NES, Super Nintendo, N64, GameCube, Wii, Wii U, Switch, Switch 2
  - **PlayStation:** PlayStation 1 to 5
  - **Xbox:** Xbox, 360, One, Series X, Series S
  - **Sega:** Master System, Genesis, Saturn, Dreamcast
  - **Retro & classic:** Atari 2600, Intellivision, ColecoVision, TurboGrafx-16, Neo Geo, 3DO,
    Jaguar, Analogue, MiSTer FPGA, emulation box, Evercade VS, arcade stick, retro console,
    game console
  - **Computers & media:** Mac mini, laptop, NVIDIA Shield, streaming stick, cable box, Blu-ray,
    soundbar, camera

  Picking a card fills in its name, which you can then edit. The port ("HDMI 2") stays as the
  caption. Names are shared by every profile, since they describe the hardware. The art shows each
  system's shape, with no logos or lettering.
- **Motion.** Every card, pill and avatar lifts with a little spring on focus, catches a sweep of
  light, and gets a gold ring. A click presses in, bounces back and blooms with the accent color
  before the next screen opens.
- **Live sky.** Home, Weather, Appearance and Profiles all sit over the same animated sky. The
  sun and moon pass behind the glass cards, never over text.
- **Backdrops.** Appearance > Weather > Backdrop switches the home between the live **Weather** sky,
  an animated **Aurora** (drifting ribbons of light, twinkling stars) and a deep **Starfield**
  (nebula lobes, a dense star field, shooting stars). Everything is drawn natively at ~20 fps.
- **Weather-FX.** The full [sworrl/weather-fx](https://github.com/sworrl/weather-fx) runtime (AGPL-3.0,
  by Falcon Technix) is embedded in a transparent WebView over the home. It provides the physical
  particle layer, holiday motifs, and snow/rain that accumulates on the real card ledges; the
  launcher measures each visible card and feeds its exact rects to the engine as colliders. Holiday
  art is clipped behind the cards while ledge frost/snow stays on top. The runtime is bundled for
  offline use and auto-updates from the project's GitHub releases (manifest + SHA-256 verified);
  built-in effects are the fallback if WebView/runtime fails. Appearance > Weather toggles it and
  shows the installed version. The compact bottom-right credit is the attribution.
- **Profiles.** Up to six household profiles from the avatar in the top-right corner. Each has its
  own theme, recents and learned usage. They live inside the launcher: switching real Android
  users needs system privileges this build doesn't give apps.
- **Weather.** Open-Meteo, keyless. The current conditions are overridden with **ECMWF IFS 0.25°**
  wherever that model has a value (it doesn't report visibility or UV, so those stay on Open-Meteo's
  best-match). It refreshes every 10 minutes while the screen is on, even when another app is in
  front, and the screen shows when it last updated. The hourly curve marks night hours with the
  moon.
- **Preloaded radar.** The radar is warmed in the background while the home is on screen: RainViewer's last two hours and the Esri base/labels are cached, and the map posts as soon as it is built. Opening Weather shows the radar already drawn. Drawn natively, not an embedded web page: RainViewer's last two hours of radar
  (keyless) crossfading over Esri's dark canvas, tinted to the theme's navy, with a pulsing gold pin
  for the TV, a time chip, a frame scrubber and a legend.
- **Location.** In order: a [BeaconFix](https://github.com/sworrl/beaconfix) server on the LAN (a
  configured URL or `_beaconfix._tcp` over mDNS), a manual lat/lon, the TV's own Wi-Fi network
  location, the last cached fix, and an optional fallback from `app/location.properties`.
- **Hour chime.** A few seconds before each hour, a glass card shows the rollover and the weather
  for now and the next hour. It's an accessibility overlay: it can't be focused or touched, and
  it leaves playback and audio alone. It turns off in Appearance. While Sony's own hourly clock is
  still on, the card arrives before it and leaves after it, so only ours shows.
- **24-hour color.** The accent color follows the real sun (dawn, day, golden hour, dusk, night)
  and never repeats from one second to the next.
- **Hardening.** R8 full-mode minify and resource shrinking, release-signed, no backups. TLS
  trusts system CAs only, never user-installed ones.

## Building

```sh
cd app
gradle :launcher:assembleRelease
# -> app/launcher/build/outputs/apk/release/launcher-release.apk
```

You need JDK 17 and Gradle 8.9. The Gradle root is `app/`, not the repo root. All of these files
are gitignored and stay on your machine:

- `app/keystore.properties` (required for an installable release build):
  ```properties
  storeFile=sharttv-release.jks
  storePassword=...
  keyAlias=sharttv
  keyPassword=...
  ```
  Create the keystore with
  `keytool -genkeypair -keystore app/sharttv-release.jks -alias sharttv -keyalg RSA -validity 10000`.
- `app/location.properties` (optional): a fallback location for before the TV has a fix:
  `SEED_LAT=`, `SEED_LON=`, `SEED_PLACE=`.
- `app/windy.properties` (optional): Windy webcam and map keys.

The launcher is plain Java with no native code, so one APK runs on any ABI.

## Repository layout

| Path | What |
|---|---|
| `app/` | The launcher (Gradle project, package `com.sharttv.launcher`) |
| `scripts/sharttv.py` | Discover, enable adb, deploy, debloat, rollback |
| `docs/` | Launcher and remote specs, status, log, open questions |
| `docs/hardware/` | Board/SoC identification, unlock investigation, residual-privacy notes |
| `docs/screenshots/` | The images above |
| `SWEEP-REPORT.md` | Read-only device sweep and scored inventory of the stock components |

## Limits

- The bootloader is locked and there's no OEM-unlock option, so there's no root, custom kernel or
  system-level change. Everything here is an app or a setting applied over adb.
- The one-frame flash of the stock launcher on HOME stays (see above).
- Root is not available on this TV: production build, locked verified boot, no `su`, no OEM unlock.
  Disabling launcherx was tested and lands HOME on the setup-wizard recovery screen, so it has to
  stay installed; force-stopping it only keeps it down until the next HOME, when the redirect catches
  it. Removing it permanently needs root.
- Weather-FX's optional WebGL sky (`mode=sky`) renders black on this TV's WebView (Chrome 81), so the
  native sky/backdrops are the default; the path stays available as an experiment with automatic
  fallback. The Weather-FX layer itself is a second WebView and costs extra memory/GPU when enabled.
- Disabled packages survive reboots. The launcherx background-data restriction also persists.
  Run `scripts/sharttv.py` after any firmware update in case one re-enables something.
