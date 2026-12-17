// ShartTV host for the Weather-FX runtime.
//
// Two modes share this page:
//   mode=sky   -> the physical WebGL sky only, loaded behind the native UI as a backdrop
//   mode=layer -> the foreground atmosphere layer; the native cards are mirrored as DOM surface
//                 colliders and their rects also clip the air canvas (holiday motifs stay behind
//                 the cards, ledge accumulation on the surface canvas stays on top)
//
// The runtime is deliberately not bundled: app/launcher/src/main/assets/weatherfx/runtime is the
// pinned fallback, and WeatherFxUpdater can swap in a verified GitHub release at runtime.
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { createRoot } from 'react-dom/client';
import * as jsxRuntime from 'react/jsx-runtime';

globalThis.__WFX_HOST_REACT__ = { React, ReactDOM, jsxRuntime };

// Weather-FX mounts a full-width AGPL attribution bar via a global registry that re-adds it with an
// internal observer (removing it from the DOM causes an add/remove loop). The launcher shows the
// small bottom-right credit instead, so swallow that host at insertion time. ShartTV owns the
// Weather-FX license, so the compact credit is the attribution.
const origAppendChild = Node.prototype.appendChild;
const origInsertBefore = Node.prototype.insertBefore;
const isAttributionHost = (n) =>
  n && n.nodeType === 1 && typeof n.getAttribute === 'function'
  && n.getAttribute('data-wfx-attribution-host') !== null;
Node.prototype.appendChild = function (n) {
  if (isAttributionHost(n)) return n;
  return origAppendChild.call(this, n);
};
Node.prototype.insertBefore = function (n, ref) {
  if (isAttributionHost(n)) return n;
  return origInsertBefore.call(this, n, ref);
};

const q = new URLSearchParams(location.search);
const runtimeUrl = q.get('runtime') || '/assets/weatherfx/runtime/weather-fx-runtime.js';
const cssUrl = q.get('css') || '/assets/weatherfx/runtime/weather-fx-runtime.css';
const holidayBase = q.get('holidays') || '/assets/weatherfx/runtime/holidays';
const lat = Number(q.get('lat') || 'NaN');
const lon = Number(q.get('lon') || 'NaN');
const place = q.get('name') || '';
const tz = q.get('tz') || Intl.DateTimeFormat().resolvedOptions().timeZone;
const wx = q.get('wx') || 'auto';
const power = q.get('power') || 'auto';
const mode = q.get('mode') || 'layer';
const showCredit = mode !== 'sky' && q.get('credit') !== '0';

// Set by setSurfaces() and consumed by the patched SurfacePhysicsEngine below. The runtime normally
// re-reads DOM collider rects only every boundsSyncMs (24-160 ms depending on the TV profile), which
// makes snow lag behind native cards that are mid focus-scale or mid scroll. Any changed host rect
// forces a bounds sync on the next animation frame instead.
let surfacesDirty = false;

// Set by boot(); it pulls the bridge's latest mirrored-card snapshot (a synchronous call, so there
// is no evaluateJavascript queue between a speeding scroll and the snow), advances the local copy
// of a native focus-scale animation, and returns true when any surface geometry changed.
let hostTick = null;

// Match the interpolators CardFx uses on the native card while the browser mirrors its scale.
// kind: 1 = DecelerateInterpolator(), 2 = OvershootInterpolator(2.2), 3 = OvershootInterpolator(3).
function easeScale(t, kind) {
  if (kind === 1) { const u = 1 - t; return 1 - u * u; }
  if (kind === 2) { const u = t - 1; return u * u * (3.2 * u + 2.2) + 1; }
  if (kind === 3) { const u = t - 1; return u * u * (4.0 * u + 3.0) + 1; }
  return t;
}

// A rounded-rect hole matching a card's real corners, except that its top starts 4 CSS px below the
// card top so the ledge snow (surface canvas) can still crown it. Rectangular holes cut square
// notches out of rounded card corners whenever the air layer has a veil or holiday art to hide.
function roundedHolePath(x, y, w, h, r) {
  const top = y + 4;
  const hh = h - 4;
  if (w <= 0.5 || hh <= 0.5) return '';
  const rr = Math.max(0, Math.min(r || 0, w / 2, hh / 2));
  const f = (n) => n.toFixed(2);
  if (rr <= 0.5) return `M${f(x)} ${f(top)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
  // Where the card's corner arc crosses y+4: the hole follows the arc below that line.
  const dx = rr > 4 ? rr - Math.sqrt(Math.max(0, rr * rr - (rr - 4) * (rr - 4))) : 0;
  let d = `M${f(x + dx)} ${f(top)}H${f(x + w - dx)}`;
  d += rr > 4
    ? `A${f(rr)} ${f(rr)} 0 0 1 ${f(x + w)} ${f(y + rr)}`
    : `V${f(y + rr)}`;
  d += `V${f(y + h - rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(x + w - rr)} ${f(y + h)}`;
  d += `H${f(x + rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(x)} ${f(y + h - rr)}V${f(y + rr)}`;
  d += rr > 4
    ? `A${f(rr)} ${f(rr)} 0 0 1 ${f(x + dx)} ${f(top)}Z`
    : `V${f(top)}Z`;
  return d;
}

// The air canvas carries holiday motifs and airborne precipitation; the surface canvas carries the
// snow/rain that piles on ledges. The cards are native views BEHIND this transparent WebView, so
// clip only the air canvas around the real card rects: holiday items disappear behind cards while
// the ledge accumulation on the surface canvas still shows on top of them.
function installCardClip() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const defs = document.createElementNS(ns, 'defs');
  const cp = document.createElementNS(ns, 'clipPath');
  cp.id = 'wfx-card-clip';
  cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('clip-rule', 'evenodd');
  path.setAttribute('d', 'M0 0H1V1H0Z');
  cp.appendChild(path);
  defs.appendChild(cp);
  svg.appendChild(defs);
  document.body.appendChild(svg);

  const style = document.createElement('style');
  style.textContent = '.wfx-air-canvas{clip-path:url(#wfx-card-clip) !important;}';
  document.head.appendChild(style);
  return path;
}

function boot() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = cssUrl;
  document.head.appendChild(link);
  // Keep the launcher's own sky in the foreground layer; the holiday aura is a full-screen tint.
  const baseStyle = document.createElement('style');
  baseStyle.textContent = '.wfx-holiday-aura{display:none !important}';
  document.head.appendChild(baseStyle);
  if (mode === 'sky') {
    document.documentElement.style.background = '#0b0e14';
    document.body.style.background = '#0b0e14';
  }
  if (q.get('test')) {
    const style = document.createElement('style');
    style.textContent = 'html,body,#root{background:#0b0e14 !important;}';
    document.head.appendChild(style);
  }

  let clipPath = null;
  let surfaceCount = null;
  if (mode !== 'sky') {
    clipPath = installCardClip();
    // Collider surface layer. Each div is placed by the native bridge at the exact on-screen rect
    // of a native card; transparent, non-interactive, and explicitly marked for Weather-FX.
    const surfaceRoot = document.createElement('div');
    surfaceRoot.id = 'wfx-surfaces';
    // pointer-events:auto is deliberate. Weather-FX only accepts a collider whose top edge is the
    // topmost hit from document.elementsFromPoint; the runtime accepts a pointer-events:none
    // collider when the hit is its (pointer-events:auto) parent. With pointer-events:none here the
    // full-screen #root was hit instead and every mirrored collider was silently discarded. The
    // layer is remote-driven and the WebView consumes touches, so being hit-testable costs nothing.
    surfaceRoot.style.cssText = 'position:fixed;inset:0;pointer-events:auto;overflow:hidden;';
    document.body.appendChild(surfaceRoot);
    const surfaces = new Map();
    // id -> { el, move, geom, base, box, anim, pendingMatch }. geom is the visible rectangle on the
    // DOM right now (already scaled); box is the collider's fixed layout box; move is the unstyled
    // wrapper that carries translate+scale so moving a surface never recalculates its frost CSS;
    // anim is a locally played focus-scale animation.
    const states = new Map();
    let pulledJson = null;
    surfaceCount = () => surfaces.size;

    // Cache the viewport size. Reading innerWidth after writing surface styles forces a synchronous
    // layout of the whole document (~240 ms on this TV, which stalled the page on every scroll frame).
    let vw = window.innerWidth || 960, vh = window.innerHeight || 540;
    window.addEventListener('resize', () => {
      vw = window.innerWidth || 960;
      vh = window.innerHeight || 540;
      updateClip();
    }, { passive: true });

    function updateClip() {
      let d = `M0 0H${vw}V${vh}H0Z`;
      for (const st of states.values()) {
        if (st.geom) d += roundedHolePath(st.geom.x, st.geom.y, st.geom.w, st.geom.h, st.geom.r || 0);
      }
      clipPath.setAttribute('d', d);
    }

    // Geometry is applied by transforming an otherwise unstyled wrapper that holds the collider
    // element. Changing the collider's own geometry (left/top/width/height or even its transform)
    // invalidates its frost pseudo-elements and makes the runtime's immediate
    // getBoundingClientRect() re-resolve that heavy CSS (~230 ms on this TV on every scroll frame).
    // The wrapper has none of that styling; moving it costs ~1 ms and the collider rect follows.
    function setLayoutBox(st, w, h, r) {
      const b = st.box;
      if (b && Math.abs(b.w - w) < 0.35 && Math.abs(b.h - h) < 0.35 && Math.abs(b.r - r) < 0.35) return;
      st.box = { w, h, r };
      const s = st.el.style;
      s.width = `${w}px`;
      s.height = `${h}px`;
      s.borderRadius = `${r}px`;
      // The wrapper must be hit-testable at the card's top edge: Weather-FX's exposure test looks
      // for the collider's parent as the topmost hit, and a zero-sized wrapper would be skipped.
      st.move.style.width = `${w}px`;
      st.move.style.height = `${h}px`;
    }

    function applyGeom(st, g) {
      st.geom = g;
      st.el.__wfxRadius = g.r || 0;
      const sc = st.box && st.box.w > 0.01 ? g.w / st.box.w : 1;
      st.move.style.transform = `translate(${g.x}px, ${g.y}px) scale(${sc})`;
    }

    function localGeomAt(st, scale) {
      return {
        x: st.base.cx - st.base.w * scale * 0.5,
        y: st.base.cy - st.base.h * scale * 0.5,
        w: st.base.w * scale,
        h: st.base.h * scale,
        r: st.base.r * scale,
      };
    }

    function acceptSnapshot(st, s) {
      if (st.anim) {
        // Our local scale animation owns the size; follow the native layout centre (scrolling).
        if (st.base) { st.base.cx = s.x + s.w * 0.5; st.base.cy = s.y + s.h * 0.5; }
        return;
      }
      if (st.pendingMatch) {
        if (!st.geom || Math.abs(s.w - st.geom.w) > 1.2 || Math.abs(s.h - st.geom.h) > 1.2) return;
        st.pendingMatch = false;
      }
      setLayoutBox(st, s.w, s.h, s.r || 0);
      applyGeom(st, { x: s.x, y: s.y, w: s.w, h: s.h, r: s.r || 0 });
    }

    function applySurfaceList(arr) {
      window.shartWx.rects = arr;
      const seen = new Set();
      for (const s of arr) {
        if (!s || !s.id) continue;
        seen.add(s.id);
        let st = states.get(s.id);
        if (!st) {
          const el = document.createElement('div');
          el.setAttribute('data-wfx-surface', '');
          el.setAttribute('data-wfx-host-surface', '');
          el.setAttribute('data-wfx-id', s.id);
          el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;background:rgba(0,0,0,0.001);';
          const move = document.createElement('div');
          // If the wrapper ignored pointer events, elementsFromPoint would hit #wfx-surfaces (grandparent)
          // and Weather-FX's top-edge exposure test would reject the collider (it only accepts a hit
          // that is the collider's own parent). The wrapper is remote-driven Chrome-side only.
          move.style.cssText = 'position:fixed;left:0;top:0;transform-origin:0 0;pointer-events:auto;';
          move.appendChild(el);
          surfaceRoot.appendChild(move);
          surfaces.set(s.id, el);
          st = { el, move, geom: null, base: null, box: null, anim: null, pendingMatch: false };
          states.set(s.id, st);
        }
        acceptSnapshot(st, s);
      }
      for (const [id, st] of [...states]) {
        if (!seen.has(id)) {
          st.move.remove();
          states.delete(id);
          surfaces.delete(id);
        }
      }
      updateClip();
      surfacesDirty = true;
      try {
        if (window.ShartWxNative && window.ShartWxNative.surfaces) {
          window.ShartWxNative.surfaces(String(surfaces.size));
        }
      } catch (e) { /* bridge optional */ }
    }

    function startScaleAnimation(id, from, to, durMs, easeKind) {
      const st = states.get(String(id));
      if (!st || !st.geom) return;
      const f = Number(from), t = Number(to), d = Number(durMs);
      if (!Number.isFinite(f) || Math.abs(f) < 0.02 || !Number.isFinite(t) || !(d > 0)) return;
      // Re-anchor the unscaled rectangle from what is on screen at the animation's starting scale.
      st.base = {
        cx: st.geom.x + st.geom.w * 0.5,
        cy: st.geom.y + st.geom.h * 0.5,
        w: st.geom.w / f,
        h: st.geom.h / f,
        r: (st.geom.r || 0) / f,
      };
      st.anim = { from: f, to: t, dur: d, ease: easeKind | 0, startPerf: null };
      st.pendingMatch = false;
    }

    function tickHostSurfaces() {
      let changed = false;
      // Pull synchronously from the Java bridge. Native publishes the snapshot in onPreDraw, so
      // the value read here is from the frame being drawn — no evaluateJavascript queue delay.
      const b = window.ShartWxNative;
      if (b && typeof b.getSurfaces === 'function') {
        let txt = null;
        try { txt = b.getSurfaces(); } catch (e) { txt = null; }
        if (typeof txt === 'string' && txt.length > 1 && txt !== pulledJson) {
          pulledJson = txt;
          try { applySurfaceList(JSON.parse(txt)); changed = true; } catch (e) { /* ignore malformed */ }
        }
      }
      const now = performance.now();
      for (const st of states.values()) {
        const a = st.anim;
        if (!a) continue;
        if (a.startPerf === null) a.startPerf = now;
        let t = (now - a.startPerf) / a.dur;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const sc = a.from + (a.to - a.from) * easeScale(t, a.ease);
        applyGeom(st, localGeomAt(st, sc));
        changed = true;
        if (t >= 1) {
          st.anim = null;
          st.pendingMatch = true;
        }
      }
      if (changed) updateClip();
      return changed;
    }

    hostTick = tickHostSurfaces;
    // Pull on a short timer as well as from the render loop, so the collider wrappers are already
    // at their new positions when the WebView's next frame is painted, even if that frame comes
    // before the rAF callback.
    setInterval(() => { try { tickHostSurfaces(); } catch (e) { /* keep the timer alive */ } }, 8);

    window.shartWx = {
      rects: [],
      setSurfaces(list) { applySurfaceList(Array.isArray(list) ? list : []); },
      animateSurface(id, from, to, durMs, easeKind) { startScaleAnimation(id, from, to, durMs, easeKind); },
    };
    // Ask the bridge to stop pushing JSON and let this page pull it synchronously each frame.
    try {
      if (window.ShartWxNative && typeof window.ShartWxNative.pull === 'function') window.ShartWxNative.pull();
    } catch (e) { /* bridge optional */ }
  }

  return import(runtimeUrl).then((mod) => {
    if (typeof mod.setHolidayAssetBaseUrl === 'function') mod.setHolidayAssetBaseUrl(holidayBase);
    patchSurfacePhysics(mod);
    const credit = document.getElementById('wfx-credit');
    if (credit) {
      credit.style.display = showCredit ? '' : 'none';
      if (showCredit) {
        credit.textContent = mod.WEATHER_FX_VERSION
          ? `Weather-FX ${mod.WEATHER_FX_VERSION} by Falcon Technix`
          : 'Weather-FX by Falcon Technix';
      }
    }
    const { AtmosphereProvider, AtmosphereLayer, AtmosphereWebGL } = mod;
    const location = Number.isFinite(lat) && Number.isFinite(lon)
      ? { lat, lon, name: place || 'TV', timeZone: tz }
      : undefined;
    const providerProps = {
      location,
      defaultMode: 'auto',
      defaultWx: wx,
      defaultPower: power,
      defaultHolidayDisplay: 'ephemeral',
      disableRemoteWeather: false,
    };
    const rootEl = document.getElementById('root');

    if (mode === 'sky') {
      const probe = document.createElement('canvas');
      if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
        throw new Error('WebGL unavailable');
      }
      const Sky = () =>
        React.createElement(
          AtmosphereProvider,
          providerProps,
          React.createElement(AtmosphereWebGL)
        );
      createRoot(rootEl).render(React.createElement(Sky));
    } else {
      // Full effect stack: WebGL screen-space effects (rain-on-glass, mist, solar glare, frost
      // glass) plus the surface/particle layer. webgl=0 keeps only the 2D layer for fallback.
      const useWebgl = q.get('webgl') !== '0';
      const layer = React.createElement(AtmosphereLayer, {
        showStudioBadge: false,
        showWeatherPill: false,
        // Only the native-card mirrors are colliders, and all of them should hold snow. The
        // adaptive "potato" profile on this TV otherwise allows just 8 colliders with a 2.2 s scan.
        colliderOptions: {
          selector: '[data-wfx-surface]',
          autoDiscover: false,
          maxColliders: 48,
        },
      });
      const App = () =>
        React.createElement(
          AtmosphereProvider,
          providerProps,
          useWebgl ? React.createElement(AtmosphereWebGL) : null,
          layer
        );
      createRoot(rootEl).render(React.createElement(App));
      if (q.get('surface')) {
        window.shartWx.setSurfaces([{ id: 'test', x: 240, y: 620, w: 900, h: 260, r: 26 }]);
      }
    }
    if (window.ShartWxNative && window.ShartWxNative.ready) window.ShartWxNative.ready(mode);
  });
}

/**
 * Native cards are mirrored colliders, not animated DOM. Two runtime behaviours are wrong for them:
 *   - its frame loop only re-reads collider rects every boundsSyncMs unless a collider is "hot", so
 *     it misses the per-frame updates the Android bridge now sends while a card lifts or scrolls;
 *   - its kinetic tracker interprets a moving collider as an animated button and shakes accumulated
 *     snow off it (dislodgeColliderMaterial), which would strip the caps on every focus move.
 * Patch the exported engine prototype so changed host surfaces sync that frame, their scaled corner
 * radius is adopted, and mirrored surfaces never shed from kinetic/interaction impulses. Guarded so
 * a future runtime that drops these methods simply keeps working with the old cadence.
 */
function patchSurfacePhysics(mod) {
  const proto = mod && mod.SurfacePhysicsEngine && mod.SurfacePhysicsEngine.prototype;
  if (!proto || proto.__shartHostSync) return;
  const origSyncBounds = proto.syncBounds;
  if (typeof origSyncBounds !== 'function') return;

  proto.syncBounds = function (force, minIntervalMs) {
    const localChanged = hostTick ? hostTick() : false;
    if (surfacesDirty || localChanged) {
      surfacesDirty = false;
      const cols = this.colliders || [];
      for (let i = 0; i < cols.length; i++) {
        const col = cols[i];
        const el = col && col.el;
        if (!el || typeof el.hasAttribute !== 'function' || !el.hasAttribute('data-wfx-host-surface')) continue;
        // Visible radius (the CSS border-radius is the unscaled layout value; the transform scales it).
        const rad = el.__wfxRadius;
        if (Number.isFinite(rad)) {
          col.borderRadius = rad;
          col.borderBottomRadius = rad;
        }
      }
      return origSyncBounds.call(this, true, 0);
    }
    return origSyncBounds.apply(this, arguments);
  };

  const origDislodge = proto.dislodgeColliderMaterial;
  if (typeof origDislodge === 'function') {
    proto.dislodgeColliderMaterial = function (col) {
      const el = col && col.el;
      if (el && typeof el.hasAttribute === 'function' && el.hasAttribute('data-wfx-host-surface')) return;
      return origDislodge.apply(this, arguments);
    };
  }
  Object.defineProperty(proto, '__shartHostSync', { value: true });
}

boot().catch((err) => {
  const msg = String((err && err.message) || err || 'weather-fx failed');
  if (window.ShartWxNative && window.ShartWxNative.failed) window.ShartWxNative.failed(msg);
  const el = document.getElementById('wfx-error');
  if (el) el.textContent = msg;
});
