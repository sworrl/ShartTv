// src/core/spectralNoise.ts
function e(e) {
	let t = 0x811c9dc5;
	if (typeof e == "number") {
		let n = (Math.floor(e) ^ Math.imul(Math.floor(e * 131071), 0x9e3779b1)) >>> 0;
		t ^= n & 255, t = Math.imul(t, 16777619) >>> 0, t ^= n >>> 8 & 255, t = Math.imul(t, 16777619) >>> 0, t ^= n >>> 16 & 255, t = Math.imul(t, 16777619) >>> 0, t ^= n >>> 24 & 255, t = Math.imul(t, 16777619) >>> 0;
	} else for (let n = 0; n < e.length; n++) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619) >>> 0;
	return t ^= t >>> 16, t = Math.imul(t, 0x85ebca6b) >>> 0, t ^= t >>> 13, t = Math.imul(t, 0xc2b2ae35) >>> 0, t ^= t >>> 16, t >>> 0;
}
function t(e) {
	let t = e >>> 0 || 1;
	return () => {
		t = t + 0x6d2b79f5 | 0;
		let e = Math.imul(t ^ t >>> 15, 1 | t);
		return e = e + Math.imul(e ^ e >>> 7, 61 | e) ^ e, ((e ^ e >>> 14) >>> 0) / 4294967296;
	};
}
function n(e) {
	let t = Math.max(1e-7, e()), n = e(), r = Math.sqrt(-2 * Math.log(t)), i = 2 * Math.PI * n;
	return [r * Math.cos(i), r * Math.sin(i)];
}
function r(e, t, n = !1) {
	let r = e.length;
	if (r <= 1 || r & r - 1) {
		if (r <= 1) return;
		throw Error(`fft1d length must be a power of 2 (received ${r})`);
	}
	for (let n = 1, i = 0; n < r; n++) {
		let a = r >> 1;
		for (; i & a; a >>= 1) i ^= a;
		if (i ^= a, n < i) {
			let r = e[n], a = t[n];
			e[n] = e[i], t[n] = t[i], e[i] = r, t[i] = a;
		}
	}
	let i = n ? 1 : -1;
	for (let n = 2; n <= r; n <<= 1) {
		let a = n >> 1, o = i * 2 * Math.PI / n, s = Math.cos(o), c = Math.sin(o);
		for (let i = 0; i < r; i += n) {
			let n = 1, r = 0;
			for (let o = 0; o < a; o++) {
				let l = i + o, u = l + a, d = e[u], f = t[u], p = d * n - f * r, m = d * r + f * n, h = e[l], g = t[l];
				e[l] = h + p, t[l] = g + m, e[u] = h - p, t[u] = g - m;
				let _ = n * s - r * c;
				r = n * c + r * s, n = _;
			}
		}
	}
	if (n) {
		let n = 1 / r;
		for (let i = 0; i < r; i++) e[i] = e[i] * n, t[i] = t[i] * n;
	}
}
function i(i = 256, a = 1337, o = 5 / 3) {
	let s = Math.max(8, i);
	if (s & s - 1) throw Error(`generateTurbulenceSeries1D length must be power of 2 (received ${s})`);
	let c = t(e(a)), l = new Float32Array(s), u = new Float32Array(s), d = s >> 1;
	for (let e = 1; e < d; e++) {
		let t = (e * e + 1.25) ** (-o * .25), [r, i] = n(c);
		l[e] = r * t, u[e] = i * t, l[s - e] = l[e], u[s - e] = -u[e];
	}
	let f = (d * d + 1.25) ** (-o * .25);
	l[d] = n(c)[0] * f, r(l, u, !0);
	let p = 1e-6;
	for (let e = 0; e < s; e++) {
		let t = Math.abs(l[e]);
		t > p && (p = t);
	}
	let m = new Float32Array(s), h = 1 / p;
	for (let e = 0; e < s; e++) m[e] = l[e] * h;
	return m;
}
function a(i, a) {
	let o = Math.max(8, i);
	if (o & o - 1) throw Error(`generateSpectralField2D size must be power of 2 (received ${o})`);
	let s = a.beta ?? 2.35, c = Math.max(.25, a.anisotropy ?? 1), l = a.windAngleRad ?? 0, u = Math.cos(l), d = Math.sin(l), f = t(e(a.seed)), p = o >> 1, m = new Float32Array(o * o), h = new Float32Array(o * o), g = (e, t) => {
		let n = e <= p ? e : e - o, r = t <= p ? t : t - o, i = n * u + r * d, a = -n * d + r * u;
		return (i / c * (i / c) + a * a + 1.5) ** (-s * .5);
	}, _ = (e, t, n, r) => {
		m[t * o + e] = n, h[t * o + e] = r;
	};
	for (let e = 0; e <= p; e++) {
		let t = e === 0 || e === p ? p : o - 1;
		for (let r = 0; r <= t; r++) {
			if (r === 0 && e === 0) {
				_(0, 0, 0, 0);
				continue;
			}
			let t = (o - r) % o, i = (o - e) % o, a = r === t && e === i, s = g(r, e), [c, l] = n(f);
			a ? _(r, e, c * s, 0) : (_(r, e, c * s, l * s), _(t, i, c * s, -l * s));
		}
	}
	let v = new Float32Array(o), y = new Float32Array(o);
	for (let e = 0; e < o; e++) {
		let t = e * o;
		v.set(m.subarray(t, t + o)), y.set(h.subarray(t, t + o)), r(v, y, !0), m.set(v, t), h.set(y, t);
	}
	let b = new Float32Array(o), x = new Float32Array(o);
	for (let e = 0; e < o; e++) {
		for (let t = 0; t < o; t++) {
			let n = t * o + e;
			b[t] = m[n], x[t] = h[n];
		}
		r(b, x, !0);
		for (let t = 0; t < o; t++) m[t * o + e] = b[t];
	}
	let S = 1e400, C = -1e400;
	for (let e = 0; e < m.length; e++) {
		let t = m[e];
		t < S && (S = t), t > C && (C = t);
	}
	let w = new Float32Array(o * o), T = 1 / Math.max(1e-6, C - S);
	for (let e = 0; e < w.length; e++) w[e] = (m[e] - S) * T;
	return w;
}
var o = class {
	size = 64;
	psi;
	gustSeries;
	baseAngleRad;
	constructor(t = 2026, n = 18) {
		this.baseAngleRad = n * Math.PI / 180, this.psi = a(this.size, {
			seed: e(t),
			beta: 2.15,
			anisotropy: 1.65,
			windAngleRad: this.baseAngleRad
		}), this.gustSeries = i(256, e(`${t}-gusts`), 5 / 3);
	}
	samplePsi(e, t) {
		let n = this.size, r = (Math.floor(e) % n + n) % n, i = (Math.floor(t) % n + n) % n, a = (r + 1) % n, o = (i + 1) % n, s = e - Math.floor(e), c = t - Math.floor(t), l = this.psi[i * n + r], u = this.psi[i * n + a], d = this.psi[o * n + r], f = this.psi[o * n + a], p = l + (u - l) * s;
		return p + (d + (f - d) * s - p) * c;
	}
	sample(e, t, n, r, i) {
		let a = this.gustSeries.length, o = (n * 12 % a + a) % a, s = Math.floor(o), c = (s + 1) % a, l = o - s, u = this.gustSeries[s] + (this.gustSeries[c] - this.gustSeries[s]) * l, d = Math.max(.45, 1 + u * (.28 + i * .1)), f = e * .032 - n * 1.15, p = t * .032 - n * .28, m = .65, h = (this.samplePsi(f, p + m) - this.samplePsi(f, p - m)) / (2 * m), g = (this.samplePsi(f + m, p) - this.samplePsi(f - m, p)) / (2 * m), _ = Math.max(2, r) * 2.1 * d, v = (18 + r * 2.4) * (.55 + i * .25), y = Math.cos(this.baseAngleRad) * _ + h * v, b = Math.sin(this.baseAngleRad) * _ * .45 - g * v;
		return {
			vx: y,
			vy: b,
			gustFactor: d,
			angleRad: Math.atan2(b, y)
		};
	}
	getStreamfunctionGrid() {
		return {
			size: this.size,
			data: this.psi
		};
	}
}, s = Math.PI / 180, c = 180 / Math.PI, l = 29.530588853, u = Date.UTC(2e3, 0, 1, 12, 0, 0), d = Date.UTC(2e3, 0, 6, 18, 14, 0);
function f(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function p(e) {
	return (e.getTime() - u) / 864e5;
}
function m(e) {
	let t = e % 360;
	return t < 0 ? t + 360 : t;
}
function h(e, t) {
	let n = f(.5 + Math.sin((e - 180) * s) * .42, .06, .94), r = f(.42 - f((t + 8) / 78, 0, 1) * .34, .06, .44);
	return {
		screenX: Number(n.toFixed(4)),
		screenY: Number(r.toFixed(4))
	};
}
function g(e, t, n) {
	let r = p(e), i = m(357.529 + .98560028 * r) * s, a = m(280.459 + .98564736 * r), o = m(a + 1.915 * Math.sin(i) + .02 * Math.sin(2 * i)) * s, l = (23.439 - 36e-8 * r) * s, u = Math.sin(l) * Math.sin(o), d = Math.asin(f(u, -1, 1)), g = d * c, _ = m(Math.atan2(Math.cos(l) * Math.sin(o), Math.cos(o)) * c) / 15, v = 4 * (a - _ * 15 - (a - _ * 15 > 180 ? 360 : a - _ * 15 < -180 ? -360 : 0)), y = (((e.getUTCHours() + e.getUTCMinutes() / 60 + e.getUTCSeconds() / 3600 + e.getUTCMilliseconds() / 36e5) * 60 + v + 4 * n) % 1440 + 1440) % 1440 / 4 - 180, b = y * s, x = f(t, -89.9, 89.9) * s, S = f(Math.sin(x) * Math.sin(d) + Math.cos(x) * Math.cos(d) * Math.cos(b), -1, 1), C = Math.acos(S) * c, w = 90 - C, T = 0;
	if (w > -1 && w < 85) {
		let e = Math.max(-.5, w);
		T = 1.02 / Math.tan((e + 10.3 / (e + 5.11)) * s) / 60;
	}
	let E = w + T, D = Math.max(1e-5, Math.sin(C * s)), O = f((Math.sin(d) - Math.sin(x) * S) / (Math.cos(x) * D), -1, 1), ee = Math.acos(O) * c;
	y > 0 && (ee = 360 - ee);
	let k = "night";
	E >= 8 ? k = "day" : E >= -.833 ? k = "golden" : E >= -6 ? k = "civil" : E >= -12 ? k = "nautical" : E >= -18 && (k = "astronomical");
	let { screenX: A, screenY: j } = h(ee, E);
	return {
		elevationDeg: Number(E.toFixed(2)),
		zenithDeg: Number((90 - E).toFixed(2)),
		azimuthDeg: Number(ee.toFixed(2)),
		declinationDeg: Number(g.toFixed(2)),
		isDay: E > -.833,
		twilightPhase: k,
		screenX: A,
		screenY: j
	};
}
function _(e, t, n) {
	let r = ((e.getTime() - d) / 864e5 / l % 1 + 1) % 1, i = .5 * (1 - Math.cos(2 * Math.PI * r)), a;
	a = r < .03 || r >= .97 ? "New Moon" : r < .22 ? "Waxing Crescent" : r < .28 ? "First Quarter" : r < .47 ? "Waxing Gibbous" : r < .53 ? "Full Moon" : r < .72 ? "Waning Gibbous" : r < .78 ? "Last Quarter" : "Waning Crescent";
	let o = g(e, t, n), u = p(e), _ = m(218.316 + 13.176396 * u), v = f(23.439 * Math.sin(_ * s) * .95 + 5.14 * Math.sin(m(93.272 + 13.22935 * u) * s), -28.6, 28.6) * s, y = ((((e.getUTCHours() + e.getUTCMinutes() / 60 + e.getUTCSeconds() / 3600) * 15 + n - 180) % 360 + 360) % 360 - 180 - r * 360 + 540) % 360 - 180, b = y * s, x = f(t, -89.9, 89.9) * s, S = f(Math.sin(x) * Math.sin(v) + Math.cos(x) * Math.cos(v) * Math.cos(b), -1, 1), C = Math.acos(S), w = 90 - C * c, T = Math.max(1e-5, Math.sin(C)), E = f((Math.sin(v) - Math.sin(x) * S) / (Math.cos(x) * T), -1, 1), D = Math.acos(E) * c;
	y > 0 && (D = 360 - D), Number.isFinite(D) || (D = m(o.azimuthDeg + 180));
	let { screenX: O, screenY: ee } = h(D, w);
	return {
		phaseFrac: Number(r.toFixed(4)),
		illumination: Number(i.toFixed(3)),
		phaseName: a,
		elevationDeg: Number(w.toFixed(2)),
		azimuthDeg: Number(D.toFixed(2)),
		screenX: O,
		screenY: ee
	};
}
function v(e, t, n) {
	let r = f(n, 0, 1);
	return [
		Math.round(e[0] + (t[0] - e[0]) * r),
		Math.round(e[1] + (t[1] - e[1]) * r),
		Math.round(e[2] + (t[2] - e[2]) * r)
	];
}
function y(e) {
	let t = e.solarElevDeg, n = f(e.rhPct ?? 55, 5, 100), r = f(e.cloudCoverPct ?? 20, 0, 100) / 100, i = f(e.lunarIllumination ?? .25, 0, 1), a = f((e.aod ?? .08 + Math.max(0, (n - 55) / 45) * .16) + (e.isSmoke ? .55 : 0) + (e.isDust ? .42 : 0), .04, 1.8), o = Number((1 + a * 4.5).toFixed(2)), c = Math.max(-2.5, t), l = Math.sin(Math.max(0, c) * s), u = c >= 0 ? 1 / Math.max(.025, l + .50572 * (c + 6.07995) ** -1.6364) : 38, d = [
		.046,
		.112,
		.215
	], p = [
		.018,
		.024,
		.004
	], m = [
		(.55 / .65) ** (e.isSmoke ? 1.7 : e.isDust ? .6 : 1.3),
		(.55 / .53) ** (e.isSmoke ? 1.7 : e.isDust ? .6 : 1.3),
		(.55 / .45) ** (e.isSmoke ? 1.7 : e.isDust ? .6 : 1.3)
	], h = [
		Math.exp(-u * (d[0] + p[0] + a * m[0])),
		Math.exp(-u * (d[1] + p[1] + a * m[1])),
		Math.exp(-u * (d[2] + p[2] + a * m[2]))
	], g = f((t + 8) / 26, 0, 1), _ = Math.exp(-(((t - 1.5) / 6.5) ** 2)), y = [
		Math.round(f(28 + a * 46, 18, 130)),
		Math.round(f(88 + a * 34, 52, 165)),
		Math.round(f(192 - a * 22, 110, 228))
	], b = v([
		Math.round(8 + i * 10),
		Math.round(14 + i * 14),
		Math.round(28 + i * 26)
	], [
		36,
		46,
		98
	], f((t + 14) / 14, 0, 1));
	b = v(b, y, f(t / 18, 0, 1));
	let x = [
		Math.round(f(245 * (.45 + .55 * h[0] + _ * .45), 90, 255)),
		Math.round(f(165 * h[1] + 55 * _, 45, 225)),
		Math.round(f(140 * h[2] + 38 * f(t / 20, 0, 1), 30, 238))
	], S = [
		Math.round(f(150 + a * 48, 120, 232)),
		Math.round(f(202 + a * 16, 145, 236)),
		Math.round(f(242 - a * 26, 155, 250))
	], C = v([
		Math.round(14 + i * 16),
		Math.round(22 + i * 22),
		Math.round(44 + i * 34)
	], x, f((t + 10) / 13, 0, 1));
	if (C = v(C, S, f((t - 4) / 22, 0, 1)), e.isSmoke ? (b = v(b, [
		118,
		72,
		46
	], .42 * g + .15), C = v(C, [
		196,
		102,
		44
	], .58 * g + .2)) : e.isDust && (b = v(b, [
		154,
		124,
		82
	], .38 * g + .15), C = v(C, [
		214,
		168,
		104
	], .52 * g + .2)), r > .25) {
		let e = Math.round(28 + g * 138), t = [
			e,
			e + 6,
			e + 14
		], n = f((r - .25) * .88, 0, .72);
		b = v(b, t, n), C = v(C, t, n * .82);
	}
	let w = e.isSmoke ? [
		255,
		134,
		62
	] : [
		Math.round(f(255 * Math.max(.55, h[0] + _ * .3), 180, 255)),
		Math.round(f(232 * (.28 + .72 * h[1]), 105, 245)),
		Math.round(f(190 * (.1 + .9 * h[2]), 48, 225))
	], T = [
		Math.round(186 + i * 34),
		Math.round(212 + i * 26),
		Math.round(245 + i * 10)
	], E = Number(f(g * (1 - r * .55) + i * .08 * (1 - r * .5), .02, 1).toFixed(3));
	return {
		zenithRgb: b,
		horizonRgb: C,
		sunGlowRgb: w,
		moonGlowRgb: T,
		skyLuminance: E,
		turbidity: o
	};
}
var b = [
	{
		id: "quadrantids",
		name: "Quadrantids",
		zhr: 110,
		startMonth: 1,
		startDay: 1,
		endMonth: 1,
		endDay: 5
	},
	{
		id: "lyrids",
		name: "Lyrids",
		zhr: 18,
		startMonth: 4,
		startDay: 20,
		endMonth: 4,
		endDay: 24
	},
	{
		id: "eta_aquariids",
		name: "Eta Aquariids",
		zhr: 50,
		startMonth: 5,
		startDay: 4,
		endMonth: 5,
		endDay: 8
	},
	{
		id: "perseids",
		name: "Perseids",
		zhr: 100,
		startMonth: 8,
		startDay: 10,
		endMonth: 8,
		endDay: 14
	},
	{
		id: "orionids",
		name: "Orionids",
		zhr: 20,
		startMonth: 10,
		startDay: 19,
		endMonth: 10,
		endDay: 23
	},
	{
		id: "leonids",
		name: "Leonids",
		zhr: 15,
		startMonth: 11,
		startDay: 16,
		endMonth: 11,
		endDay: 19
	},
	{
		id: "geminids",
		name: "Geminids",
		zhr: 120,
		startMonth: 12,
		startDay: 12,
		endMonth: 12,
		endDay: 15
	}
];
function x(e) {
	let t = e.getUTCMonth() + 1, n = e.getUTCDate(), r = t * 100 + n;
	for (let e of b) {
		let t = e.startMonth * 100 + e.startDay, n = e.endMonth * 100 + e.endDay;
		if (r >= t && r <= n) return {
			id: e.id,
			name: e.name,
			zhr: e.zhr
		};
	}
	return null;
}
function S(e) {
	let t = f(e.cloudCoverPct ?? 25, 0, 100), n = e.solarElevDeg, r = e.lunarElevDeg ?? -20, i = e.lunarIllumination ?? 0, a = Math.abs(e.lat ?? 40), o = e.tempC ?? 10, s = 0;
	e.isRaining && n > .5 && n < 42 && t < 88 && (s = f((1 - Math.abs(n - 20) / 24) * f((88 - t) / 48, .2, 1), 0, 1));
	let c = 0;
	(e.isFreezingFog || e.isFrost && o <= -4 || o <= -8) && (n > 6 ? n : r > 10 && i > .45 ? r : -1) > 6 && t < 85 && (c = f(f((-o - 2) / 18, .25, 1) * (n > 6 ? 1 : i * .75) * .85, 0, 1));
	let l = 0, u = e.kpIndex ?? (a >= 60 ? 3.5 : 2);
	if (n < -10 && t < 65 && (a >= 52 || u >= 5)) {
		let e = f((a - 45) / 22, .15, 1), n = f((u - 2) / 5, .2, 1), r = f((65 - t) / 55, .2, 1);
		l = f(e * n * r, 0, 1);
	}
	let d = 0;
	n > -2 && n < 38 && t >= 15 && t <= 85 && (d = f((1 - Math.abs(n - 14) / 24) * Math.sin((t - 15) / 70 * Math.PI), 0, 1));
	let p = n < -10 && t < 60 && e.date ? x(e.date) : null;
	return {
		rainbowStrength: Number(s.toFixed(3)),
		iceHaloStrength: Number(c.toFixed(3)),
		auroraStrength: Number(l.toFixed(3)),
		crepuscularStrength: Number(d.toFixed(3)),
		meteorShower: p
	};
}
function C(e, t) {
	let n = f(t, -.98, .98), r = f(e, -1, 1), i = Math.max(1e-5, 1 + n * n - 2 * n * r);
	return (1 - n * n) / (4 * Math.PI * i * Math.sqrt(i));
}
function w(e, t, n = 1.3) {
	let r = f(e, .28, 2.5), i = Math.max(0, t), a = f(n, .1, 2.5);
	return .008569 * r ** -4 * (1 + .0113 * r ** -2) + i * r ** +-a;
}
function T(e = 1.309) {
	let t = f(e, 1.05, 1.8), n = 60 * s / 2, r = f(t * Math.sin(n), -.9999, .9999);
	return 2 * Math.asin(r) * c - 60;
}
// src/core/atmosphericPhysics.ts
function E(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function D(e) {
	return (e - 32) * 5 / 9;
}
function O(e) {
	return e * 9 / 5 + 32;
}
function ee(e, t = 1013.25, n = 60) {
	let r = E(e, -65, 60), i = r + 273.15, a = E(t, 400, 1085), o = E(n, 1, 100), s = 6.1094 * Math.exp(17.625 * r / (r + 243.04)) * (o / 100), c = i * (1 + .61 * (.622 * (s / Math.max(100, a - .378 * s)))), l = a * 100 / (287.058 * c), u = 1716e-8 * (i / 273.15) ** 1.5 * (383.54999999999995 / (i + 110.4));
	return {
		pressureHpa: Number(a.toFixed(2)),
		densityKgM3: Number(l.toFixed(4)),
		viscosityPaS: Number(u.toExponential(4)),
		virtualTempC: Number((c - 273.15).toFixed(2))
	};
}
function k(e, t) {
	let n = E(e, -40, 50), r = E(t, 5, 100), i = n * Math.atan(.151977 * Math.sqrt(r + 8.313659)) + Math.atan(n + r) - Math.atan(r - 1.676331) + .00391838 * r ** 1.5 * Math.atan(.023101 * r) - 4.686035;
	return Math.min(n, i);
}
function A(e, t, n) {
	let r = D(e), i = k(r, t), a = O(i), o = "rain";
	return i <= -.2 && r <= 2.8 ? o = r > .4 && n !== void 0 && n > 350 ? "mixed" : "snow" : r <= .2 && i > .2 ? o = "freezing_rain" : i <= .6 && r <= 1.5 ? o = "sleet" : r <= 0 ? o = "freezing_rain" : i <= 1.2 && (o = "mixed"), {
		wetBulbC: Number(i.toFixed(2)),
		wetBulbF: Number(a.toFixed(1)),
		phase: o
	};
}
function j(e) {
	let t = D(e.tempF), n = t + 273.15, r = E(e.rhPct, 5, 100), i = E((e.cloudCoverPct ?? 25) / 100, 0, 1), a = Math.max(0, e.windMph ?? 6) * .44704, o = E(e.albedo ?? .24, .05, .92), s = Math.max(0, e.shortwaveWm2 ?? (e.isDay ? 220 * (1 - .72 * i) : 0)), c = 6.1094 * Math.exp(17.625 * t / (t + 243.04)) * (r / 100), l = E(.52 + .065 * Math.sqrt(Math.max(.2, c)), .54, .92), u = E(l * (1 + .22 * i * i), l, .985), d = 5.670374e-8, f = .97 * d * n ** 4 - u * d * n ** 4, p = 5.7 + 3.8 * Math.min(20, a), m = O(t + E((s * (1 - o) - f) / (p + 4.5), -7.5, 14)), h = Math.max(0, Number((e.tempF - m).toFixed(1))), g = 0;
	return m <= 34 && i < .75 && (g = E(E((34 - m) / 14, 0, 1) * ((1 - i * .8) * E(1 - a / 9, .15, 1)), 0, 1)), {
		skyEmissivity: Number(u.toFixed(3)),
		netLongwaveWm2: Number(f.toFixed(1)),
		surfaceTempF: Number(m.toFixed(1)),
		radiativeCoolingF: h,
		radiationFrostRisk: Number(g.toFixed(3))
	};
}
function M(e, t = 70, n) {
	let r = D(e), i = E(t, 5, 100), a = 6.1094 * Math.exp(17.625 * r / (r + 243.04)), o = r <= 0 ? 6.1121 * Math.exp(22.587 * r / (r + 273.86)) : a, s = i / 100 * a, c = Math.max(0, a - s), l = Math.log(Math.max(1e-4, s / 6.1094)), u = 243.04 * l / (17.625 - l), d = Math.log(Math.max(1e-4, s / 6.1121)), f = r <= 2 ? 273.86 * d / (22.587 - d) : u, p = k(r, i), m = j({
		tempF: e,
		rhPct: i,
		cloudCoverPct: n?.cloudCoverPct,
		windMph: n?.windMph,
		shortwaveWm2: n?.shortwaveWm2,
		isDay: n?.isDay
	}), h = o > 0 ? s / o : 0, g = 0, _ = n ? Math.min(e, m.surfaceTempF + 1.5) : e;
	if (_ <= 45) {
		let e = E((45 - _) / 45, 0, 1), t = E((h - .55) / .55, .12, 1.15), r = E(1 - Math.max(0, _ - te(f)) / 24, .2, 1), i = n ? m.radiationFrostRisk * .22 : 0;
		g = E(e * .65 * t + r * .35 * e + i, .04, 1);
	}
	return {
		tempC: Number(r.toFixed(2)),
		dewPointF: Number(O(u).toFixed(1)),
		frostPointF: Number(O(f).toFixed(1)),
		wetBulbF: Number(O(p).toFixed(1)),
		vpdHpa: Number(c.toFixed(2)),
		surfaceTempF: m.surfaceTempF,
		radiativeCoolingF: m.radiativeCoolingF,
		satVaporWaterHpa: Number(a.toFixed(2)),
		satVaporIceHpa: Number(o.toFixed(2)),
		vaporPressureHpa: Number(s.toFixed(2)),
		iceSupersaturation: Number(h.toFixed(3)),
		frostPotential: Number(g.toFixed(3))
	};
}
function te(e) {
	return O(e);
}
function ne(e) {
	return E(67.9 + 51.25 * Math.exp(Math.min(2, Math.max(-35, e)) / 2.59), 65, 280);
}
function N(e, t, n = 0) {
	let r = 0;
	return e > -1.5 && (r += E((e + 1.5) / 14, 0, .09)), t && (r += .045), n > 0 && e > -3 && (r += E(n, 0, 1) * .025), E(r, 0, .14);
}
function re(e, t) {
	return (6.975 + .036 * Math.max(0, e - 75) + (t > .005 ? 3.5 + t * 55 : 0)) * 2.23694;
}
function ie(e) {
	let t = E(e, 50, 650) / 1e3;
	return t < .156 ? E(.023 + .234 * t, .024, .12) : E(.138 - 1.01 * t + 3.233 * t * t, .055, 1.15);
}
function P(e, t, n) {
	let r = re(t, n);
	if (e <= r) return 0;
	let i = e * .44704, a = r * .44704;
	return E(Math.max(0, i * i * i - a * a * a) / 2200 * (1 - E(n * 5.5, 0, .85)), 0, 2.5);
}
function F(e, t, n = 0) {
	let r = Math.max(.25, e), i = E(t, -45, 2) + 273.15, a = Math.exp(-5400 * (1 / i - 1 / 273.15));
	return (.42 + .85 * E(Math.sqrt(r / 32) * a, 0, 1.35)) * (1 + E(n, 0, 1) * 2.4);
}
function I(e) {
	let t = Math.max(0, e.depthPx), n = E(e.densityKgM3, 60, 480), r = E(t * .012, 0, 3.6), i = n * r;
	if (t <= .1 || e.dt <= 0) return {
		nextDensityKgM3: n,
		nextDepthPx: t,
		settlementPx: 0,
		strainRatePerSec: 0,
		metamorphicRatePerSec: 0,
		overburdenRatePerSec: 0,
		windPackingRatePerSec: 0,
		sweKgM2: Number(i.toFixed(3)),
		compactionRatio: 1
	};
	let a = Math.max(0, -Math.min(0, e.tempC)), o = E(e.lwc, 0, .14), s = Math.max(0, Math.min(.25, e.dt)), c = E(e.timeAcceleration ?? 1, 1, 1200), l = .5 * n * 9.81 * Math.max(.015, r), u = 36e5 * Math.exp(.08 * a + .021 * n), d = 1 + 12.5 * o, f = l / Math.max(1e4, u) * d, p = Math.max(0, n - 150), m = 2778e-9 * Math.exp(-.04 * a - p / 46) * (1 + 8 * o), h = P(e.windMph ?? 0, n, o), g = h > 0 && n < 340 ? h * 14e-6 : 0, _ = f + m + g, v = E(_ * s * c, 0, .04), y = E(n / Math.max(.5, 1 - v), n, 460), b = n / y, x = Math.max(.1, t * b), S = Math.max(0, t - x);
	return {
		nextDensityKgM3: Number(y.toFixed(2)),
		nextDepthPx: Number(x.toFixed(4)),
		settlementPx: Number(S.toFixed(5)),
		strainRatePerSec: Number(_.toExponential(4)),
		metamorphicRatePerSec: Number(m.toExponential(4)),
		overburdenRatePerSec: Number(f.toExponential(4)),
		windPackingRatePerSec: Number(g.toExponential(4)),
		sweKgM2: Number((y * x * .012).toFixed(3)),
		compactionRatio: Number(b.toFixed(6))
	};
}
function L(e, t, n = 0, r = 120, i = 6, a = .016) {
	let o = Math.max(.5, e);
	if (t >= -.2 || a <= 0) {
		let e = t > 0 ? Math.max(0, t) * (.04 + i * .004) * a * 15 : 0;
		return Math.max(0, o - e);
	}
	let s = o * .001, c = Math.max(0, n * .012), l = ie(r), u = .025 / (1 + i * .08), d = s / 2.18 + (c > 0 ? c / l : 0) + u;
	return E(o + (0 - t) / 306278e3 / Math.max(.01, d) * 1e3 * a * 240, .5, 280);
}
function R(e) {
	if (e.depthPx < 2.2) return {
		factorOfSafety: 9.99,
		shouldSlough: !1,
		mode: "none",
		releaseFraction: 0
	};
	let t = E(e.depthPx * .012, .02, .42), n = E(e.densityKgM3, 65, 450), r = 9.81, i = E(Math.abs(e.slopeRad), .02, Math.PI * .49), a = e.isOverhang ? 1.55 : 1, o = n * r * t * Math.cos(i), s = Math.max(0, e.windMph) * .44704, c = .014 * s * s, l = n * r * t * Math.sin(i) * a, u = Math.max(.001, l + c), d = F(e.sinterAgeSec, e.lwc > .01 ? -.5 : -6, e.crustStrength ?? 0), f = (12 + (n / 100) ** 2.2 * 34) * d * Math.exp(-18 * E(e.lwc, 0, .14)), p = E(38 - e.lwc * 150, 16, 40) * Math.PI / 180, m = (f + o * Math.tan(p)) / u, h = re(n, e.lwc);
	return e.lwc < .012 && e.windMph >= h && i < .72 ? {
		factorOfSafety: Number(m.toFixed(2)),
		shouldSlough: !0,
		mode: "dry_spindrift",
		releaseFraction: E((e.windMph - h) / 22, .14, .42)
	} : m < 1 ? e.lwc >= .022 ? {
		factorOfSafety: Number(m.toFixed(2)),
		shouldSlough: !0,
		mode: "wet_slush",
		releaseFraction: E(.45 + (1 - m) * .55, .45, .92)
	} : {
		factorOfSafety: Number(m.toFixed(2)),
		shouldSlough: !0,
		mode: "slab_fracture",
		releaseFraction: E(.38 + (1 - m) * .5, .35, .85)
	} : {
		factorOfSafety: Number(m.toFixed(2)),
		shouldSlough: !1,
		mode: "none",
		releaseFraction: 0
	};
}
function ae(e, t = 82) {
	let n = E((t - 65) / 35, 0, 1), r, i, a, o, s, c, l;
	e >= -2.5 ? (a = .24, c = .34, s = .24, i = .1, r = .04, o = .04, l = "Wet Aggregates & Graupel") : e >= -10 ? (o = .44 + .12 * (1 - n), s = .18 + .08 * n, i = .12, a = .12, c = .08, r = .06, l = "Atmospheric Needles & Columns") : e >= -18.5 ? (r = .46 + .16 * n, i = .24, c = .14, a = .08, o = .04, s = .04, l = "Stellar Dendrites (-15C DGZ)") : (a = .36, o = .28, i = .2, r = .08, s = .04, c = .04, l = "Arctic Plates & Prisms");
	let u = r + i + a + o + s + c;
	return {
		weights: [
			r / u,
			i / u,
			a / u,
			o / u,
			s / u,
			c / u
		],
		dominantHabitLabel: l
	};
}
function oe(e, t) {
	let n = E(t, 0, .999999), r = 0;
	for (let t = 0; t < 6; t++) if (r += e[t], n <= r) return t;
	return 0;
}
function se(e, t, n, r = -5, i = 1013.25, a = 75) {
	let o = Math.max(.2, e) * .001, s = E(t, .12, .98), c = Math.max(.002, n) * 1e-6, l = ee(r, i, a), u = l.densityKgM3, d = l.viscosityPaS, f = u / (d * d) * (8 * c * 9.81 / (Math.PI * Math.sqrt(s))), p = 1 + 4 * Math.sqrt(Math.max(0, f)) / (64 * Math.sqrt(.35));
	return E(16 * (Math.sqrt(p) - 1) ** 2 * d / (u * o), .22, 5.2);
}
function ce(e) {
	let t = 4.1 * E(e, .1, 120) ** -.21;
	return {
		lambdaMmInv: Number(t.toFixed(3)),
		medianDropMm: Number((3.67 / t).toFixed(2))
	};
}
function le(e, t) {
	let { lambdaMmInv: n } = ce(e);
	return E(-Math.log(Math.max(.015, 1 - E(t, .02, .985))) / n, .3, 5.2);
}
function z(e, t = 1013.25, n = 15) {
	let r = E(e, .2, 6), i = ee(n, t, 80), a = (1.225 / Math.max(.45, i.densityKgM3)) ** .4;
	return E((9.65 - 10.3 * Math.exp(-.6 * r)) * a, .75, 11.2);
}
function ue(e) {
	let t = E(e, .2, 6);
	return t <= 1 ? 1 : E(1.0048 + 57e-5 * t - .02628 * t * t + .003682 * t * t * t - 1677e-7 * t ** 4, .56, 1);
}
function de(e = Math.PI / 2, t = 72, n = 42) {
	let r = Math.max(.08, Math.sin(E(e, .08, Math.PI * .5))), i = Math.max(.05, Math.cos(n * Math.PI / 180) - Math.cos(t * Math.PI / 180));
	return E(Math.sqrt(.2184 * i / (1996 * 9.81 * r)) * 1e3, .8, 6.5);
}
function fe(e) {
	let t = E(e, 4, 75) / 10;
	return E(13.96 * Math.sqrt(t), 8.5, 38);
}
function B(e, t, n) {
	if (e >= 1.5) return {
		freezingFraction: 0,
		icicleGrowthRate: 0,
		dripFraction: 1,
		basalDetachmentRisk: E(.45 + e * .16, .45, 1)
	};
	let r = E(-e, 0, 20), i = .55 + E(t / 35, 0, 1.4), a = .5 + E(n / 6, 0, 2.2), o = E(r * i / (r * i + 2.8 * a), .15, .98), s = E(1 - o, .02, .85), c = E(Math.sin(Math.PI * o) * Math.min(1.6, r / 4 + .35), .05, 1.4), l = e > -.6 ? E(.42 + (e + .6) * .35, .42, .95) : .06;
	return {
		freezingFraction: Number(o.toFixed(3)),
		icicleGrowthRate: Number(c.toFixed(3)),
		dripFraction: Number(s.toFixed(3)),
		basalDetachmentRisk: Number(l.toFixed(3))
	};
}
function pe(e, t = .18) {
	let n = 3.912 / Math.max(.05, e);
	return E(1 - Math.exp(-n * Math.max(.01, t)), 0, .85);
}
function me(e, t, n = 6) {
	let r = E(Number.isFinite(t) ? t : 60, 5, 100), i = M(e, r), a = Math.max(0, Number((e - i.dewPointF).toFixed(1))), o = Math.min(.985, r / 100), s = Number(((1 + .61 * o / Math.max(.015, 1 - o)) ** (1 / 3)).toFixed(3)), c = E((r - 64) / 36, 0, 1), l = E(1 - a / 16, 0, 1), u = .88 + .16 * E(n / 10, 0, 1) - .1 * E((n - 22) / 25, 0, 1), d = (c * .58 + (c * l) ** .72 * .48) * u, f = Number(E(d, 0, 1).toFixed(3)), p = Number(E((s - 1.15) / 2.4 * (.4 + .6 * l), 0, 1).toFixed(3)), m = Number(E(c * .45 + l * .55, 0, 1).toFixed(3)), h = "comfortable", g = "Balanced Air";
	return r < 35 ? (h = "arid", g = "Dry / Arid") : r >= 92 || r >= 86 && a <= 4.5 ? (h = "saturated_fog_bank", g = "Saturated Fog-Bank") : r >= 80 || a <= 8.5 ? (h = "marine_dew", g = "Marine Layer Dew") : r >= 66 && (h = "humid", g = "Humid Air"), {
		rhPct: Math.round(r),
		dewPointF: i.dewPointF,
		dewDepressionF: a,
		kohlerGrowthFactor: s,
		condensationIndex: f,
		mieBloom: p,
		vaporDensity: m,
		regime: h,
		regimeLabel: g
	};
}
function he(e, t, n, r = 0, i = .22) {
	let a = E(t, 5, 100), o = 6.1094 * Math.exp(17.625 * e / (e + 243.04)), s = Math.max(0, o * (1 - a / 100)), c = Math.max(0, n) * .44704, l = Math.max(0, r) * (1 - E(i, .05, .92)), u = E((.012 + .0085 * c) * (s / 12) + l / 18e3, 0, .28), d = e <= 0 ? 6.1121 * Math.exp(22.587 * e / (e + 273.86)) : o, f = Math.max(0, d * (1 - a / 100)), p = E((.0014 + .0012 * c) * (f / 6), 0, .02), m = E((s - 5) / 22, 0, 1);
	return {
		vpdHpa: Number(s.toFixed(2)),
		dryingRatePerSec: Number(u.toFixed(5)),
		sublimationRatePerSec: Number(p.toFixed(5)),
		virgaEvapFactor: Number(m.toFixed(3))
	};
}
function ge(e) {
	let t = Math.max(0, Math.min(.25, e.dt)), n = Math.max(0, e.depthPx), r = e.tempC, i = Math.max(0, e.windMph) * .44704, a = Math.max(0, e.shortwaveWm2 ?? 0), o = Math.max(0, e.rainMmH ?? 0), s = E(e.albedo, .48, .9);
	if (e.isSnowing) s = Math.min(.88, s + t * .08);
	else {
		let n = e.lwc > .015 || r > 0 ? .5 : .72, i = e.lwc > .015 || r > 0 ? .014 : .0022;
		s = n + (s - n) * Math.exp(-i * t);
	}
	let c = he(r, e.rhPct, e.windMph, a, s), l = ie(e.densityKgM3);
	if (n <= .01) return {
		meltPx: 0,
		sublimationPx: 0,
		compactionSettlementPx: 0,
		nextLwc: 0,
		nextDensityKgM3: E(e.densityKgM3, 65, 460),
		nextCrustStrength: 0,
		nextAlbedo: s,
		thermalConductivityWmK: Number(l.toFixed(4))
	};
	let u = I({
		depthPx: n,
		densityKgM3: e.densityKgM3,
		tempC: r,
		lwc: e.lwc,
		windMph: e.windMph,
		dt: t,
		timeAcceleration: 240
	}), d = u.nextDensityKgM3, f = u.settlementPx, p = E(e.lwc, 0, .14), m = E(e.crustStrength, 0, 1), h = 0, g = 0;
	if (r <= -.5 && o <= .05) {
		if (g = Math.min(n, c.sublimationRatePerSec * n * t), p > .002) {
			let e = Math.min(p, t * (.014 + Math.max(0, -r) * .005));
			p = Math.max(0, p - e), m = E(m + e * 6.5, 0, 1), d = E(d + e * 160, 65, 460);
		}
	} else {
		let e = Math.max(0, r + .5) * (.18 + .055 * i), c = a * (1 - s) / 140, l = o * Math.max(.2, r + 1.5) * .065, u = e + c + l;
		h = Math.min(n, u * t), p = E(p + t * (.012 * u + o * .008), 0, .14), m = Math.max(0, m - t * (.06 + .08 * u));
	}
	return {
		meltPx: h,
		sublimationPx: g,
		compactionSettlementPx: f,
		nextLwc: p,
		nextDensityKgM3: d,
		nextCrustStrength: m,
		nextAlbedo: s,
		thermalConductivityWmK: Number(ie(d).toFixed(4))
	};
}
function _e(e, t, n, r = 0) {
	let i = E(t, 5, 100), a = Math.max(0, n), o;
	if (e >= 80) {
		let t = e, n = -42.379 + 2.04901523 * t + 10.14333127 * i - .22475541 * t * i - .00683783 * t * t - .05481717 * i * i + .00122874 * t * t * i + 85282e-8 * t * i * i - 199e-8 * t * t * i * i;
		i < 13 && t >= 80 && t <= 112 ? n -= (13 - i) / 4 * Math.sqrt((17 - Math.abs(t - 95)) / 17) : i > 85 && t >= 80 && t <= 87 && (n += (i - 85) / 10 * ((87 - t) / 5)), o = n;
	} else {
		let t = .5 * (e + 61 + (e - 68) * 1.2 + i * .094);
		o = t > 80 ? t : e;
	}
	let s = e <= 50 && a >= 3 ? 35.74 + .6215 * e - 35.75 * a ** .16 + .4275 * e * a ** .16 : e, c = O(k(D(e), i)), l = E(r / 95, 0, 14) * E(1 - a / 35, .45, 1), u = .7 * c + .2 * (e + l) + .1 * e, d = E((e - 76) / 30, 0, 1), f = E(r / 750, .2, 1.15), p = E(1 - a / 28, .25, 1), m = E(d * f * p, 0, 1);
	return {
		heatIndexF: Number(o.toFixed(1)),
		windChillF: Number(s.toFixed(1)),
		wbgtEstimateF: Number(u.toFixed(1)),
		shimmerIndex: Number(m.toFixed(3))
	};
}
function ve(e, t, n) {
	let r = Math.max(0, e), i = Math.max(.2, t), a = r > 0 ? r : 400 + n * 2400, o = E(1.8 + a / 1200 * (i / 8) * 9.5 + n * 7.5, 1.2, 34), s = E(.72 + (a > 1800 ? .08 : 0), .68, .85), c = Math.round(E(6e4 / o, 1600, 22e3));
	return {
		flashRatePerMin: Number(o.toFixed(1)),
		icFraction: Number(s.toFixed(2)),
		meanIntervalMs: c
	};
}
function ye(e, t = .04) {
	let n = E(e, .02, 1), r = E(t, .002, .2), i = Math.log((n + r) / r), a = Math.log((1 + r) / r);
	return E(i / Math.max(1e-4, a), .18, 1);
}
function be(e, t = 9.80665) {
	return E(Math.max(.05, Math.abs(e)) / Math.max(.5, Math.abs(t)), .04, 2.5);
}
function xe(e) {
	let t = Math.max(0, e);
	return t <= .5 ? 1 : E(1.03 - .062 * t, .52, 1);
}
function Se(e, t = 9.80665, n = .0728) {
	let r = Math.max(.05, e) * .5 * .001, i = Math.max(0, Math.abs(t)), a = Math.max(.01, n);
	return 999.8 * i * r * r / a;
}
function Ce(e, t = 9.80665) {
	return Se(e, t) >= .84;
}
function we(e, t, n, r = 917) {
	let i = .008, a = Math.max(.004, e * i), o = Math.max(.002, t * i);
	return r * Math.max(0, Math.abs(n)) * a * a / (3 * o);
}
function Te(e, t, n) {
	return we(e, t, n) >= 12e3;
}
function Ee(e, t = .03) {
	let n = E(e, .005, 2.5), r = E(t, .001, .25);
	return E(Math.log((n + r) / r) / Math.max(1e-4, Math.log((1 + r) / r)), .22, 1.25);
}
function De(e, t, n = .2) {
	let r = Math.max(.001, e);
	return E(n * Math.max(0, Math.abs(t)) / r, .15, 24);
}
function Oe(e, t, n, r = .12) {
	let i = r * e;
	return {
		ax: -i * n,
		ay: i * t
	};
}
function ke(e) {
	let t = e.tempC, n = E(e.rhPct ?? 65, 5, 100), r = E(e.lwc ?? 0, 0, .3), i = E(e.densityKgM3 ?? 120, 45, 920), a = E(e.crustStrength ?? 0, 0, 1), o = E(e.wetness ?? 0, 0, 1), s = E(.001791 * Math.exp(-.0258 * E(t, -5, 45)), 5e-4, .0024), c, l, u, d;
	return e.material === "water" ? e.isSurfaceFilm ? (c = E(.16 - .1 * o, .05, .18), l = E(c * .55, .025, .1), u = E(.26 * (1 - o * .55), .06, .32), d = o > .5 ? "Wet Film" : "Thin Dew") : (c = .012, l = .008, u = 0, d = "Fluid") : e.material === "ice" ? t >= -2 || o > .3 ? (c = E(.065 - o * .02, .04, .08), l = E(c * .48, .02, .045), u = .06, d = "Slick Wet Ice") : (c = E(.08 + (-2 - t) * .009, .08, .26), l = E(c * .5, .04, .14), u = .12 + (t < -10 ? .12 : 0), d = t < -12 ? "Cold Dry Ice" : "Glaze Ice") : e.material === "leaves" ? o >= .45 || n >= 82 ? (c = E(.68 + o * .12, .66, .82), l = .4, u = 1.15, d = "Wet Cling") : o < .25 && n < 70 ? (c = .24, l = .13, u = .08, d = "Dry Leaf") : (c = .42, l = .24, u = .42, d = "Damp Leaf") : e.material === "snow" ? r >= .07 || t > 1.5 && o > .4 ? (c = E(.18 - r * .35, .11, .2), l = E(c * .42, .05, .1), u = .12, d = "Lubricated Slush") : t <= -8 && r < .01 && i < 160 && a < .25 ? (c = E(.24 + (t + 20) * .004, .22, .3), l = E(c * .48, .1, .15), u = .16 + a * .3, d = "Dry Powder") : t >= -2.5 && r >= .01 && r < .07 || n >= 78 && t > -3 && t <= 1.2 && a < .45 ? (c = E(.56 + (.04 - Math.abs(r - .035)) * 2.4, .52, .68), l = E(c * .54, .26, .38), u = .85 + a * .6, d = "Sticky Pack") : a >= .35 ? (c = E(.45 + a * .32, .45, .74), l = .14, u = .75 + a * 1.1, d = "Sintered Crust") : (c = E(.36 + (t + 8) * .012 + a * .22, .32, .48), l = E(c * .5, .14, .25), u = .35 + a * .45, d = "Packed Snow") : (c = 0, l = .02, u = 0, d = "Gas/Mist"), {
		muStatic: Number(c.toFixed(3)),
		muKinetic: Number(l.toFixed(3)),
		cohesionAccelMs2: Number(u.toFixed(3)),
		slipAngleDeg: Number((Math.atan(c) * 180 / Math.PI).toFixed(1)),
		viscosityPas: Number(s.toFixed(6)),
		gripLabel: d
	};
}
function Ae(e, t, n, r, i = 0) {
	let a = 9.80665, o = (e + n) * a, s = Math.max(0, t) * a;
	if (i === 0) {
		let e = r.muStatic * s + r.cohesionAccelMs2;
		if (Math.abs(o) <= e) return 0;
		let t = r.muKinetic * s + r.cohesionAccelMs2 * .25, n = Math.abs(o) - t;
		return Math.sign(o) * Math.max(.15, n);
	}
	return o - i * (r.muKinetic * s + r.cohesionAccelMs2 * .25);
}
// src/core/weatherCatalog.ts
var je = [
	{
		id: "clear",
		shortLabel: "Clear",
		label: "Clear Sky",
		tiers: [
			"Calm",
			"Bright",
			"Radiant",
			"Blazing"
		],
		nightTiers: [
			"Clear",
			"Crisp Night",
			"Starry",
			"Moonlit"
		]
	},
	{
		id: "cloudy",
		shortLabel: "Cloudy",
		label: "Cloud Deck",
		tiers: [
			"Partly Cloudy",
			"Mostly Cloudy",
			"Overcast",
			"Heavy Gray"
		]
	},
	{
		id: "fog",
		shortLabel: "Fog",
		label: "Valley Fog",
		tiers: [
			"River Mist",
			"Patchy Fog",
			"Dense Fog",
			"Valley Whiteout"
		]
	},
	{
		id: "freezing_fog",
		shortLabel: "Frz Fog",
		label: "Freezing Rime Fog",
		tiers: [
			"Light Rime",
			"Frost Mist",
			"Heavy Rime",
			"Hoarfrost Fog"
		]
	},
	{
		id: "frost",
		shortLabel: "Frost",
		label: "Frost & Freeze",
		tiers: [
			"Light Chill",
			"Crisp Frost",
			"Hard Freeze",
			"Arctic Freeze"
		]
	},
	{
		id: "rain",
		shortLabel: "Rain",
		label: "Rain",
		tiers: [
			"Light Drizzle",
			"Steady Rain",
			"Heavy Rain",
			"Downpour"
		]
	},
	{
		id: "freezing_rain",
		shortLabel: "Ice",
		label: "Freezing Rain & Glaze",
		tiers: [
			"Freezing Drizzle",
			"Glaze Rain",
			"Ice Storm",
			"Severe Glaze"
		]
	},
	{
		id: "sleet",
		shortLabel: "Sleet",
		label: "Sleet & Ice Pellets",
		tiers: [
			"Light Pellets",
			"Sleet Mix",
			"Heavy Sleet",
			"Wintry Mix"
		]
	},
	{
		id: "snow",
		shortLabel: "Snow",
		label: "Snow",
		tiers: [
			"Flurries",
			"Steady Snow",
			"Heavy Lake-Effect",
			"Blizzard"
		]
	},
	{
		id: "storm",
		shortLabel: "Storm",
		label: "Thunderstorm",
		tiers: [
			"Isolated Cell",
			"Thunderstorm",
			"Squall Line",
			"Severe Storm"
		]
	},
	{
		id: "hail",
		shortLabel: "Hail",
		label: "Hail Squall",
		tiers: [
			"Pea Hail",
			"Marble Hail",
			"Quarter Hail",
			"Severe Hail"
		]
	},
	{
		id: "wind",
		shortLabel: "Wind",
		label: "High Wind",
		tiers: [
			"Breezy",
			"Windy",
			"Strong Gusts",
			"Damaging Gale"
		]
	},
	{
		id: "heat",
		shortLabel: "Heat",
		label: "Summer Heat",
		tiers: [
			"Warm Muggy",
			"Sticky Heat",
			"Heat Advisory",
			"Excessive Heat"
		]
	},
	{
		id: "haze",
		shortLabel: "Haze",
		label: "Valley Haze & Smoke",
		tiers: [
			"Light Inversion",
			"Summer Haze",
			"Smoke Haze",
			"Air Alert"
		]
	}
], Me = Object.fromEntries(je.map((e) => [e.id, e]));
function Ne(e) {
	return typeof e == "string" && e in Me;
}
function Pe(e, t, n = !0) {
	let r = Me[e];
	return !n && r.nightTiers ? r.nightTiers[t - 1] ?? r.label : r.tiers[t - 1] ?? r.label;
}
function Fe(e) {
	return e < .28 ? "marginal" : e < .58 ? "moderate" : e < .84 ? "strong" : "extreme";
}
function Ie(e) {
	switch (e) {
		case 1: return .16;
		case 2: return .42;
		case 3: return .72;
		case 4: return .98;
	}
}
function Le(e) {
	return Math.max(0, Math.min(1, e));
}
function Re(e) {
	return e <= 1 ? 1 : e === 2 ? 2 : e === 3 ? 3 : 4;
}
function ze(e, t, n, r) {
	let i = Le(r ?? Ie(t)) ** 1.18;
	if (e === "freezing_rain") return {
		frostPower: t,
		glazePower: t,
		frostLevel: .09 + i * .88
	};
	if (e === "frost") return {
		frostPower: t,
		glazePower: 0,
		frostLevel: .06 + i * .92
	};
	if (e === "snow") return {
		frostPower: t,
		glazePower: 0,
		frostLevel: .1 + i * .88
	};
	if (e === "sleet") return {
		frostPower: Re(Math.max(t >= 2 ? 2 : 1, t)),
		glazePower: t >= 3 ? Re(t - 1) : 1,
		frostLevel: .08 + i * .86
	};
	if (e === "freezing_fog") return {
		frostPower: t,
		glazePower: 0,
		frostLevel: .07 + i * .88
	};
	if (typeof n == "number" && n <= 38) {
		let t = n <= 14 ? 4 : n <= 26 ? 3 : n <= 33 ? 2 : 1, r = Le((38 - n) / 38);
		return e === "rain" || e === "storm" || e === "hail" ? {
			frostPower: 0,
			glazePower: +(n <= 32),
			frostLevel: 0
		} : {
			frostPower: t,
			glazePower: 0,
			frostLevel: .06 + r * .82
		};
	}
	return {
		frostPower: 0,
		glazePower: 0,
		frostLevel: 0
	};
}
function Be(e, t, n = {}) {
	let r = typeof e.windMph == "number" && Number.isFinite(e.windMph) ? e.windMph : 0, i = typeof e.windGustsMph == "number" && Number.isFinite(e.windGustsMph) ? e.windGustsMph : r, a = Math.max(r, i), o = typeof e.windDirectionDeg == "number" && Number.isFinite(e.windDirectionDeg) ? (e.windDirectionDeg % 360 + 360) % 360 : 285, s = typeof e.surfacePressureHpa == "number" && Number.isFinite(e.surfacePressureHpa) ? e.surfacePressureHpa : typeof e.pressureMslHpa == "number" && Number.isFinite(e.pressureMslHpa) ? e.pressureMslHpa : 1013.25, c = typeof e.code == "number" && Number.isFinite(e.code) ? e.code : 0, l = typeof e.tempF == "number" && Number.isFinite(e.tempF) ? e.tempF : 55, u = typeof e.feelsF == "number" && Number.isFinite(e.feelsF) ? e.feelsF : l, d = Math.min(l, u + 2), f = typeof e.precipMm == "number" && Number.isFinite(e.precipMm) ? e.precipMm : 0, p = typeof e.snowfallCm == "number" && Number.isFinite(e.snowfallCm) ? e.snowfallCm : 0, m = typeof e.humidity == "number" && Number.isFinite(e.humidity) ? e.humidity : 55, h = typeof e.cloudCover == "number" && Number.isFinite(e.cloudCover) ? e.cloudCover : 20, g = e.isDay !== !1, _ = typeof e.capeJKg == "number" && Number.isFinite(e.capeJKg) ? e.capeJKg : 0, v = typeof e.pm25UgM3 == "number" && Number.isFinite(e.pm25UgM3) ? e.pm25UgM3 : 0, y = typeof e.dustUgM3 == "number" && Number.isFinite(e.dustUgM3) ? e.dustUgM3 : 0, b = typeof e.usAqi == "number" && Number.isFinite(e.usAqi) ? e.usAqi : 0, x = typeof e.pollenGrainsM3 == "number" && Number.isFinite(e.pollenGrainsM3) ? e.pollenGrainsM3 : 0, S = M(l, m, {
		cloudCoverPct: h,
		windMph: a,
		shortwaveWm2: e.shortwaveWm2,
		isDay: g
	}), C = j({
		tempF: l,
		rhPct: m,
		cloudCoverPct: h,
		windMph: r,
		shortwaveWm2: e.shortwaveWm2,
		isDay: g
	}), w = A(l, m, e.freezingLevelM), T = "none";
	e.available && (y >= 80 || y >= 40 && a >= 18 ? T = "blowing_dust" : v >= 35 || b >= 100 ? T = v >= 55 ? "wildfire_smoke" : "urban_haze" : x >= 80 && f <= .05 ? T = "pollen" : typeof e.visibilityM == "number" && e.visibilityM < 8e3 && m < 78 && f <= .05 && (T = "urban_haze"));
	let E = "clear", D = 1, O = .22;
	if (e.available) {
		if (c === 96 || c === 99) E = "hail", O = Le(Math.max(c === 99 ? .88 : .32, f / 12, a / 55)), D = O >= .84 ? 4 : O >= .56 ? 3 : O >= .28 ? 2 : 1;
		else if (c === 95) E = "storm", O = Le(.14 + Math.max(f / 14, a / 54, _ / 2800) * .86), D = O >= .82 ? 4 : O >= .55 ? 3 : O >= .28 ? 2 : 1;
		else if (c === 56 || c === 57 || c === 66 || c === 67) E = "freezing_rain", O = Le(.14 + Math.max(c === 67 ? .85 : c === 66 || c === 57 ? .55 : .16, f / 6) * .86), D = c === 67 || O >= .82 ? 4 : c === 57 || c === 66 || O >= .55 ? 3 : O >= .28 ? 2 : 1;
		else if (c === 77) E = "sleet", O = Le(.14 + f / 4 * .86), D = O >= .82 ? 4 : O >= .54 ? 3 : O >= .28 ? 2 : 1;
		else if (c >= 71 && c <= 75 || c === 85 || c === 86 || p > .05) E = "snow", O = Le(.08 + Math.max(p / 2.4, f / 4, c === 75 || c === 86 ? .72 : c === 73 ? .42 : .14) * .78 + (a >= 30 ? .14 : 0)), D = O >= .84 ? 4 : O >= .55 ? 3 : O >= .28 ? 2 : 1;
		else if (c >= 51 && c <= 65 || c >= 80 && c <= 82 || f > .08) E = w.phase === "snow" && l <= 36 && typeof e.code == "number" && c >= 70 ? "snow" : l <= 32 || w.phase === "freezing_rain" && l <= 33 ? "freezing_rain" : w.phase === "snow" && l <= 35 && m < 65 ? "snow" : "rain", O = Le(.08 + Math.max(f / 11, c === 65 || c === 82 ? .88 : c === 63 || c === 81 ? .58 : c === 53 || c === 61 ? .34 : .09) * .92), D = O >= .82 ? 4 : O >= .55 ? 3 : O >= .28 ? 2 : 1;
		else if (c === 48) E = "freezing_fog", O = Le(.24 + (34 - Math.min(34, l)) / 26 * .5 + (Math.max(82, m) - 82) / 18 * .26), D = O >= .8 ? 4 : O >= .52 ? 3 : O >= .26 ? 2 : 1;
		else if (c === 45) E = l <= 32 ? "freezing_fog" : "fog", O = Le(.14 + (Math.max(76, m) - 76) / 24 * .66 + h / 100 * .2), D = O >= .84 ? 4 : O >= .56 ? 3 : O >= .28 ? 2 : 1;
		else if (l <= 45 || C.radiationFrostRisk >= .22 && l <= 46) {
			E = "frost";
			let e = Le((45 - Math.max(-5, d)) / 50), t = h < 45 && !g ? C.radiationFrostRisk * .16 : 0;
			O = Le(.05 + e * .52 + S.frostPotential * .38 + t), D = l <= 14 || u <= 8 ? 4 : l <= 28 || u <= 22 ? 3 : l <= 36 || u <= 30 ? 2 : 1;
		} else a >= 18 ? (E = "wind", O = Le(.08 + (Math.min(60, a) - 18) / 40 * .92), D = O >= .82 ? 4 : O >= .55 ? 3 : O >= .28 ? 2 : 1) : l >= 84 || u >= 86 ? (E = "heat", O = Le(.1 + (Math.min(108, Math.max(l, u)) - 84) / 24 * .9), D = O >= .82 ? 4 : O >= .55 ? 3 : O >= .28 ? 2 : 1) : T === "wildfire_smoke" || T === "blowing_dust" || T === "urban_haze" ? (E = "haze", O = Le(.18 + Math.max(v / 120, y / 250, b / 220, typeof e.visibilityM == "number" ? Le((1e4 - e.visibilityM) / 9e3) : 0) * .82), D = O >= .82 ? 4 : O >= .55 ? 3 : O >= .28 ? 2 : 1) : c === 3 || h >= 70 ? (E = "cloudy", O = Le(.18 + (Math.max(70, h) - 70) / 30 * .72), D = O >= .82 ? 4 : O >= .56 ? 3 : O >= .3 ? 2 : 1) : (E = "clear", O = c === 0 ? .52 : .28, D = c === 0 ? 3 : 2);
	}
	let ee = (Array.isArray(t) ? t : t ? [t] : []).find((e) => e.wintryBoost);
	n.holidayWintryBoost === !0 && e.available && ee && (E === "clear" || E === "cloudy") && l <= 48 && (E = "frost", D = 1, O = Le(.08 + (48 - Math.min(48, l)) / 30 * .22));
	let k = [];
	e.available && ((E === "snow" || E === "sleet") && a >= 22 && k.push("blowing_snow"), a >= 18 && E !== "wind" && k.push("high_wind"), m >= 92 && E !== "fog" && E !== "freezing_fog" && k.push("fog_bank"), C.radiationFrostRisk >= .35 && l <= 42 && E !== "frost" && k.push("radiation_frost"), T === "wildfire_smoke" ? k.push("wildfire_smoke") : T === "blowing_dust" ? k.push("blowing_dust") : T === "pollen" && k.push("pollen_drift"), u >= 90 && E !== "heat" && k.push("heat_stress"), (E === "rain" || E === "storm") && h < 72 && g && k.push("sunbreaks"), l <= 33 && f > .05 && E !== "freezing_rain" && k.push("glaze_risk"), _ >= 1e3 && E !== "storm" && E !== "hail" && k.push("lightning_risk"));
	let te = typeof e.visibilityM == "number" && Number.isFinite(e.visibilityM) ? Number(Math.max(.05, e.visibilityM / 1e3).toFixed(2)) : E === "fog" || E === "freezing_fog" ? Number(Math.max(.12, 1.4 - O * 1.15).toFixed(2)) : E === "snow" && O >= .72 ? Number(Math.max(.2, 2.2 - O * 1.8).toFixed(2)) : E === "haze" ? Number(Math.max(.8, 12 - O * 9).toFixed(2)) : 16, ne = ze(E, D, e.available ? l : void 0, O);
	return {
		condition: E,
		power: D,
		intensity: Number(O.toFixed(3)),
		rarity: Fe(O),
		frostPower: ne.frostPower,
		glazePower: ne.glazePower,
		frostLevel: Number(ne.frostLevel.toFixed(3)),
		windMph: r,
		windDirectionDeg: Math.round(o),
		pressureHpa: Number(s.toFixed(1)),
		visibilityKm: te,
		wetBulbF: S.wetBulbF,
		surfaceTempF: C.surfaceTempF,
		radiativeCoolingF: C.radiativeCoolingF,
		capeJKg: Math.round(_),
		aerosolRegime: T,
		secondaryHazards: k,
		tierLabel: Pe(E, D, g)
	};
}
// src/core/locationEngine.ts
function Ve(e, t) {
	return !(!Number.isFinite(e) || !Number.isFinite(t) || Math.abs(e) > 90 || Math.abs(t) > 180 || Math.abs(e) < 1e-6 && Math.abs(t) < 1e-6);
}
function He(e, t) {
	let n = (e) => e * Math.PI / 180, r = n(t.lat - e.lat), i = n(t.lon - e.lon), a = Math.sin(r / 2) ** 2 + Math.cos(n(e.lat)) * Math.cos(n(t.lat)) * Math.sin(i / 2) ** 2;
	return 12742 * Math.asin(Math.sqrt(a));
}
function Ue(e, t) {
	return He(e, t) * .621371;
}
var We = /* @__PURE__ */ "digitalocean,amazon,aws,microsoft,azure,google cloud,gcp,oracle cloud,linode,vultr,ovh,hetzner,m247,datapacket,privax,nordvpn,expressvpn,mullvad,protonvpn,ipvanish,surfshark,purevpn,cyberghost,tunnelbear,private internet access,pia,windscribe,hidemyass,vpn.,proxy,datacenter,data center,cloudflare,fastly,akamai,leaseweb,choopa,colocation".split(",");
function Ge(e) {
	let t = e.toLowerCase();
	return We.some((e) => t.includes(e));
}
var Ke = {
	Austin: "AUS",
	Albuquerque: "ABQ",
	Pittsburgh: "PIT",
	Dravosburg: "DRA",
	Philadelphia: "PHL",
	Cleveland: "CLE",
	Columbus: "CMH",
	Cincinnati: "CVG",
	Wheeling: "WHE",
	Morgantown: "MGW",
	Steubenville: "STB",
	Charleston: "CRW",
	"New York": "NYC",
	Brooklyn: "BKN",
	"Los Angeles": "LAX",
	"San Francisco": "SFO",
	Chicago: "CHI",
	Boston: "BOS",
	Denver: "DEN",
	Seattle: "SEA",
	Phoenix: "PHX",
	Houston: "HOU",
	Dallas: "DFW",
	"San Antonio": "SAT",
	Miami: "MIA",
	Atlanta: "ATL",
	London: "LON",
	Tokyo: "TYO",
	Paris: "PAR",
	Berlin: "BER"
}, qe = {
	Alabama: "AL",
	Alaska: "AK",
	Arizona: "AZ",
	Arkansas: "AR",
	California: "CA",
	Colorado: "CO",
	Connecticut: "CT",
	Delaware: "DE",
	Florida: "FL",
	Georgia: "GA",
	Hawaii: "HI",
	Idaho: "ID",
	Illinois: "IL",
	Indiana: "IN",
	Iowa: "IA",
	Kansas: "KS",
	Kentucky: "KY",
	Louisiana: "LA",
	Maine: "ME",
	Maryland: "MD",
	Massachusetts: "MA",
	Michigan: "MI",
	Minnesota: "MN",
	Mississippi: "MS",
	Missouri: "MO",
	Montana: "MT",
	Nebraska: "NE",
	Nevada: "NV",
	"New Hampshire": "NH",
	"New Jersey": "NJ",
	"New Mexico": "NM",
	"New York": "NY",
	"North Carolina": "NC",
	"North Dakota": "ND",
	Ohio: "OH",
	Oklahoma: "OK",
	Oregon: "OR",
	Pennsylvania: "PA",
	"Rhode Island": "RI",
	"South Carolina": "SC",
	"South Dakota": "SD",
	Tennessee: "TN",
	Texas: "TX",
	Utah: "UT",
	Vermont: "VT",
	Virginia: "VA",
	Washington: "WA",
	"West Virginia": "WV",
	Wisconsin: "WI",
	Wyoming: "WY",
	"District of Columbia": "DC",
	"American Samoa": "AS",
	Guam: "GU",
	"Northern Mariana Islands": "MP",
	"Puerto Rico": "PR",
	"U.S. Virgin Islands": "VI"
};
function Je(e, t, n) {
	let r = n.toUpperCase() === "US" ? qe[t] ?? t : t;
	return e && r ? `${e}, ${r}` : e || r || "Your area";
}
function Ye(e, t) {
	if (!e) return t || "YOU";
	if (Ke[e]) return Ke[e];
	let n = e.replace(/^(St|Mt|Ft)\.\s+/i, ""), r = n.trim().split(/\s+/);
	return r.length > 1 ? r.slice(0, 3).map((e) => e[0]?.toUpperCase() ?? "").join("") : n.slice(0, 3).toUpperCase();
}
function Xe(e) {
	if (!e) return !1;
	try {
		let t = Intl.DateTimeFormat().resolvedOptions().timeZone;
		return t ? t !== e && t.split("/")[0] === "America" && e.split("/")[0] === "America" : !1;
	} catch {
		return !1;
	}
}
function Ze(e) {
	let t = e.filter((e) => Ve(e.lat, e.lon)).sort((e, t) => (e.priority ?? 10) - (t.priority ?? 10));
	if (t.length === 0) return null;
	let n = (e, t, n, r, i, a) => {
		let o = e.city ?? "", s = e.region ?? "", c = (e.country || "US").toUpperCase(), l = e.org ?? "", u = Xe(e.timezone), d = a || u, f = i;
		return (u && f === "high" || u && f === "medium") && (f = "low"), {
			name: Je(o, s, c),
			city: o,
			region: s,
			country: c,
			postal: e.postal,
			abbr: Ye(o, c),
			lat: t,
			lon: n,
			timeZone: e.timezone,
			isPrecise: !1,
			isVpn: Ge(l),
			org: l,
			source: r,
			confidence: f,
			uncertain: d
		};
	};
	if (t.length === 1) return n(t[0], t[0].lat, t[0].lon, "ip", "medium", !1);
	let r = [];
	for (let e = 0; e < t.length; e++) {
		let n = t[e], i = [n];
		for (let r = 0; r < t.length; r++) e !== r && He(n, t[r]) <= 120 && i.push(t[r]);
		i.length > r.length && (r = i);
	}
	if (r.length >= 2) {
		let e = r.slice().sort((e, t) => (e.priority ?? 10) - (t.priority ?? 10));
		return n(e.find((e) => !!e.city) ?? e[0], e.reduce((e, t) => e + t.lat, 0) / e.length, e.reduce((e, t) => e + t.lon, 0) / e.length, "consensus", e.length === t.length ? "high" : "medium", !1);
	}
	let i = t[0];
	return n(i, i.lat, i.lon, "ip", "low", !0);
}
function Qe(e, t, n = 1.5) {
	return !e || !t ? !1 : t.source === "lan" || e.postal && t.postal && e.postal.slice(0, 5) === t.postal.slice(0, 5) || e.city && t.city && e.city.trim().toLowerCase() === t.city.trim().toLowerCase() && e.region.trim().toLowerCase() === t.region.trim().toLowerCase() && Ue(e, t) <= 12 ? !0 : Ue(e, t) <= n;
}
async function $e(e, t, n) {
	try {
		let r = new AbortController(), i = globalThis.setTimeout(() => r.abort(), n), a = await fetch(e, {
			...t,
			signal: r.signal
		});
		if (globalThis.clearTimeout(i), !a.ok) return null;
		let o = a.headers.get("Content-Type") || "";
		return !o.includes("application/json") && !o.includes("text/javascript") ? null : await a.json();
	} catch {
		return null;
	}
}
async function et(e, t = 4e3) {
	return e ? (await $e(e, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ action: "network_status" })
	}, t))?.onLan === !0 : !1;
}
async function tt(e = {}) {
	let t = e.timeoutMs ?? 6e3;
	if (e.proxyUrl) {
		let n = await $e(e.proxyUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ action: "ipinfo" })
		}, t);
		if (n?.loc) {
			let [e, t] = String(n.loc).split(","), r = parseFloat(e ?? ""), i = parseFloat(t ?? "");
			if (Ve(r, i)) {
				let e = n.city ?? "", t = n.region ?? "", a = (n.country || "US").toUpperCase(), o = n.org ?? "", s = n.source === "lan" ? "lan" : "consensus", c = Xe(n.timezone), l = n.confidence ?? "medium";
				return c && l === "high" && (l = "low"), {
					name: Je(e, t, a),
					city: e,
					region: t,
					country: a,
					postal: n.postal,
					abbr: Ye(e, a),
					lat: r,
					lon: i,
					timeZone: n.timezone,
					isPrecise: s === "lan",
					isVpn: s !== "lan" && Ge(o),
					org: o,
					source: s,
					confidence: l,
					accuracyM: typeof n.accuracy_m == "number" ? n.accuracy_m : void 0,
					uncertain: !!n.uncertain || c
				};
			}
		}
	}
	let [n, r] = await Promise.all([$e("https://ipwho.is/", void 0, t), $e("https://ipinfo.io/json", void 0, t)]), i = [];
	if (n && n.success !== !1 && n.latitude != null && n.longitude != null && i.push({
		source: "ipwho.is",
		lat: n.latitude,
		lon: n.longitude,
		city: n.city,
		region: n.region,
		country: n.country_code,
		postal: n.postal,
		timezone: n.timezone?.id,
		org: n.connection?.org || n.connection?.isp,
		priority: 2
	}), r?.loc) {
		let [e, t] = r.loc.split(","), n = parseFloat(e ?? ""), a = parseFloat(t ?? "");
		Ve(n, a) && i.push({
			source: "ipinfo.io",
			lat: n,
			lon: a,
			city: r.city,
			region: r.region,
			country: r.country,
			postal: r.postal,
			timezone: r.timezone,
			org: r.org,
			priority: 1
		});
	}
	return Ze(i);
}
async function nt(e, t, n = {}) {
	let r = n.timeoutMs ?? 6e3;
	if (n.proxyUrl) {
		let i = await $e(n.proxyUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				action: "reverse_geocode",
				lat: e,
				lon: t
			})
		}, r);
		if (i?.ok) {
			let e = i.city ?? "", t = i.region ?? "", n = i.country || "US";
			return {
				city: e,
				region: t,
				country: n,
				postal: i.postal,
				name: i.name || Je(e, t, n)
			};
		}
	}
	let i = await $e(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${e}&longitude=${t}&localityLanguage=en`, void 0, r);
	if (!i) return null;
	let a = i.city || i.locality || "", o = i.principalSubdivision || "", s = (i.countryCode || "US").toUpperCase();
	return !a && !o ? null : {
		city: a,
		region: o,
		country: s,
		postal: i.postcode,
		name: Je(a, o, s)
	};
}
async function rt(e, t = {}) {
	let n = e.trim();
	if (n.length < 2) return null;
	let r = t.timeoutMs ?? 6e3;
	if (t.proxyUrl) {
		let e = await $e(t.proxyUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				action: "geocode_place",
				query: n
			})
		}, r);
		if (e?.ok && e.lat != null && e.lon != null && Ve(e.lat, e.lon)) {
			let t = e.city ?? "", n = e.region ?? "", r = (e.country || "US").toUpperCase();
			return {
				name: e.name || Je(t, n, r),
				city: t,
				region: n,
				country: r,
				postal: e.postal,
				abbr: Ye(t, r),
				lat: e.lat,
				lon: e.lon,
				isPrecise: !0,
				isVpn: !1,
				org: "",
				source: "manual",
				confidence: "high",
				accuracyM: 2e3,
				uncertain: !1
			};
		}
	}
	let i = /^(\d{5})(?:-\d{4})?$/.exec(n);
	if (i) {
		let e = await $e(`https://api.zippopotam.us/us/${i[1]}`, void 0, r), t = e?.places?.[0];
		if (t?.latitude && t?.longitude) {
			let n = parseFloat(t.latitude), r = parseFloat(t.longitude);
			if (Ve(n, r)) {
				let a = t["place name"] ?? "", o = t["state abbreviation"] || t.state || "", s = (e?.["country abbreviation"] || "US").toUpperCase();
				return {
					name: Je(a, o, s),
					city: a,
					region: o,
					country: s,
					postal: i[1],
					abbr: Ye(a, s),
					lat: n,
					lon: r,
					isPrecise: !0,
					isVpn: !1,
					org: "",
					source: "manual",
					confidence: "high",
					accuracyM: 2e3,
					uncertain: !1
				};
			}
		}
	}
	let a = n.split(",")[0].trim(), o = (await $e(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(a)}&count=5&language=en&format=json`, void 0, r))?.results ?? [];
	if (o.length === 0) return null;
	let s = n.includes(",") ? n.split(",").slice(1).join(",").trim().toLowerCase() : "", c = (s ? o.find((e) => {
		let t = (e.admin1 ?? "").toLowerCase(), n = (qe[e.admin1 ?? ""] ?? "").toLowerCase();
		return t.includes(s) || n === s;
	}) : void 0) ?? o[0];
	if (c.latitude == null || c.longitude == null || !Ve(c.latitude, c.longitude)) return null;
	let l = c.name ?? "", u = c.admin1 ?? "", d = (c.country_code || "US").toUpperCase();
	return {
		name: Je(l, u, d),
		city: l,
		region: u,
		country: d,
		postal: c.postcodes?.[0],
		abbr: Ye(l, d),
		lat: c.latitude,
		lon: c.longitude,
		timeZone: c.timezone,
		isPrecise: !0,
		isVpn: !1,
		org: "",
		source: "manual",
		confidence: "high",
		accuracyM: 2500,
		uncertain: !1
	};
}
async function it(e, t = {}) {
	if (e && e.lat != null && e.lon != null && Ve(e.lat, e.lon)) {
		let t = e.city || (e.name ? e.name.split(",")[0].trim() : ""), n = e.region || (e.name && e.name.includes(",") ? e.name.split(",")[1].trim() : ""), r = (e.country || "US").toUpperCase();
		return {
			name: e.name || Je(t, n, r),
			shortName: e.shortName,
			city: t,
			region: n,
			country: r,
			postal: e.postal,
			abbr: e.shortName || Ye(t, r),
			lat: e.lat,
			lon: e.lon,
			timeZone: e.timeZone,
			isPrecise: !0,
			isVpn: !1,
			org: "",
			source: "configured",
			confidence: "high"
		};
	}
	if (t.proxyUrl) {
		let e = await $e(t.proxyUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ action: "host_location" })
		}, t.timeoutMs ?? 5e3);
		if (e?.lat != null && e?.lon != null && Ve(e.lat, e.lon)) {
			let t = e.city ?? "", n = e.region ?? "", r = (e.country || "US").toUpperCase();
			return {
				name: e.name || Je(t, n, r),
				shortName: e.shortName,
				city: t,
				region: n,
				country: r,
				postal: e.postal,
				abbr: e.shortName || Ye(t, r),
				lat: e.lat,
				lon: e.lon,
				timeZone: e.timeZone,
				isPrecise: !0,
				isVpn: !1,
				org: "",
				source: "configured",
				confidence: "high"
			};
		}
	}
	if (e?.query) {
		let n = await rt(e.query, t);
		if (n) return {
			...n,
			name: e.name || n.name,
			shortName: e.shortName,
			abbr: e.shortName || n.abbr,
			source: "geocoded"
		};
	}
	return null;
}
// src/core/holidayDataset.ts
var at = {
	us_federal: "U.S. Federal",
	cultural_seasonal: "Cultural & Seasonal",
	world_religious: "World Religious & Cultural",
	international: "International & National"
}, ot = [
	{
		id: "newyear",
		name: "New Year's Day",
		shortLabel: "New Year",
		category: "us_federal",
		traditionOrRegion: "United States / Global",
		dateRule: "Jan 1",
		ruleType: "fixed",
		established: "1870",
		history: "Marks the start of the Gregorian calendar year. Rooted in ancient Roman celebrations of Janus, the two-faced god of beginnings and transitions; adopted by the U.S. as one of its first four federal holidays.",
		motif: "firework_burst",
		accent: "#fde68a",
		accentSoft: "rgba(253, 230, 138, 0.24)",
		glow: "rgba(248, 250, 252, 0.42)",
		sparkRgb: [
			"253,230,138",
			"248,250,252",
			"212,167,70"
		],
		fireworks: !0,
		wintryBoost: .28
	},
	{
		id: "mlk_day",
		name: "Martin Luther King Jr. Day",
		shortLabel: "MLK Day",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "3rd Monday of Jan",
		ruleType: "floating",
		established: "1983",
		history: "Honors civil rights leader Dr. Martin Luther King Jr. (born Jan 15, 1929). Signed into law by President Ronald Reagan in 1983 and first observed in 1986; designated a national Day of Service in 1994.",
		motif: "olive_dove",
		accent: "#fbbf24",
		accentSoft: "rgba(251, 191, 36, 0.22)",
		glow: "rgba(248, 250, 252, 0.34)",
		sparkRgb: [
			"251,191,36",
			"248,250,252",
			"96,165,250"
		]
	},
	{
		id: "inauguration_day",
		name: "Inauguration Day",
		shortLabel: "Inauguration",
		category: "us_federal",
		traditionOrRegion: "United States (D.C. Metro)",
		dateRule: "Jan 20 (every 4 years; Jan 21 if Sun)",
		ruleType: "quadrennial",
		established: "1937 (20th Amend.)",
		history: "Marks the swearing-in of the U.S. President and Vice President. Federal holiday only for employees in the Washington, D.C. metro area. Moves to Jan 21 if Jan 20 falls on a Sunday.",
		motif: "patriotic_star",
		accent: "#93c5fd",
		accentSoft: "rgba(147, 197, 253, 0.22)",
		glow: "rgba(226, 232, 240, 0.34)",
		sparkRgb: [
			"147,197,253",
			"248,250,252",
			"248,113,113"
		]
	},
	{
		id: "presidents_day",
		name: "Washington's Birthday (Presidents' Day)",
		shortLabel: "Presidents' Day",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "3rd Monday of Feb",
		ruleType: "floating",
		established: "1879",
		history: "Originally celebrated on Feb 22 to honor George Washington. Shifted to the 3rd Monday in February by the Uniform Monday Holiday Act of 1968; popularly observed as Presidents' Day to also honor Abraham Lincoln.",
		motif: "patriotic_star",
		accent: "#60a5fa",
		accentSoft: "rgba(96, 165, 250, 0.22)",
		glow: "rgba(248, 113, 113, 0.32)",
		sparkRgb: [
			"96,165,250",
			"248,250,252",
			"248,113,113"
		]
	},
	{
		id: "memorial_day",
		name: "Memorial Day",
		shortLabel: "Memorial Day",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "Last Monday of May",
		ruleType: "floating",
		established: "1968 (federal)",
		history: "Honors U.S. military personnel who died in active service. Originated as \"Decoration Day\" in 1868 after the Civil War to decorate soldiers' graves; expanded after WWI and moved to a Monday in 1971.",
		motif: "poppy_wreath",
		accent: "#f87171",
		accentSoft: "rgba(248, 113, 113, 0.22)",
		glow: "rgba(96, 165, 250, 0.34)",
		sparkRgb: [
			"248,113,113",
			"248,250,252",
			"96,165,250"
		]
	},
	{
		id: "juneteenth",
		name: "Juneteenth National Independence Day",
		shortLabel: "Juneteenth",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "June 19",
		ruleType: "fixed",
		established: "2021",
		history: "Commemorates June 19, 1865, when Union General Gordon Granger arrived in Galveston, Texas, announcing the emancipation of the last enslaved people in the Confederacy, two and a half years after the Emancipation Proclamation.",
		motif: "patriotic_star",
		accent: "#ef4444",
		accentSoft: "rgba(239, 68, 68, 0.24)",
		glow: "rgba(251, 191, 36, 0.36)",
		sparkRgb: [
			"239,68,68",
			"251,191,36",
			"34,197,94"
		]
	},
	{
		id: "july4",
		name: "Independence Day",
		shortLabel: "July 4th",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "July 4",
		ruleType: "fixed",
		established: "1870 / 1938",
		history: "Celebrates the Continental Congress's adoption of the Declaration of Independence on July 4, 1776, formally separating the 13 American colonies from Great Britain.",
		motif: "firework_burst",
		accent: "#60a5fa",
		accentSoft: "rgba(96, 165, 250, 0.24)",
		glow: "rgba(239, 68, 68, 0.36)",
		sparkRgb: [
			"96,165,250",
			"248,250,252",
			"248,113,113"
		],
		fireworks: !0
	},
	{
		id: "labor_day",
		name: "Labor Day",
		shortLabel: "Labor Day",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "1st Monday of Sep",
		ruleType: "floating",
		established: "1894",
		history: "Honors the American labor movement and workers' contributions. Signed into law by President Grover Cleveland in 1894 following the Pullman Strike and years of labor activism for the 8-hour workday.",
		motif: "patriotic_star",
		accent: "#38bdf8",
		accentSoft: "rgba(56, 189, 248, 0.22)",
		glow: "rgba(245, 158, 11, 0.34)",
		sparkRgb: [
			"56,189,248",
			"245,158,11",
			"248,250,252"
		]
	},
	{
		id: "columbus_indigenous_day",
		name: "Columbus Day / Indigenous Peoples' Day",
		shortLabel: "Indigenous Day",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "2nd Monday of Oct",
		ruleType: "floating",
		established: "1937 / 1968",
		history: "Federally commemorates Christopher Columbus's 1492 arrival in the Americas. Many U.S. states and cities now officially observe or co-observe it as Indigenous Peoples' Day to honor Native American heritage.",
		motif: "autumn_leaf",
		accent: "#f59e0b",
		accentSoft: "rgba(245, 158, 11, 0.22)",
		glow: "rgba(217, 119, 6, 0.34)",
		sparkRgb: [
			"245,158,11",
			"217,119,6",
			"253,230,138"
		]
	},
	{
		id: "veterans_day",
		name: "Veterans Day",
		shortLabel: "Veterans Day",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "Nov 11",
		ruleType: "fixed",
		established: "1938",
		history: "Honors all U.S. military veterans. Originated as Armistice Day to mark the end of WWI hostilities at the 11th hour of the 11th day of the 11th month in 1918; renamed Veterans Day in 1954 to include all wars.",
		motif: "poppy_wreath",
		accent: "#ef4444",
		accentSoft: "rgba(239, 68, 68, 0.22)",
		glow: "rgba(253, 230, 138, 0.34)",
		sparkRgb: [
			"239,68,68",
			"248,250,252",
			"59,130,246"
		]
	},
	{
		id: "thanksgiving",
		name: "Thanksgiving Day",
		shortLabel: "Thanksgiving",
		category: "us_federal",
		traditionOrRegion: "United States",
		dateRule: "4th Thursday of Nov",
		ruleType: "floating",
		established: "1870 / 1941",
		history: "Rooted in the 1621 Plymouth harvest feast shared by Pilgrims and the Wampanoag people. Proclaimed a national holiday by Abraham Lincoln in 1863; fixed to the 4th Thursday of November by Congress in 1941.",
		motif: "autumn_leaf",
		accent: "#f59e0b",
		accentSoft: "rgba(245, 158, 11, 0.24)",
		glow: "rgba(217, 119, 6, 0.38)",
		sparkRgb: [
			"245,158,11",
			"217,119,6",
			"253,230,138"
		]
	},
	{
		id: "christmas",
		name: "Christmas Day",
		shortLabel: "Christmas",
		category: "us_federal",
		traditionOrRegion: "United States / Christian / Cultural",
		dateRule: "Dec 25",
		ruleType: "fixed",
		established: "1870",
		history: "Commemorates the birth of Jesus Christ; also widely celebrated as a secular cultural holiday. Established as a federal holiday in 1870 alongside New Year's, Independence Day, and Thanksgiving.",
		motif: "tree_star",
		accent: "#e11d48",
		accentSoft: "rgba(52, 211, 153, 0.24)",
		glow: "rgba(251, 191, 36, 0.42)",
		sparkRgb: [
			"251,191,36",
			"52,211,153",
			"244,63,94"
		],
		wintryBoost: .42
	},
	{
		id: "groundhog_day",
		name: "Groundhog Day",
		shortLabel: "Groundhog",
		category: "cultural_seasonal",
		traditionOrRegion: "United States / Canada",
		dateRule: "Feb 2",
		ruleType: "fixed",
		history: "Derived from the Pennsylvania Dutch superstition rooted in Christian Candlemas: if a groundhog sees its shadow on Feb 2, six more weeks of winter follow.",
		motif: "sun_equinox",
		accent: "#d97706",
		accentSoft: "rgba(217, 119, 6, 0.22)",
		glow: "rgba(253, 230, 138, 0.34)",
		sparkRgb: [
			"217,119,6",
			"253,230,138",
			"186,230,253"
		]
	},
	{
		id: "valentine",
		name: "Valentine's Day",
		shortLabel: "Valentine's",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Cultural",
		dateRule: "Feb 14",
		ruleType: "fixed",
		history: "Originated as a Christian feast day honoring early martyr Saint Valentine; became associated with romantic love in 14th-century England through courtly love traditions (popularized by Geoffrey Chaucer).",
		motif: "heart",
		accent: "#fb7185",
		accentSoft: "rgba(251, 113, 133, 0.22)",
		glow: "rgba(253, 230, 138, 0.36)",
		sparkRgb: [
			"251,113,133",
			"244,114,182",
			"253,230,138"
		]
	},
	{
		id: "stpatricks",
		name: "St. Patrick's Day",
		shortLabel: "St. Patrick's",
		category: "cultural_seasonal",
		traditionOrRegion: "Ireland / Global",
		dateRule: "Mar 17",
		ruleType: "fixed",
		history: "Commemorates Saint Patrick, the 5th-century patron saint of Ireland who brought Christianity to the island. Evolved into a global celebration of Irish culture.",
		motif: "clover",
		accent: "#34d399",
		accentSoft: "rgba(52, 211, 153, 0.24)",
		glow: "rgba(212, 167, 70, 0.38)",
		sparkRgb: [
			"52,211,153",
			"16,185,129",
			"212,167,70"
		]
	},
	{
		id: "vernal_equinox",
		name: "Vernal (Spring) Equinox",
		shortLabel: "Spring Equinox",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Astronomical",
		dateRule: "Mar 19-21",
		ruleType: "astronomical",
		history: "Marks the moment the Sun crosses the celestial equator northward, resulting in nearly equal day and night. Celebrated globally as the start of spring.",
		motif: "sun_equinox",
		accent: "#fde047",
		accentSoft: "rgba(134, 239, 172, 0.22)",
		glow: "rgba(253, 224, 71, 0.36)",
		sparkRgb: [
			"253,224,71",
			"134,239,172",
			"249,168,212"
		]
	},
	{
		id: "april_fools",
		name: "April Fools' Day",
		shortLabel: "April Fools'",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Cultural",
		dateRule: "Apr 1",
		ruleType: "fixed",
		history: "Traditional day of practical jokes. Origins are debated, often linked to the 16th-century switch from the Julian to the Gregorian calendar in France, where those who still celebrated New Year's in late March/April were mocked.",
		motif: "crown_star",
		accent: "#a78bfa",
		accentSoft: "rgba(167, 139, 250, 0.24)",
		glow: "rgba(251, 191, 36, 0.36)",
		sparkRgb: [
			"167,139,250",
			"251,191,36",
			"56,189,248"
		]
	},
	{
		id: "earth_day",
		name: "Earth Day",
		shortLabel: "Earth Day",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Environmental",
		dateRule: "Apr 22",
		ruleType: "fixed",
		established: "1970",
		history: "Founded in 1970 by U.S. Senator Gaylord Nelson and activist Denis Hayes to promote environmental protection; led directly to the creation of the U.S. EPA.",
		motif: "earth_leaf",
		accent: "#22c55e",
		accentSoft: "rgba(34, 197, 94, 0.24)",
		glow: "rgba(56, 189, 248, 0.36)",
		sparkRgb: [
			"34,197,94",
			"56,189,248",
			"134,239,172"
		]
	},
	{
		id: "arbor_day",
		name: "Arbor Day",
		shortLabel: "Arbor Day",
		category: "cultural_seasonal",
		traditionOrRegion: "United States",
		dateRule: "Last Friday of Apr (US)",
		ruleType: "floating",
		established: "1872",
		history: "Founded in 1872 in Nebraska by J. Sterling Morton to encourage tree planting and reforestation.",
		motif: "earth_leaf",
		accent: "#10b981",
		accentSoft: "rgba(16, 185, 129, 0.22)",
		glow: "rgba(134, 239, 172, 0.34)",
		sparkRgb: [
			"16,185,129",
			"134,239,172",
			"253,230,138"
		]
	},
	{
		id: "cinco_de_mayo",
		name: "Cinco de Mayo",
		shortLabel: "Cinco de Mayo",
		category: "cultural_seasonal",
		traditionOrRegion: "Mexico / United States",
		dateRule: "May 5",
		ruleType: "fixed",
		history: "Commemorates the Mexican army's unexpected victory over the French Empire at the Battle of Puebla on May 5, 1862. Widely celebrated in the U.S. as a celebration of Mexican-American culture.",
		motif: "tricolor_spark",
		accent: "#22c55e",
		accentSoft: "rgba(34, 197, 94, 0.24)",
		glow: "rgba(239, 68, 68, 0.36)",
		sparkRgb: [
			"34,197,94",
			"248,250,252",
			"239,68,68"
		]
	},
	{
		id: "mothers_day",
		name: "Mother's Day",
		shortLabel: "Mother's Day",
		category: "cultural_seasonal",
		traditionOrRegion: "United States / Global",
		dateRule: "2nd Sunday of May",
		ruleType: "floating",
		established: "1908 / 1914",
		history: "Founded in 1908 by Anna Jarvis in Grafton, West Virginia, to honor her mother's peace activism; proclaimed a U.S. national observance by President Woodrow Wilson in 1914.",
		motif: "spring_blossom",
		accent: "#f472b6",
		accentSoft: "rgba(244, 114, 182, 0.24)",
		glow: "rgba(253, 230, 138, 0.36)",
		sparkRgb: [
			"244,114,182",
			"251,207,232",
			"253,230,138"
		]
	},
	{
		id: "flag_day",
		name: "Flag Day",
		shortLabel: "Flag Day",
		category: "cultural_seasonal",
		traditionOrRegion: "United States",
		dateRule: "June 14",
		ruleType: "fixed",
		history: "Commemorates the adoption of the United States flag on June 14, 1777, by resolution of the Second Continental Congress.",
		motif: "patriotic_star",
		accent: "#ef4444",
		accentSoft: "rgba(96, 165, 250, 0.22)",
		glow: "rgba(239, 68, 68, 0.34)",
		sparkRgb: [
			"96,165,250",
			"248,250,252",
			"239,68,68"
		]
	},
	{
		id: "fathers_day",
		name: "Father's Day",
		shortLabel: "Father's Day",
		category: "cultural_seasonal",
		traditionOrRegion: "United States / Global",
		dateRule: "3rd Sunday of June",
		ruleType: "floating",
		established: "1910 / 1972",
		history: "Founded in 1910 in Spokane, Washington, by Sonora Smart Dodd to honor her Civil War veteran father; made a permanent U.S. national observance by Richard Nixon in 1972.",
		motif: "crown_star",
		accent: "#38bdf8",
		accentSoft: "rgba(56, 189, 248, 0.22)",
		glow: "rgba(251, 191, 36, 0.34)",
		sparkRgb: [
			"56,189,248",
			"251,191,36",
			"226,232,240"
		]
	},
	{
		id: "summer_solstice",
		name: "Summer Solstice",
		shortLabel: "Summer Solstice",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Astronomical",
		dateRule: "June 20-22",
		ruleType: "astronomical",
		history: "The longest day of the year in the Northern Hemisphere. Historically celebrated by ancient cultures (e.g., Midsummer, Stonehenge gatherings).",
		motif: "solstice_rays",
		accent: "#facc15",
		accentSoft: "rgba(250, 204, 21, 0.26)",
		glow: "rgba(251, 146, 60, 0.42)",
		sparkRgb: [
			"250,204,21",
			"251,146,60",
			"254,240,138"
		]
	},
	{
		id: "autumnal_equinox",
		name: "Autumnal Equinox",
		shortLabel: "Autumn Equinox",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Astronomical",
		dateRule: "Sep 22-24",
		ruleType: "astronomical",
		history: "Marks the Sun crossing the celestial equator southward, signaling the astronomical start of autumn and harvest festivals worldwide.",
		motif: "autumn_leaf",
		accent: "#ea580c",
		accentSoft: "rgba(234, 88, 12, 0.24)",
		glow: "rgba(245, 158, 11, 0.38)",
		sparkRgb: [
			"234,88,12",
			"245,158,11",
			"253,230,138"
		]
	},
	{
		id: "halloween",
		name: "Halloween",
		shortLabel: "Halloween",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Cultural",
		dateRule: "Oct 31",
		ruleType: "fixed",
		history: "Evolved from the ancient Celtic festival of Samhain, marking the end of harvest and the start of winter when the boundary between the living and dead was believed to thin; later merged with Christian All Hallows' Eve.",
		motif: "pumpkin",
		accent: "#f97316",
		accentSoft: "rgba(167, 139, 250, 0.24)",
		glow: "rgba(249, 115, 22, 0.40)",
		sparkRgb: [
			"249,115,22",
			"167,139,250",
			"251,191,36"
		]
	},
	{
		id: "election_day",
		name: "Election Day (U.S.)",
		shortLabel: "Election Day",
		category: "cultural_seasonal",
		traditionOrRegion: "United States",
		dateRule: "1st Tuesday after 1st Monday of Nov",
		ruleType: "floating",
		established: "1845",
		history: "Established by Congress in 1845 to standardize federal elections; placed in November after harvest and on Tuesday to allow rural voters a day of travel after Sunday Sabbath.",
		motif: "patriotic_star",
		accent: "#60a5fa",
		accentSoft: "rgba(96, 165, 250, 0.24)",
		glow: "rgba(248, 113, 113, 0.34)",
		sparkRgb: [
			"96,165,250",
			"248,250,252",
			"248,113,113"
		]
	},
	{
		id: "black_friday",
		name: "Black Friday",
		shortLabel: "Black Friday",
		category: "cultural_seasonal",
		traditionOrRegion: "United States / Retail",
		dateRule: "Day after U.S. Thanksgiving",
		ruleType: "floating",
		history: "Marks the unofficial start of the Christmas shopping season. The term originated in Philadelphia in the 1950s to describe heavy post-Thanksgiving traffic and crowds.",
		motif: "crown_star",
		accent: "#fbbf24",
		accentSoft: "rgba(251, 191, 36, 0.22)",
		glow: "rgba(148, 163, 184, 0.34)",
		sparkRgb: [
			"251,191,36",
			"226,232,240",
			"245,158,11"
		]
	},
	{
		id: "winter_solstice",
		name: "Winter Solstice",
		shortLabel: "Winter Solstice",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Astronomical",
		dateRule: "Dec 21-22",
		ruleType: "astronomical",
		history: "The shortest day of the year in the Northern Hemisphere. Celebrated since antiquity (e.g., Yule, Saturnalia, Dongzhi) as the symbolic return of light.",
		motif: "solstice_rays",
		accent: "#7dd3fc",
		accentSoft: "rgba(125, 211, 252, 0.24)",
		glow: "rgba(253, 224, 71, 0.38)",
		sparkRgb: [
			"125,211,252",
			"253,224,71",
			"248,250,252"
		],
		wintryBoost: .25
	},
	{
		id: "christmas_eve",
		name: "Christmas Eve",
		shortLabel: "Christmas Eve",
		category: "cultural_seasonal",
		traditionOrRegion: "Global / Christian",
		dateRule: "Dec 24",
		ruleType: "fixed",
		history: "The evening before Christmas Day; the primary time for gift-giving and feasting in much of Europe and Latin America.",
		motif: "candle_flame",
		accent: "#fcd34d",
		accentSoft: "rgba(52, 211, 153, 0.22)",
		glow: "rgba(251, 191, 36, 0.40)",
		sparkRgb: [
			"252,211,77",
			"52,211,153",
			"244,63,94"
		],
		wintryBoost: .34
	},
	{
		id: "kwanzaa",
		name: "Kwanzaa",
		shortLabel: "Kwanzaa",
		category: "cultural_seasonal",
		traditionOrRegion: "United States / Pan-African",
		dateRule: "Dec 26 - Jan 1",
		ruleType: "fixed",
		established: "1966",
		history: "A seven-day Pan-African cultural festival created in 1966 by Dr. Maulana Karenga in the U.S. to celebrate African heritage, community, and seven core principles (Nguzo Saba).",
		motif: "kinara",
		accent: "#22c55e",
		accentSoft: "rgba(239, 68, 68, 0.22)",
		glow: "rgba(251, 191, 36, 0.38)",
		sparkRgb: [
			"239,68,68",
			"251,191,36",
			"34,197,94"
		]
	},
	{
		id: "new_years_eve",
		name: "New Year's Eve",
		shortLabel: "New Year's Eve",
		category: "cultural_seasonal",
		traditionOrRegion: "Global",
		dateRule: "Dec 31",
		ruleType: "fixed",
		history: "The final day of the Gregorian calendar year, celebrated worldwide with countdowns, fireworks, and cultural traditions like Scotland's Hogmanay and Japan's Omisoka.",
		motif: "firework_burst",
		accent: "#fde047",
		accentSoft: "rgba(253, 224, 71, 0.26)",
		glow: "rgba(56, 189, 248, 0.42)",
		sparkRgb: [
			"253,224,71",
			"248,250,252",
			"56,189,248"
		],
		fireworks: !0,
		wintryBoost: .24
	},
	{
		id: "lunar",
		name: "Lunar New Year (Spring Festival)",
		shortLabel: "Lunar New Year",
		category: "world_religious",
		traditionOrRegion: "East Asian / Cultural",
		dateRule: "New Moon between Jan 21 - Feb 20 (Lunisolar)",
		ruleType: "lunisolar",
		history: "Marks the beginning of the traditional lunisolar calendar year. Celebrated for over 3,500 years in China, Korea (Seollal), Vietnam (Tet), and across Asia with family reunions and symbolic renewal.",
		motif: "lantern",
		accent: "#ef4444",
		accentSoft: "rgba(239, 68, 68, 0.22)",
		glow: "rgba(251, 191, 36, 0.44)",
		sparkRgb: [
			"239,68,68",
			"251,191,36",
			"253,230,138"
		],
		fireworks: !0
	},
	{
		id: "epiphany",
		name: "Epiphany (Three Kings' Day)",
		shortLabel: "Epiphany",
		category: "world_religious",
		traditionOrRegion: "Christian",
		dateRule: "Jan 6",
		ruleType: "fixed",
		history: "Commemorates the visit of the Magi (Three Wise Men) to the infant Jesus and marks the end of the Twelve Days of Christmas.",
		motif: "crown_star",
		accent: "#fbbf24",
		accentSoft: "rgba(251, 191, 36, 0.24)",
		glow: "rgba(167, 139, 250, 0.36)",
		sparkRgb: [
			"251,191,36",
			"167,139,250",
			"248,250,252"
		]
	},
	{
		id: "orthodox_christmas",
		name: "Orthodox Christmas",
		shortLabel: "Orthodox Xmas",
		category: "world_religious",
		traditionOrRegion: "Eastern Orthodox",
		dateRule: "Jan 7 (Gregorian)",
		ruleType: "fixed",
		history: "Celebrates the birth of Jesus according to the Julian calendar, which currently falls 13 days behind the Gregorian calendar.",
		motif: "candle_flame",
		accent: "#f59e0b",
		accentSoft: "rgba(245, 158, 11, 0.24)",
		glow: "rgba(253, 230, 138, 0.38)",
		sparkRgb: [
			"245,158,11",
			"253,230,138",
			"248,250,252"
		],
		wintryBoost: .25
	},
	{
		id: "maha_shivaratri",
		name: "Maha Shivaratri",
		shortLabel: "Shivaratri",
		category: "world_religious",
		traditionOrRegion: "Hindu",
		dateRule: "14th night of Phalguna (Feb/Mar)",
		ruleType: "lunisolar",
		history: "\"The Great Night of Shiva,\" honoring Lord Shiva through fasting, night-long vigils, and meditation.",
		motif: "crescent_star",
		accent: "#818cf8",
		accentSoft: "rgba(129, 140, 248, 0.24)",
		glow: "rgba(56, 189, 248, 0.38)",
		sparkRgb: [
			"129,140,248",
			"56,189,248",
			"224,242,254"
		]
	},
	{
		id: "holi",
		name: "Holi",
		shortLabel: "Holi",
		category: "world_religious",
		traditionOrRegion: "Hindu",
		dateRule: "Full Moon of Phalguna (Feb/Mar)",
		ruleType: "lunisolar",
		history: "The Festival of Colors, celebrating the arrival of spring, the triumph of good over evil (the legend of Prahlada and Holika), and divine love.",
		motif: "holi_powder",
		accent: "#ec4899",
		accentSoft: "rgba(236, 72, 153, 0.26)",
		glow: "rgba(250, 204, 21, 0.40)",
		sparkRgb: [
			"236,72,153",
			"250,204,21",
			"34,211,238"
		]
	},
	{
		id: "nowruz",
		name: "Nowruz",
		shortLabel: "Nowruz",
		category: "world_religious",
		traditionOrRegion: "Persian / Zoroastrian",
		dateRule: "Vernal Equinox (Mar 20-21)",
		ruleType: "astronomical",
		history: "The Iranian New Year, celebrated for over 3,000 years across Western and Central Asia to mark spring and renewal.",
		motif: "sun_equinox",
		accent: "#10b981",
		accentSoft: "rgba(16, 185, 129, 0.24)",
		glow: "rgba(251, 191, 36, 0.40)",
		sparkRgb: [
			"16,185,129",
			"251,191,36",
			"244,114,182"
		]
	},
	{
		id: "good_friday",
		name: "Good Friday",
		shortLabel: "Good Friday",
		category: "world_religious",
		traditionOrRegion: "Christian",
		dateRule: "Friday before Easter",
		ruleType: "floating",
		history: "Commemorates the crucifixion and death of Jesus Christ at Calvary.",
		motif: "candle_flame",
		accent: "#a78bfa",
		accentSoft: "rgba(167, 139, 250, 0.22)",
		glow: "rgba(226, 232, 240, 0.30)",
		sparkRgb: [
			"167,139,250",
			"226,232,240",
			"251,191,36"
		]
	},
	{
		id: "easter",
		name: "Easter Sunday",
		shortLabel: "Easter",
		category: "world_religious",
		traditionOrRegion: "Christian",
		dateRule: "1st Sunday after 1st Full Moon on/after Mar 21",
		ruleType: "floating",
		history: "Celebrates the resurrection of Jesus Christ; the foundational holiday of Christianity. Orthodox Easter uses the Julian calendar calculation.",
		motif: "spring_blossom",
		accent: "#f9a8d4",
		accentSoft: "rgba(249, 168, 212, 0.24)",
		glow: "rgba(253, 224, 71, 0.38)",
		sparkRgb: [
			"249,168,212",
			"253,224,71",
			"134,239,172"
		]
	},
	{
		id: "passover",
		name: "Passover (Pesach)",
		shortLabel: "Passover",
		category: "world_religious",
		traditionOrRegion: "Jewish",
		dateRule: "15-22 Nisan (Mar/Apr, Hebrew)",
		ruleType: "hebrew",
		history: "Eight-day festival commemorating the Israelites' liberation from slavery in ancient Egypt, as recounted in the Book of Exodus.",
		motif: "candle_flame",
		accent: "#38bdf8",
		accentSoft: "rgba(56, 189, 248, 0.22)",
		glow: "rgba(253, 230, 138, 0.36)",
		sparkRgb: [
			"56,189,248",
			"253,230,138",
			"248,250,252"
		]
	},
	{
		id: "vesak",
		name: "Vesak (Buddha Day)",
		shortLabel: "Vesak",
		category: "world_religious",
		traditionOrRegion: "Buddhist",
		dateRule: "Full Moon of Vesakha (Apr/May)",
		ruleType: "lunisolar",
		history: "Commemorates the birth, enlightenment (Nirvana), and passing (Parinirvana) of Gautama Buddha.",
		motif: "lotus_blossom",
		accent: "#fbbf24",
		accentSoft: "rgba(251, 191, 36, 0.24)",
		glow: "rgba(249, 168, 212, 0.36)",
		sparkRgb: [
			"251,191,36",
			"249,168,212",
			"254,243,199"
		]
	},
	{
		id: "ramadan",
		name: "Ramadan",
		shortLabel: "Ramadan",
		category: "world_religious",
		traditionOrRegion: "Islamic",
		dateRule: "9th month of Hijri calendar (Lunar, shifts ~11 days/yr)",
		ruleType: "lunar",
		history: "The holiest month in Islam, marking the first revelation of the Quran to the Prophet Muhammad. Observed with daily fasting from dawn to sunset.",
		motif: "crescent_star",
		accent: "#fbbf24",
		accentSoft: "rgba(16, 185, 129, 0.22)",
		glow: "rgba(251, 191, 36, 0.38)",
		sparkRgb: [
			"251,191,36",
			"16,185,129",
			"253,230,138"
		]
	},
	{
		id: "eid_al_fitr",
		name: "Eid al-Fitr",
		shortLabel: "Eid al-Fitr",
		category: "world_religious",
		traditionOrRegion: "Islamic",
		dateRule: "1 Shawwal (Lunar)",
		ruleType: "lunar",
		history: "\"Festival of Breaking the Fast,\" celebrating the end of Ramadan with communal prayers, charity (Zakat al-Fitr), and feasting.",
		motif: "crescent_star",
		accent: "#34d399",
		accentSoft: "rgba(52, 211, 153, 0.24)",
		glow: "rgba(251, 191, 36, 0.42)",
		sparkRgb: [
			"52,211,153",
			"251,191,36",
			"254,243,199"
		]
	},
	{
		id: "eid_al_adha",
		name: "Eid al-Adha",
		shortLabel: "Eid al-Adha",
		category: "world_religious",
		traditionOrRegion: "Islamic",
		dateRule: "10 Dhu al-Hijjah (Lunar)",
		ruleType: "lunar",
		history: "\"Festival of Sacrifice,\" honoring Prophet Ibrahim's willingness to sacrifice his son in obedience to God; coincides with the conclusion of the Hajj pilgrimage.",
		motif: "crescent_star",
		accent: "#10b981",
		accentSoft: "rgba(16, 185, 129, 0.24)",
		glow: "rgba(253, 230, 138, 0.38)",
		sparkRgb: [
			"16,185,129",
			"253,230,138",
			"224,242,254"
		]
	},
	{
		id: "rosh_hashanah",
		name: "Rosh Hashanah",
		shortLabel: "Rosh Hashanah",
		category: "world_religious",
		traditionOrRegion: "Jewish",
		dateRule: "1-2 Tishrei (Sep/Oct, Hebrew)",
		ruleType: "hebrew",
		history: "The Jewish New Year, marking the beginning of the High Holy Days and a ten-day period of reflection and repentance.",
		motif: "crown_star",
		accent: "#fbbf24",
		accentSoft: "rgba(56, 189, 248, 0.22)",
		glow: "rgba(251, 191, 36, 0.38)",
		sparkRgb: [
			"251,191,36",
			"56,189,248",
			"248,250,252"
		]
	},
	{
		id: "yom_kippur",
		name: "Yom Kippur",
		shortLabel: "Yom Kippur",
		category: "world_religious",
		traditionOrRegion: "Jewish",
		dateRule: "10 Tishrei (Sep/Oct, Hebrew)",
		ruleType: "hebrew",
		history: "The Day of Atonement; the holiest day in Judaism, observed with a 25-hour fast and intensive prayer.",
		motif: "candle_flame",
		accent: "#e0f2fe",
		accentSoft: "rgba(224, 242, 254, 0.22)",
		glow: "rgba(253, 230, 138, 0.34)",
		sparkRgb: [
			"224,242,254",
			"253,230,138",
			"248,250,252"
		]
	},
	{
		id: "diwali",
		name: "Diwali (Deepavali)",
		shortLabel: "Diwali",
		category: "world_religious",
		traditionOrRegion: "Hindu / Sikh / Jain",
		dateRule: "New Moon of Kartika (Oct/Nov)",
		ruleType: "lunisolar",
		history: "The five-day Festival of Lights, symbolizing the victory of light over darkness and knowledge over ignorance (associated with Lord Rama's return to Ayodhya and Goddess Lakshmi).",
		motif: "diya_lamp",
		accent: "#f59e0b",
		accentSoft: "rgba(245, 158, 11, 0.28)",
		glow: "rgba(251, 191, 36, 0.46)",
		sparkRgb: [
			"245,158,11",
			"251,191,36",
			"249,115,22"
		],
		fireworks: !0
	},
	{
		id: "dia_de_los_muertos",
		name: "Dia de los Muertos",
		shortLabel: "Dia Muertos",
		category: "world_religious",
		traditionOrRegion: "Mexican / Cultural",
		dateRule: "Nov 1-2",
		ruleType: "fixed",
		history: "Blends indigenous Mesoamerican rituals honoring ancestors with Catholic All Saints' and All Souls' Days; families build ofrendas (altars) to welcome departed loved ones.",
		motif: "marigold_petal",
		accent: "#f97316",
		accentSoft: "rgba(249, 115, 22, 0.24)",
		glow: "rgba(168, 85, 247, 0.38)",
		sparkRgb: [
			"249,115,22",
			"168,85,247",
			"250,204,21"
		]
	},
	{
		id: "hanukkah",
		name: "Hanukkah (Chanukah)",
		shortLabel: "Hanukkah",
		category: "world_religious",
		traditionOrRegion: "Jewish",
		dateRule: "25 Kislev - 2 Tevet (Nov/Dec, Hebrew)",
		ruleType: "hebrew",
		history: "Eight-day Festival of Lights commemorating the 2nd-century BCE Maccabean Revolt and the rededication of the Second Temple in Jerusalem.",
		motif: "menorah",
		accent: "#38bdf8",
		accentSoft: "rgba(56, 189, 248, 0.24)",
		glow: "rgba(251, 191, 36, 0.40)",
		sparkRgb: [
			"56,189,248",
			"224,242,254",
			"251,191,36"
		],
		wintryBoost: .32
	},
	{
		id: "australia_day",
		name: "Australia Day",
		shortLabel: "Australia Day",
		category: "international",
		traditionOrRegion: "Australia",
		dateRule: "Jan 26",
		ruleType: "fixed",
		history: "Marks the 1788 arrival of the First Fleet at Port Jackson, New South Wales.",
		motif: "patriotic_star",
		accent: "#38bdf8",
		accentSoft: "rgba(56, 189, 248, 0.22)",
		glow: "rgba(251, 191, 36, 0.34)",
		sparkRgb: [
			"56,189,248",
			"251,191,36",
			"248,250,252"
		]
	},
	{
		id: "intl_womens_day",
		name: "International Women's Day",
		shortLabel: "Women's Day",
		category: "international",
		traditionOrRegion: "Global (UN)",
		dateRule: "Mar 8",
		ruleType: "fixed",
		established: "1975 (UN)",
		history: "Grew out of early 20th-century labor and women's suffrage movements in North America and Europe; formally adopted by the UN in 1975.",
		motif: "spring_blossom",
		accent: "#a855f7",
		accentSoft: "rgba(168, 85, 247, 0.24)",
		glow: "rgba(244, 114, 182, 0.38)",
		sparkRgb: [
			"168,85,247",
			"244,114,182",
			"248,250,252"
		]
	},
	{
		id: "anzac_day",
		name: "Anzac Day",
		shortLabel: "Anzac Day",
		category: "international",
		traditionOrRegion: "Australia & New Zealand",
		dateRule: "Apr 25",
		ruleType: "fixed",
		history: "Commemorates the 1915 landing of the Australian and New Zealand Army Corps at Gallipoli during WWI; honors all who served in wars.",
		motif: "poppy_wreath",
		accent: "#ef4444",
		accentSoft: "rgba(239, 68, 68, 0.22)",
		glow: "rgba(253, 230, 138, 0.32)",
		sparkRgb: [
			"239,68,68",
			"253,230,138",
			"148,163,184"
		]
	},
	{
		id: "may_day",
		name: "International Workers' Day (May Day)",
		shortLabel: "May Day",
		category: "international",
		traditionOrRegion: "Global (80+ countries)",
		dateRule: "May 1",
		ruleType: "fixed",
		history: "Commemorates the 1886 Haymarket affair in Chicago and the global struggle for the 8-hour workday; also overlaps with ancient European spring festivals.",
		motif: "spring_blossom",
		accent: "#f43f5e",
		accentSoft: "rgba(244, 63, 94, 0.22)",
		glow: "rgba(253, 224, 71, 0.34)",
		sparkRgb: [
			"244,63,94",
			"134,239,172",
			"253,224,71"
		]
	},
	{
		id: "canada_day",
		name: "Canada Day",
		shortLabel: "Canada Day",
		category: "international",
		traditionOrRegion: "Canada",
		dateRule: "July 1",
		ruleType: "fixed",
		established: "1867",
		history: "Celebrates the 1867 enactment of the Constitution Act, which united three British colonies into the Dominion of Canada.",
		motif: "maple_leaf",
		accent: "#ef4444",
		accentSoft: "rgba(239, 68, 68, 0.24)",
		glow: "rgba(248, 250, 252, 0.38)",
		sparkRgb: [
			"239,68,68",
			"248,250,252",
			"252,165,165"
		],
		fireworks: !0
	},
	{
		id: "bastille_day",
		name: "Bastille Day",
		shortLabel: "Bastille Day",
		category: "international",
		traditionOrRegion: "France",
		dateRule: "July 14",
		ruleType: "fixed",
		history: "Commemorates the Storming of the Bastille prison on July 14, 1789, a turning point of the French Revolution.",
		motif: "tricolor_spark",
		accent: "#3b82f6",
		accentSoft: "rgba(59, 130, 246, 0.24)",
		glow: "rgba(239, 68, 68, 0.38)",
		sparkRgb: [
			"59,130,246",
			"248,250,252",
			"239,68,68"
		],
		fireworks: !0
	},
	{
		id: "guy_fawkes_night",
		name: "Guy Fawkes Night (Bonfire Night)",
		shortLabel: "Bonfire Night",
		category: "international",
		traditionOrRegion: "United Kingdom",
		dateRule: "Nov 5",
		ruleType: "fixed",
		history: "Marks the failure of the 1605 Gunpowder Plot, in which Catholic conspirators attempted to blow up the House of Lords and King James I.",
		motif: "bonfire_ember",
		accent: "#f97316",
		accentSoft: "rgba(249, 115, 22, 0.26)",
		glow: "rgba(251, 191, 36, 0.42)",
		sparkRgb: [
			"249,115,22",
			"251,191,36",
			"239,68,68"
		],
		fireworks: !0
	},
	{
		id: "remembrance_day",
		name: "Remembrance Day",
		shortLabel: "Remembrance",
		category: "international",
		traditionOrRegion: "Commonwealth",
		dateRule: "Nov 11",
		ruleType: "fixed",
		history: "Honors armed forces members who died in the line of duty since WWI; shares its Armistice Day origin with U.S. Veterans Day.",
		motif: "poppy_wreath",
		accent: "#dc2626",
		accentSoft: "rgba(220, 38, 38, 0.22)",
		glow: "rgba(248, 250, 252, 0.32)",
		sparkRgb: [
			"220,38,38",
			"248,250,252",
			"148,163,184"
		]
	},
	{
		id: "human_rights_day",
		name: "Human Rights Day",
		shortLabel: "Human Rights",
		category: "international",
		traditionOrRegion: "Global (UN)",
		dateRule: "Dec 10",
		ruleType: "fixed",
		established: "1948",
		history: "Marks the 1948 adoption of the Universal Declaration of Human Rights by the United Nations General Assembly.",
		motif: "olive_dove",
		accent: "#38bdf8",
		accentSoft: "rgba(56, 189, 248, 0.22)",
		glow: "rgba(248, 250, 252, 0.34)",
		sparkRgb: [
			"56,189,248",
			"248,250,252",
			"253,230,138"
		]
	},
	{
		id: "boxing_day",
		name: "Boxing Day",
		shortLabel: "Boxing Day",
		category: "international",
		traditionOrRegion: "UK / Commonwealth",
		dateRule: "Dec 26",
		ruleType: "fixed",
		history: "Originated in the UK as a day when employers and the wealthy gave \"Christmas boxes\" of money, food, or gifts to servants and the poor.",
		motif: "tree_star",
		accent: "#34d399",
		accentSoft: "rgba(52, 211, 153, 0.22)",
		glow: "rgba(225, 29, 72, 0.34)",
		sparkRgb: [
			"52,211,153",
			"225,29,72",
			"253,230,138"
		]
	}
], st = Object.fromEntries(ot.map((e) => [e.id, e]));
function ct(e, t, n) {
	return Math.floor(Date.UTC(e, t - 1, n) / 864e5);
}
function lt(e) {
	let t = /* @__PURE__ */ new Date(e * 864e5);
	return {
		year: t.getUTCFullYear(),
		month: t.getUTCMonth() + 1,
		day: t.getUTCDate()
	};
}
function ut(e, t) {
	return lt(ct(e.year, e.month, e.day) + t);
}
function dt(e, t, n, r) {
	return {
		year: e,
		month: t,
		day: 1 + (n - new Date(Date.UTC(e, t - 1, 1)).getUTCDay() + 7) % 7 + (r - 1) * 7
	};
}
function ft(e, t, n) {
	let r = new Date(Date.UTC(e, t, 0)).getUTCDate();
	return {
		year: e,
		month: t,
		day: r - (new Date(Date.UTC(e, t - 1, r)).getUTCDay() - n + 7) % 7
	};
}
function pt(e) {
	let t = e % 19, n = Math.floor(e / 100), r = e % 100, i = Math.floor(n / 4), a = n % 4, o = Math.floor((n + 8) / 25), s = Math.floor((n - o + 1) / 3), c = (19 * t + n - i - s + 15) % 30, l = Math.floor(r / 4), u = r % 4, d = (32 + 2 * a + 2 * l - c - u) % 7, f = Math.floor((t + 11 * c + 22 * d) / 451);
	return {
		year: e,
		month: Math.floor((c + d - 7 * f + 114) / 31),
		day: (c + d - 7 * f + 114) % 31 + 1
	};
}
function mt(e) {
	return ut(pt(e), -2);
}
function ht(e) {
	return e < 1937 || (e - 1937) % 4 != 0 ? null : {
		year: e,
		month: 1,
		day: new Date(Date.UTC(e, 0, 20)).getUTCDay() === 0 ? 21 : 20
	};
}
function gt(e) {
	let t = Math.floor(e + .5), n = Math.floor((t - 1867216.25) / 36524.25), r = t + 1 + n - Math.floor(n / 4) + 1524, i = Math.floor((r - 122.1) / 365.25), a = Math.floor(365.25 * i), o = Math.floor((r - a) / 30.6001), s = r - a - Math.floor(30.6001 * o), c = o < 14 ? o - 1 : o - 13;
	return {
		year: c > 2 ? i - 4716 : i - 4715,
		month: c,
		day: s
	};
}
function _t(e) {
	let t = (e - 2e3) / 1e3, n = t * t, r = n * t, i = r * t, a = 2451623.80984 + 365242.37404 * t + .05169 * n - .00411 * r - 57e-5 * i, o = 2451716.56767 + 365241.62603 * t + .00325 * n + .00888 * r - 3e-4 * i, s = 2451810.21715 + 365242.01767 * t - .11575 * n + .00337 * r + 78e-5 * i, c = 2451900.05952 + 365242.74049 * t - .06223 * n - .00823 * r + 32e-5 * i;
	return {
		vernalEquinox: gt(a),
		summerSolstice: gt(o),
		autumnalEquinox: gt(s),
		winterSolstice: gt(c)
	};
}
var vt = {
	2024: [12, 25],
	2025: [12, 14],
	2026: [12, 4],
	2027: [12, 24],
	2028: [12, 12],
	2029: [12, 1],
	2030: [12, 20],
	2031: [12, 9],
	2032: [11, 27],
	2033: [12, 16],
	2034: [12, 6],
	2035: [12, 25]
}, yt = {
	2024: [2, 10],
	2025: [1, 29],
	2026: [2, 17],
	2027: [2, 6],
	2028: [1, 26],
	2029: [2, 13],
	2030: [2, 3],
	2031: [1, 23],
	2032: [2, 11],
	2033: [1, 31],
	2034: [2, 19],
	2035: [2, 8]
}, bt = {
	2024: [4, 23],
	2025: [4, 13],
	2026: [4, 2],
	2027: [4, 22],
	2028: [4, 11],
	2029: [3, 31],
	2030: [4, 18],
	2031: [4, 8],
	2032: [3, 27],
	2033: [4, 14],
	2034: [4, 4],
	2035: [4, 24]
}, xt = {
	2024: [10, 3],
	2025: [9, 23],
	2026: [9, 12],
	2027: [10, 2],
	2028: [9, 21],
	2029: [9, 10],
	2030: [9, 28],
	2031: [9, 18],
	2032: [9, 6],
	2033: [9, 24],
	2034: [9, 14],
	2035: [10, 4]
}, St = {
	2024: [3, 11],
	2025: [3, 1],
	2026: [2, 18],
	2027: [2, 8],
	2028: [1, 28],
	2029: [1, 16],
	2030: [1, 5],
	2031: [12, 15],
	2032: [12, 4],
	2033: [11, 23],
	2034: [11, 12],
	2035: [11, 2]
}, Ct = {
	2024: [4, 10],
	2025: [3, 30],
	2026: [3, 20],
	2027: [3, 9],
	2028: [2, 26],
	2029: [2, 14],
	2030: [2, 4],
	2031: [1, 24],
	2032: [1, 14],
	2033: [1, 2],
	2034: [12, 12],
	2035: [12, 1]
}, wt = {
	2024: [6, 16],
	2025: [6, 6],
	2026: [5, 27],
	2027: [5, 16],
	2028: [5, 5],
	2029: [4, 24],
	2030: [4, 13],
	2031: [4, 2],
	2032: [3, 22],
	2033: [3, 12],
	2034: [3, 1],
	2035: [2, 18]
}, Tt = {
	2024: [3, 8],
	2025: [2, 26],
	2026: [2, 15],
	2027: [3, 6],
	2028: [2, 23],
	2029: [2, 11],
	2030: [3, 2],
	2031: [2, 20],
	2032: [3, 10],
	2033: [2, 27],
	2034: [2, 16],
	2035: [3, 7]
}, Et = {
	2024: [3, 25],
	2025: [3, 14],
	2026: [3, 4],
	2027: [3, 22],
	2028: [3, 11],
	2029: [3, 1],
	2030: [3, 20],
	2031: [3, 9],
	2032: [3, 27],
	2033: [3, 16],
	2034: [3, 5],
	2035: [3, 24]
}, Dt = {
	2024: [5, 23],
	2025: [5, 12],
	2026: [5, 1],
	2027: [5, 20],
	2028: [5, 9],
	2029: [5, 27],
	2030: [5, 17],
	2031: [5, 6],
	2032: [5, 24],
	2033: [5, 14],
	2034: [5, 3],
	2035: [5, 22]
}, Ot = {
	2024: [11, 1],
	2025: [10, 20],
	2026: [11, 8],
	2027: [10, 29],
	2028: [10, 17],
	2029: [11, 5],
	2030: [10, 26],
	2031: [11, 14],
	2032: [11, 2],
	2033: [10, 22],
	2034: [11, 10],
	2035: [10, 30]
};
function kt(e, t, n, r, i) {
	try {
		let a = new Intl.DateTimeFormat(t, {
			timeZone: "UTC",
			month: "long",
			day: "numeric"
		}), o = ct(e, i, 15);
		for (let t = -40; t <= 45; t++) {
			let i = lt(o + t);
			if (i.year !== e) continue;
			let s = a.formatToParts(new Date(Date.UTC(i.year, i.month - 1, i.day, 12))), c = s.find((e) => e.type === "month")?.value ?? "", l = Number(s.find((e) => e.type === "day")?.value ?? "0");
			if (n(c.toLowerCase()) && l === r) return i;
		}
	} catch {}
	return null;
}
function At(e, t) {
	let n = st[e];
	if (!n) return null;
	let r = (e, r) => ({
		holiday: n,
		start: {
			year: t,
			month: e,
			day: r
		},
		end: {
			year: t,
			month: e,
			day: r
		}
	}), i = (e, t = 1) => ({
		holiday: n,
		start: e,
		end: t > 1 ? ut(e, t - 1) : e
	});
	switch (e) {
		case "newyear": return r(1, 1);
		case "mlk_day": return i(dt(t, 1, 1, 3));
		case "inauguration_day": {
			let e = ht(t);
			return e ? i(e) : null;
		}
		case "presidents_day": return i(dt(t, 2, 1, 3));
		case "memorial_day": return i(ft(t, 5, 1));
		case "juneteenth": return r(6, 19);
		case "july4": return r(7, 4);
		case "labor_day": return i(dt(t, 9, 1, 1));
		case "columbus_indigenous_day": return i(dt(t, 10, 1, 2));
		case "veterans_day": return r(11, 11);
		case "thanksgiving": return i(dt(t, 11, 4, 4));
		case "christmas": return r(12, 25);
		case "groundhog_day": return r(2, 2);
		case "valentine": return r(2, 14);
		case "stpatricks": return r(3, 17);
		case "vernal_equinox": return i(_t(t).vernalEquinox);
		case "april_fools": return r(4, 1);
		case "earth_day": return r(4, 22);
		case "arbor_day": return i(ft(t, 4, 5));
		case "cinco_de_mayo": return r(5, 5);
		case "mothers_day": return i(dt(t, 5, 0, 2));
		case "flag_day": return r(6, 14);
		case "fathers_day": return i(dt(t, 6, 0, 3));
		case "summer_solstice": return i(_t(t).summerSolstice);
		case "autumnal_equinox": return i(_t(t).autumnalEquinox);
		case "halloween": return r(10, 31);
		case "election_day": return i(ut(dt(t, 11, 1, 1), 1));
		case "black_friday": return i(ut(dt(t, 11, 4, 4), 1));
		case "winter_solstice": return i(_t(t).winterSolstice);
		case "christmas_eve": return r(12, 24);
		case "kwanzaa": return {
			holiday: n,
			start: {
				year: t,
				month: 12,
				day: 26
			},
			end: {
				year: t + 1,
				month: 1,
				day: 1
			}
		};
		case "new_years_eve": return r(12, 31);
		case "lunar": {
			let e = yt[t];
			return e ? r(e[0], e[1]) : {
				holiday: n,
				start: {
					year: t,
					month: 2,
					day: 1
				},
				end: {
					year: t,
					month: 2,
					day: 1
				}
			};
		}
		case "epiphany": return r(1, 6);
		case "orthodox_christmas": return r(1, 7);
		case "maha_shivaratri": {
			let e = Tt[t];
			return e ? r(e[0], e[1]) : r(2, 25);
		}
		case "holi": {
			let e = Et[t];
			return e ? r(e[0], e[1]) : r(3, 14);
		}
		case "nowruz": return i(_t(t).vernalEquinox);
		case "good_friday": return i(mt(t));
		case "easter": return i(pt(t));
		case "passover": {
			let e = bt[t];
			if (e) return i({
				year: t,
				month: e[0],
				day: e[1]
			}, 8);
			let n = kt(t, "en-US-u-ca-hebrew", (e) => e.includes("nisan"), 15, 4);
			return n ? i(n, 8) : null;
		}
		case "vesak": {
			let e = Dt[t];
			return e ? r(e[0], e[1]) : r(5, 15);
		}
		case "ramadan": {
			let e = St[t];
			if (e) return i({
				year: t,
				month: e[0],
				day: e[1]
			}, 29);
			let n = kt(t, "en-US-u-ca-islamic-umalqura", (e) => e.includes("ramadan"), 1, 3);
			return n ? i(n, 29) : null;
		}
		case "eid_al_fitr": {
			let e = Ct[t];
			if (e) return r(e[0], e[1]);
			let n = kt(t, "en-US-u-ca-islamic-umalqura", (e) => e.includes("shawwal"), 1, 4);
			return n ? i(n) : null;
		}
		case "eid_al_adha": {
			let e = wt[t];
			if (e) return r(e[0], e[1]);
			let n = kt(t, "en-US-u-ca-islamic-umalqura", (e) => e.includes("hijjah"), 10, 6);
			return n ? i(n) : null;
		}
		case "rosh_hashanah": {
			let e = xt[t];
			if (e) return i({
				year: t,
				month: e[0],
				day: e[1]
			}, 2);
			let n = kt(t, "en-US-u-ca-hebrew", (e) => e.includes("tish"), 1, 9);
			return n ? i(n, 2) : null;
		}
		case "yom_kippur": {
			let e = xt[t];
			if (e) return i(ut({
				year: t,
				month: e[0],
				day: e[1]
			}, 9));
			let n = kt(t, "en-US-u-ca-hebrew", (e) => e.includes("tish"), 10, 10);
			return n ? i(n) : null;
		}
		case "diwali": {
			let e = Ot[t];
			return e ? i({
				year: t,
				month: e[0],
				day: e[1]
			}, 5) : r(11, 1);
		}
		case "dia_de_los_muertos": return {
			holiday: n,
			start: {
				year: t,
				month: 11,
				day: 1
			},
			end: {
				year: t,
				month: 11,
				day: 2
			}
		};
		case "hanukkah": {
			let e = vt[t];
			if (e) return i({
				year: t,
				month: e[0],
				day: e[1]
			}, 9);
			let n = kt(t, "en-US-u-ca-hebrew", (e) => e.includes("kislev"), 25, 12);
			return n ? i(ut(n, -1), 9) : null;
		}
		case "australia_day": return r(1, 26);
		case "intl_womens_day": return r(3, 8);
		case "anzac_day": return r(4, 25);
		case "may_day": return r(5, 1);
		case "canada_day": return r(7, 1);
		case "bastille_day": return r(7, 14);
		case "guy_fawkes_night": return r(11, 5);
		case "remembrance_day": return r(11, 11);
		case "human_rights_day": return r(12, 10);
		case "boxing_day": return r(12, 26);
	}
}
function jt(e, t) {
	let n = [];
	for (let r of ot) {
		if (t && t.length > 0 && !t.includes(r.category)) continue;
		let i = At(r.id, e);
		i && n.push(i);
	}
	return n;
}
// src/core/specialEvents.ts
var Mt = [
	"ephemeral",
	"pill",
	"both",
	"off"
];
function Nt(e) {
	return e === "ephemeral" || e === "pill" || e === "both" || e === "off";
}
var V = ot.map((e) => ({
	id: e.id,
	label: e.shortLabel,
	category: e.category
})), Pt = /* @__PURE__ */ new Map();
function Ft(e) {
	let t = Pt.get(e);
	return t || (t = new Intl.DateTimeFormat("en-US", {
		timeZone: e,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		hour12: !1
	}), Pt.set(e, t)), t;
}
function It(e, t = "America/New_York") {
	let n = Ft(t).formatToParts(e), r = e.getFullYear(), i = e.getMonth() + 1, a = e.getDate(), o = e.getHours();
	for (let e of n) e.type === "year" ? r = Number(e.value) : e.type === "month" ? i = Number(e.value) : e.type === "day" ? a = Number(e.value) : e.type === "hour" && (o = Number(e.value) % 24);
	return {
		year: r,
		month: i,
		day: a,
		hour: o
	};
}
function Lt(e) {
	for (let t of [e.year, e.year - 1]) {
		let n = vt[t];
		if (!n) continue;
		let r = ct(e.year, e.month, e.day) - ct(t, n[0], n[1]);
		if (!(r < 0 || r > 8)) return r === 0 ? e.hour >= 16 ? 1 : null : r === 8 ? e.hour < 18 ? 8 : null : e.hour >= 16 ? r + 1 : r;
	}
	return null;
}
function Rt(e, t, n) {
	let r = st[e], i = (e) => Math.max(1, Math.min(8, Math.round(e)));
	if (e === "hanukkah") {
		let e = n != null && Number.isFinite(n) ? i(n) : Lt(t) ?? 4;
		return {
			id: "hanukkah",
			label: `Hanukkah · Night ${e}`,
			shortLabel: `Night ${e}`,
			category: r.category,
			motif: r.motif,
			night: e,
			accent: r.accent,
			accentSoft: r.accentSoft,
			glow: r.glow,
			sparkRgb: r.sparkRgb,
			wintryBoost: r.wintryBoost,
			dateRule: r.dateRule,
			established: r.established,
			history: r.history
		};
	}
	let a = r.name, o = r.shortLabel;
	if (e === "christmas") {
		let e = t.month === 12 && (t.day === 24 || t.day === 25);
		a = e ? "Merry Christmas" : "Holiday Season", o = e ? "Christmas" : "Holidays";
	} else e === "newyear" && (a = t.month === 12 && t.day === 31 ? "New Year's Eve" : "Happy New Year");
	return {
		id: e,
		label: a,
		shortLabel: o,
		category: r.category,
		motif: r.motif,
		accent: r.accent,
		accentSoft: r.accentSoft,
		glow: r.glow,
		sparkRgb: r.sparkRgb,
		fireworks: r.fireworks,
		wintryBoost: r.wintryBoost,
		dateRule: r.dateRule,
		established: r.established,
		history: r.history
	};
}
function zt(e) {
	return typeof e == "string" && e in st;
}
function Bt(e) {
	if (!e) return null;
	let t = e.toLowerCase().trim();
	if (!t) return null;
	if (t === "none" || t === "off") return "none";
	if (t === "auto") return "auto";
	let n = [];
	for (let e of t.split(",")) {
		let t = e.trim();
		zt(t) && !n.includes(t) && n.push(t);
	}
	return n.length > 0 ? n : null;
}
function Vt(e, t, n, r = "America/New_York", i) {
	if (t === "none") return [];
	let a = It(e, r);
	if (Array.isArray(t)) {
		let e = [];
		for (let n of t) zt(n) && !e.includes(n) && e.push(n);
		if (e.length > 0) return e.map((e) => Rt(e, a, n));
	} else if (t && t !== "auto") {
		let e = Bt(t);
		if (Array.isArray(e) && e.length > 0) return e.map((e) => Rt(e, a, n));
	}
	let o = ct(a.year, a.month, a.day), s = [], c = i?.categories, l = (e, t) => {
		let n = st[e];
		n && (c && c.length > 0 && !c.includes(n.category) || s.some((t) => t.id === e) || s.push(Rt(e, a, t)));
	}, u = Lt(a);
	u !== null && l("hanukkah", u), a.month === 12 && a.day >= 13 && a.day <= 26 && l("christmas");
	for (let e of [a.year, a.year - 1]) {
		let t = jt(e, c);
		for (let e of t) {
			let t = e.holiday.id;
			if (t === "hanukkah") continue;
			let n = ct(e.start.year, e.start.month, e.start.day), r = ct(e.end.year, e.end.month, e.end.day), i = n, a = r;
			t === "thanksgiving" ? (i = n - 1, a = r + 1) : t === "lunar" || t === "valentine" || t === "july4" ? i = n - 1 : t === "halloween" && (i = n - 3), o >= i && o <= a && l(t);
		}
	}
	return s;
}
function Ht(e, t, n, r = "America/New_York", i) {
	return Vt(e, t, n, r, i)[0] ?? null;
}
var Ut = [
	{
		id: "winter_lights",
		label: "Winter Festival & Solstice Season",
		relationNote: "Shares winter light & holiday season",
		members: [
			"hanukkah",
			"human_rights_day",
			"winter_solstice",
			"christmas_eve",
			"christmas",
			"kwanzaa",
			"boxing_day",
			"new_years_eve",
			"newyear",
			"epiphany",
			"orthodox_christmas"
		]
	},
	{
		id: "spring_renewal",
		label: "Spring Renewal & Equinox Season",
		relationNote: "Shares spring renewal season",
		members: [
			"vernal_equinox",
			"holi",
			"nowruz",
			"passover",
			"good_friday",
			"easter",
			"vesak",
			"earth_day"
		]
	},
	{
		id: "summer_solstice",
		label: "Mid-Summer & Civic Season",
		relationNote: "Shares summer celebration season",
		members: [
			"summer_solstice",
			"juneteenth",
			"canada_day",
			"july4",
			"bastille_day"
		]
	},
	{
		id: "autumn_harvest",
		label: "Autumn Harvest & Festival of Lights",
		relationNote: "Shares autumn harvest & festival season",
		members: [
			"autumnal_equinox",
			"rosh_hashanah",
			"yom_kippur",
			"halloween",
			"dia_de_los_muertos",
			"diwali",
			"guy_fawkes_night",
			"thanksgiving"
		]
	},
	{
		id: "lunar_winter",
		label: "Late Winter Observances",
		relationNote: "Shares late winter season",
		members: [
			"lunar",
			"groundhog_day",
			"valentine",
			"presidents_day",
			"stpatricks"
		]
	},
	{
		id: "ramadan_eid",
		label: "Ramadan & Eid Season",
		relationNote: "Part of Ramadan & Eid cycle",
		members: [
			"ramadan",
			"eid_al_fitr",
			"eid_al_adha"
		]
	}
];
function Wt(e) {
	let t = st[e];
	return {
		id: e,
		label: e === "hanukkah" ? "Hanukkah" : t.name,
		shortLabel: t.shortLabel,
		category: t.category,
		motif: t.motif,
		accent: t.accent,
		accentSoft: t.accentSoft,
		glow: t.glow,
		sparkRgb: t.sparkRgb,
		fireworks: t.fireworks,
		wintryBoost: t.wintryBoost,
		dateRule: t.dateRule,
		established: t.established,
		history: t.history
	};
}
function Gt(e) {
	for (let t of Ut) if (t.members.includes(e)) return t;
	return null;
}
function Kt(e, t, n, r = "America/New_York", i) {
	let a = Vt(e, t, n, r, i);
	if (t === "none") return {
		active: [],
		upcoming: [],
		related: [],
		seasonLabel: ""
	};
	let o = It(e, r), s = ct(o.year, o.month, o.day), c = Math.max(7, Math.min(90, i?.lookaheadDays ?? 28)), l = Math.max(1, Math.min(16, i?.maxUpcoming ?? 8)), u = i?.categories, d = new Set(a.map((e) => e.id)), f = /* @__PURE__ */ new Set();
	for (let e of a) {
		let t = Gt(e.id);
		t && f.add(t);
	}
	let p = /* @__PURE__ */ new Set(), m = [];
	for (let e of [o.year, o.year + 1]) {
		let t = jt(e, u);
		for (let e of t) {
			let t = e.holiday.id;
			if (d.has(t) || p.has(t)) continue;
			let n = ct(e.start.year, e.start.month, e.start.day) - s;
			if (n <= 0 || n > c) continue;
			p.add(t);
			let r = Gt(t), i = !1, o;
			r && f.has(r) ? (i = !0, o = r.relationNote) : a.length > 0 && n <= 10 ? (i = !0, o = n === 1 ? "Tomorrow" : `In ${n} days`) : r && (o = r.label), m.push({
				event: Wt(t),
				startDate: e.start,
				endDate: e.end,
				daysUntil: n,
				isRelatedToActive: i,
				relationNote: o
			});
		}
	}
	m.sort((e, t) => e.daysUntil === t.daysUntil ? e.isRelatedToActive === t.isRelatedToActive ? e.event.label.localeCompare(t.event.label) : e.isRelatedToActive ? -1 : 1 : e.daysUntil - t.daysUntil);
	let h = m.slice(0, l), g = m.filter((e) => e.isRelatedToActive).slice(0, l), _ = "", v = f.values().next().value;
	if (v) _ = v.label;
	else if (h[0]) {
		let e = Gt(h[0].event.id);
		_ = e ? e.label : "Upcoming Observances";
	}
	return {
		active: a,
		upcoming: h,
		related: g,
		seasonLabel: _
	};
}
// src/core/frostGenerator.ts
var H = 6, qt = /* @__PURE__ */ new Map();
function Jt(e, t) {
	if (typeof document > "u") return null;
	let n = document.createElement("canvas");
	n.width = e, n.height = t;
	let r = n.getContext("2d");
	return r ? [n, r] : null;
}
function Yt(e, t) {
	let n = Math.sin(e * 127.1 + t * 311.7) * 43758.5453123;
	return n - Math.floor(n);
}
function Xt(e, t, n) {
	let r = Math.floor(e), i = e - r, a = i * i * (3 - 2 * i), o = t ? (r % t + t) % t : r, s = t ? ((r + 1) % t + t) % t : r + 1, c = Yt(o, n);
	return c + (Yt(s, n) - c) * a;
}
function Zt(e, t, n) {
	let r = 0, i = .52, a = 6, o = 0;
	for (let s = 0; s < 5; s++) {
		let c = Xt(e * a, t ? a : null, n + s * 37), l = 1 - Math.abs(c * 2 - 1);
		r += l * l * i, o += i, a *= 2, i *= .52;
	}
	return r / o;
}
function Qt(n, r, a, o) {
	let s = Jt(512, 36);
	if (!s) return {
		url: "",
		displayH: 8
	};
	let [c, l] = s, u = {
		1: 3,
		2: 7,
		3: 12,
		4: 18
	}, d = [
		3.2,
		8.5,
		16,
		26
	][n - 1] ?? 8.5, f = e(`${o}:${a ? "tile" : "cap"}:${n}`), p = t(f + 13), m = i(64, f + 71, 5 / 3), h = /* @__PURE__ */ new Float32Array(512);
	for (let e = 0; e < 512; e++) {
		let t = e / 511, n = a ? 1 : Math.sin(Math.PI * t) ** .34, r = Zt(t, a, f), i = (m[Math.min(63, Math.floor(t * 64))] ?? 0) * .22, o = (Xt(t * 96, a ? 96 : null, f + 503) - .5) * .14, s = Math.max(1.2, (.28 + .68 * r + i + o) * d * n);
		h[e] = s;
	}
	l.beginPath(), l.moveTo(0, 36);
	for (let e = 0; e < 512; e++) l.lineTo(e, 36 - (h[e] ?? 0));
	l.lineTo(511, 36), l.closePath();
	let g = l.createLinearGradient(0, 36 - d, 0, 36);
	r ? (g.addColorStop(0, "#ffffff"), g.addColorStop(.42, "#eef7ff"), g.addColorStop(.82, "#cfe8fc"), g.addColorStop(1, "#9fc8eb")) : (g.addColorStop(0, "#ffffff"), g.addColorStop(.5, "#f0f7ff"), g.addColorStop(.86, "#cde3f7"), g.addColorStop(1, "#8fb8df")), l.fillStyle = g, l.fill(), l.beginPath();
	for (let e = 0; e < 512; e++) {
		let t = 36 - (h[e] ?? 0);
		e === 0 ? l.moveTo(e, t) : l.lineTo(e, t);
	}
	l.strokeStyle = "rgba(255, 255, 255, 0.96)", l.lineWidth = 1.3, l.stroke(), l.fillStyle = r ? "rgba(100, 148, 198, 0.32)" : "rgba(56, 98, 145, 0.28)", l.fillRect(0, 34.5, 512, 1.5);
	let _ = 70 + n * 55;
	for (let e = 0; e < _; e++) {
		let e = Math.floor(p() * 512), t = h[e] ?? 0;
		if (t < 2.5) continue;
		let n = 35 - p() * (t - 1.5), r = p() > .72 ? 1.4 : .9;
		l.fillStyle = p() > .45 ? "rgba(255,255,255,0.9)" : "rgba(147,197,253,0.55)", l.fillRect(e, n, r, r);
	}
	return {
		url: c.toDataURL("image/png"),
		displayH: u[n]
	};
}
function $t(e, t, n, r, i, a, o, s, c, l) {
	if (i < 2.2 || o > 2) return;
	let u = o === 0 ? 4 : o === 1 ? 3 : 2, d = t, f = n, p = r, m = [[d, f]], h = i / u;
	for (let e = 0; e < u; e++) p += (l() - .5) * (o === 0 ? .16 : .12), d += Math.cos(p) * h, f += Math.sin(p) * h, m.push([d, f]);
	if (o <= 1) {
		e.beginPath(), e.moveTo(m[0][0], m[0][1]);
		for (let t = 1; t < m.length; t++) e.lineTo(m[t][0], m[t][1]);
		e.strokeStyle = c ? `rgba(147, 197, 253, ${(s * .34).toFixed(3)})` : `rgba(56, 189, 248, ${(s * .28).toFixed(3)})`, e.lineWidth = a + 1.5, e.lineCap = "round", e.stroke();
	}
	e.beginPath(), e.moveTo(m[0][0], m[0][1]);
	for (let t = 1; t < m.length; t++) e.lineTo(m[t][0], m[t][1]);
	if (e.strokeStyle = c ? `rgba(241, 248, 255, ${s.toFixed(3)})` : `rgba(255, 255, 255, ${Math.min(.95, s * 1.1).toFixed(3)})`, e.lineWidth = a, e.lineCap = "round", e.stroke(), o >= 2) return;
	let g = o === 0 ? 3 + Math.floor(l() * 4) : 2 + Math.floor(l() * 3);
	for (let t = 0; t < g; t++) {
		let n = .22 + t / g * .72, r = Math.min(m.length - 2, Math.floor(n * (m.length - 1))), u = m[r], d = m[r + 1], f = n * (m.length - 1) - r, p = u[0] + (d[0] - u[0]) * f, h = u[1] + (d[1] - u[1]) * f, _ = Math.atan2(d[1] - u[1], d[0] - u[0]), v = 1 - n * .52;
		for (let t of [-1, 1]) {
			if (l() > .88) continue;
			let n = .96 + (l() - .5) * .16, r = i * (o === 0 ? .36 : .44) * v * (.75 + l() * .45);
			$t(e, p, h, _ + t * n, r, Math.max(.4, a * .65), o + 1, s * .88, c, l);
		}
	}
}
function en(e, t, n) {
	let r = Math.max(0, Math.min(1, (n - e) / (t - e)));
	return r * r * (3 - 2 * r);
}
function tn(e, t) {
	let n = e.length, r = (t % 1 + 1) % 1 * n, i = Math.floor(r) % n, a = (i + 1) % n, o = r - Math.floor(r);
	return e[i] * (1 - o) + e[a] * o;
}
function nn(e, t, n, r, i = !1) {
	let a = (i ? (n % 1 + 1) % 1 : Math.max(0, Math.min(.9999, n))) * (i ? t : t - 1), o = Math.max(0, Math.min(.9999, r)) * (t - 1), s = Math.floor(a), c = Math.floor(o), l = i ? (s + 1) % t : Math.min(t - 1, s + 1), u = Math.min(t - 1, c + 1), d = a - s, f = o - c, p = e[c * t + s], m = e[c * t + l], h = e[u * t + s], g = e[u * t + l], _ = p + (m - p) * d;
	return _ + (h + (g - h) * d - _) * f;
}
function rn(n, r, i, o, s) {
	let c = Jt(280, 190);
	if (!c) return "";
	let [l, u] = c, d = e(`${s}:${n}:v${o}:p${r}`), f = t(d), p = n === "tr" || n === "br" ? 280 : 0, m = n === "bl" || n === "br" ? 190 : 0, h = p === 0 ? 1 : -1, g = m === 0 ? 1 : -1, _ = [
		.36,
		.56,
		.76,
		.94
	], v = [
		.07,
		.16,
		.27,
		.4
	], y = [
		5,
		11,
		18,
		28
	], b = [
		110,
		420,
		980,
		1850
	], x = [
		.36,
		.58,
		.78,
		.94
	], S = (_[r - 1] ?? .56) * (.9 + o % 3 * .06), C = a(64, {
		seed: d,
		beta: 2.1 + o % 2 * .45,
		anisotropy: 1.35 + o % 3 * .55,
		windAngleRad: (o * 37 + (n === "tl" ? 15 : n === "tr" ? 155 : -25)) * Math.PI / 180
	}), w = Jt(96, 64);
	if (w) {
		let [e, t] = w, n = t.createImageData(96, 64), a = n.data, o = v[r - 1] ?? .16;
		for (let e = 0; e < 64; e++) {
			let t = e / 63, n = m === 0 ? t : 1 - t, r = 1 - en(.52, .95, n);
			for (let s = 0; s < 96; s++) {
				let c = s / 95, l = p === 0 ? c : 1 - c, u = 1 - en(.52, .95, l), d = Math.hypot(l * .94, n * 1.06), f = Math.exp(-n * 5) * (1 - en(.32, .92, l)), m = Math.exp(-l * 5) * (1 - en(.32, .92, n)), h = Math.max(f, m) * .28, g = (Math.max(0, 1 - d / Math.max(.32, S * .88)) + h) * u * r, _ = nn(C, 64, c, t), v = Math.max(0, (_ - .3) / .7), y = Math.min(1, g * (.34 + 1.08 * v)) * o, b = (e * 96 + s) * 4;
				a[b] = i ? 226 : 192, a[b + 1] = i ? 243 : 228, a[b + 2] = i ? 255 : 252, a[b + 3] = Math.round(y * 255);
			}
		}
		t.putImageData(n, 0, 0), u.save(), u.imageSmoothingEnabled = !0, u.drawImage(e, 0, 0, 280, 190), u.restore();
	}
	let T = o === 1 || o === 4 ? 1.18 : .92, E = (y[r - 1] ?? 11) + (o % 2 == 0 ? 2 : 0), D = x[r - 1] ?? .58;
	for (let e = 0; e < E; e++) {
		let t = e % 3, n, a, o, s;
		if (t < 2) {
			let t = e % 2 == 0, r = f() ** 1.35 * (t ? 190 : 132) * S;
			n = t ? p + h * r : p, a = t ? m : m + g * r;
			let i = Math.min(63, Math.max(0, Math.floor(n / 280 * 64)));
			if (C[Math.min(63, Math.max(0, Math.floor(a / 190 * 64))) * 64 + i] < .28 && f() < .65) continue;
			let c = Math.atan2(g * (.42 + f() * .85), h * (.42 + f() * .85)), l = t ? Math.atan2(g, (f() - .5) * 1.15) : Math.atan2((f() - .5) * 1.15, h);
			o = r < 40 ? c : l, s = 1 - Math.min(1, r / 210);
		} else {
			let e = p + h * f() * 280 * .48, t = m + g * f() * 190 * .48, r = -1;
			for (let n = 0; n < 4; n++) {
				let n = f() * 280 * .58 * S, i = f() * 190 * .58 * S, a = p + h * n, o = m + g * i, s = Math.min(63, Math.max(0, Math.floor(a / 280 * 64))), c = C[Math.min(63, Math.max(0, Math.floor(o / 190 * 64))) * 64 + s];
				c > r && (r = c, e = a, t = o);
			}
			if (r < .52) continue;
			n = e, a = t, o = f() * Math.PI * 2, s = .56;
		}
		let c = (16 + f() * 52) * S * T * (.45 + .55 * s), l = (.28 + f() * .42) * D;
		$t(u, n, a, o, c, .5 + r * .13, 0, Math.min(.92, l), i, f);
	}
	let O = b[r - 1] ?? 420;
	for (let e = 0; e < O; e++) {
		let e = f(), t = f(), n, i;
		if (t < .5) {
			let t = e ** 1.55 * 205 * S, r = f() * (Math.PI / 2);
			n = p + h * Math.cos(r) * t, i = m + g * Math.sin(r) * t * .78;
		} else t < .78 ? (n = p + h * f() * 280 * .84, i = m + g * f() ** 2.2 * 52 * S) : (n = p + h * f() ** 2.2 * 52 * S, i = m + g * f() * 190 * .84);
		if (n < 0 || n >= 280 || i < 0 || i >= 190) continue;
		let a = Math.abs(n - p) / 280, o = Math.abs(i - m) / 190;
		if (a > .88 || o > .88) continue;
		let s = Math.min(63, Math.max(0, Math.floor(n / 280 * 64))), c = C[Math.min(63, Math.max(0, Math.floor(i / 190 * 64))) * 64 + s];
		if (c < .34 && f() < .72) continue;
		let l = (1 - en(.5, .88, a)) * (1 - en(.5, .88, o)), d = Math.max(0, 1 - Math.hypot(a, o) * .98) * l, _ = (.12 + f() * .56) * d * (.45 + c * .75) * (.55 + r * .12);
		if (_ <= .01) continue;
		let v = f() > .82 ? 1.5 : f() > .42 ? 1 : .7;
		u.fillStyle = f() > .35 ? `rgba(248, 250, 252, ${Math.min(.86, _).toFixed(3)})` : `rgba(186, 230, 253, ${Math.min(.86, _).toFixed(3)})`, u.fillRect(n, i, v, v);
	}
	let ee = p === 0 ? 280 : 0, k = m === 0 ? 190 : 0;
	u.save(), u.globalCompositeOperation = "destination-in";
	let A = u.createLinearGradient(p, 0, ee, 0);
	A.addColorStop(0, "rgba(255,255,255,1)"), A.addColorStop(.56, "rgba(255,255,255,1)"), A.addColorStop(.8, "rgba(255,255,255,0.42)"), A.addColorStop(.96, "rgba(255,255,255,0)"), A.addColorStop(1, "rgba(255,255,255,0)"), u.fillStyle = A, u.fillRect(0, 0, 280, 190);
	let j = u.createLinearGradient(0, m, 0, k);
	j.addColorStop(0, "rgba(255,255,255,1)"), j.addColorStop(.56, "rgba(255,255,255,1)"), j.addColorStop(.8, "rgba(255,255,255,0.42)"), j.addColorStop(.96, "rgba(255,255,255,0)"), j.addColorStop(1, "rgba(255,255,255,0)"), u.fillStyle = j, u.fillRect(0, 0, 280, 190);
	let M = u.createRadialGradient(p, m, 0, p, m, Math.hypot(280, 190) * .92);
	return M.addColorStop(0, "rgba(255,255,255,1)"), M.addColorStop(.52, "rgba(255,255,255,1)"), M.addColorStop(.8, "rgba(255,255,255,0.40)"), M.addColorStop(.97, "rgba(255,255,255,0)"), M.addColorStop(1, "rgba(255,255,255,0)"), u.fillStyle = M, u.fillRect(0, 0, 280, 190), u.restore(), l.toDataURL("image/png");
}
function an(n, r, o, s) {
	let c = Jt(512, 64);
	if (!c) return "";
	let [l, u] = c, d = e(`${s}:top:v${o}:p${n}`), f = t(d), p = i(64, d + 29, 2), m = a(64, {
		seed: d + 109,
		beta: 2.15,
		anisotropy: 1.5,
		windAngleRad: (o * 23 - 12) * Math.PI / 180
	}), h = Jt(128, 32), g = [
		9,
		17,
		26,
		36
	], _ = [
		.032,
		.072,
		.125,
		.195
	], v = g[n - 1] ?? 17, y = _[n - 1] ?? .072;
	if (h) {
		let [e, t] = h, n = t.createImageData(128, 32), i = n.data;
		for (let e = 0; e < 32; e++) {
			let t = e / 31, n = t * 64, a = 1 - en(.68, .94, t);
			for (let o = 0; o < 128; o++) {
				let s = o / 128, c = Math.max(.18, (tn(p, s) + 1) * .5), l = v * (.38 + c * .92), u = Math.min(1, n / Math.max(2, l)), d = Math.max(0, 1 - u) ** 1.35, f = nn(m, 64, s, t, !0), h = y * (.45 + c * .72) * (.68 + .52 * f) * d * a * (r ? 1 : 1.18), g = (e * 128 + o) * 4;
				i[g] = r ? 224 : 204, i[g + 1] = r ? 242 : 234, i[g + 2] = 255, i[g + 3] = Math.round(Math.min(1, h) * 255);
			}
		}
		t.putImageData(n, 0, 0), u.save(), u.imageSmoothingEnabled = !0, u.drawImage(e, 0, 0, 512, 64), u.restore();
	}
	let b = [
		8,
		18,
		30,
		44
	][n - 1] ?? 18;
	for (let i = 0; i < b; i++) {
		let a = f() * 512, o = a / 512, s = Math.max(.12, (tn(p, o) + 1) * .5);
		if (s < .25 && f() < .7) continue;
		let c = (5 + f() * 14) * (.45 + s * .8) * (.38 + n * .18), l = Math.PI / 2 + (f() - .5) * 1.05, m = Math.min(.84, (.14 + f() * .34) * (.35 + n * .16) * (.5 + s * .7)), h = .45 + n * .08, g = e(`${d}:f:${i}`);
		$t(u, a, 0, l, c, h, 0, m, r, t(g)), a < 48 ? $t(u, a + 512, 0, l, c, h, 0, m, r, t(g)) : a > 464 && $t(u, a - 512, 0, l, c, h, 0, m, r, t(g));
	}
	let x = [
		90,
		320,
		760,
		1320
	][n - 1] ?? 320;
	for (let e = 0; e < x; e++) {
		let e = f() * 512, t = Math.max(.15, (tn(p, e / 512) + 1) * .5), r = 14 + n * 10, i = f() ** 2.15 * r * (.45 + t * .75);
		if (i >= 62) continue;
		let a = f() > .8 ? 1.3 : .8, o = (.08 + f() * .45) * t * Math.max(0, 1 - i / (r + 4));
		u.fillStyle = `rgba(241, 248, 255, ${Math.max(0, o).toFixed(3)})`, u.fillRect(e, i, a, a);
	}
	u.save(), u.globalCompositeOperation = "destination-in";
	let S = u.createLinearGradient(0, 0, 0, 64);
	return S.addColorStop(0, "rgba(255,255,255,1)"), S.addColorStop(.54, "rgba(255,255,255,1)"), S.addColorStop(.78, "rgba(255,255,255,0.35)"), S.addColorStop(.96, "rgba(255,255,255,0)"), S.addColorStop(1, "rgba(255,255,255,0)"), u.fillStyle = S, u.fillRect(0, 0, 512, 64), u.restore(), l.toDataURL("image/png");
}
function on(n, r, i) {
	let a = Jt(512, 32);
	if (!a) return {
		url: "",
		displayH: 10
	};
	let [o, s] = a, c = t(e(`${i}:icicles:${n}`)), l = s.createLinearGradient(0, 0, 0, 4);
	l.addColorStop(0, "rgba(224, 242, 254, 0.72)"), l.addColorStop(1, "rgba(125, 211, 252, 0.15)"), s.fillStyle = l, s.fillRect(0, 0, 512, 3.5);
	let u = [
		12,
		26,
		44,
		68
	][n - 1] ?? 26, d = [
		5,
		11,
		18,
		26
	][n - 1] ?? 11;
	for (let e = 0; e < u; e++) {
		let t = 8 + e / u * 496 + (c() - .5) * 14, i = 1.6 + c() * (1.2 + n * .45), a = 4 + c() * d;
		s.beginPath(), s.moveTo(t - i, 0), s.quadraticCurveTo(t - i * .45, a * .55, t, a), s.quadraticCurveTo(t + i * .45, a * .55, t + i, 0), s.closePath();
		let o = s.createLinearGradient(t - i, 0, t + i, a);
		r ? (o.addColorStop(0, "rgba(224, 242, 254, 0.62)"), o.addColorStop(.5, "rgba(125, 211, 252, 0.36)"), o.addColorStop(1, "rgba(255, 255, 255, 0.75)")) : (o.addColorStop(0, "rgba(255, 255, 255, 0.75)"), o.addColorStop(.55, "rgba(147, 197, 253, 0.45)"), o.addColorStop(1, "rgba(186, 230, 253, 0.78)")), s.fillStyle = o, s.fill(), s.beginPath(), s.moveTo(t - i * .28, 1), s.lineTo(t, a * .85), s.strokeStyle = "rgba(255, 255, 255, 0.85)", s.lineWidth = .7, s.stroke();
	}
	return {
		url: o.toDataURL("image/png"),
		displayH: [
			5,
			8,
			12,
			17
		][n - 1] ?? 8
	};
}
var sn = 6;
function cn(e) {
	sn = Math.max(1, Math.min(H, Math.round(e)));
}
function ln(e, t, n = 1) {
	let r = Math.max(1, Math.min(H, sn)), i = `${n}:${e}:${t ? "d" : "l"}:v${r}`, a = qt.get(i);
	if (a) return a;
	if (qt.size > 24) {
		let e = qt.keys().next().value;
		e && qt.delete(e);
	}
	let o = Qt(e, t, !1, n), s = Qt(e, t, !0, n), c = on(e, t, n), l = [];
	for (let i = 0; i < r; i++) l.push({
		frostTopUrl: `url("${an(e, t, i, n)}")`,
		frostTrUrl: `url("${rn("tr", e, t, i, n)}")`,
		frostTlUrl: `url("${rn("tl", e, t, i, n)}")`,
		frostBlUrl: `url("${rn("bl", e, t, i, n)}")`,
		frostBrUrl: `url("${rn("br", e, t, i, n)}")`
	});
	let u = {
		snowCapUrl: o.url ? `url("${o.url}")` : "none",
		snowTileUrl: s.url ? `url("${s.url}")` : "none",
		icicleUrl: c.url ? `url("${c.url}")` : "none",
		capHeightPx: o.displayH,
		icicleHeightPx: c.displayH,
		variants: l
	};
	return qt.set(i, u), u;
}
var un = [
	"--wfx-snow-cap-url",
	"--wfx-snow-tile-url",
	"--wfx-frost-top-url",
	"--wfx-frost-tr-url",
	"--wfx-frost-tl-url",
	"--wfx-frost-bl-url",
	"--wfx-frost-br-url",
	"--wfx-frost-cap-h",
	"--wfx-frost-cap-top",
	"--wfx-icicle-url",
	"--wfx-icicle-h"
], dn = [
	"--wfx-el-frost-top",
	"--wfx-el-frost-tl",
	"--wfx-el-frost-tr",
	"--wfx-el-frost-bl",
	"--wfx-el-frost-br",
	"--wfx-el-tl-w",
	"--wfx-el-tl-h",
	"--wfx-el-tr-w",
	"--wfx-el-tr-h",
	"--wfx-el-bl-w",
	"--wfx-el-bl-h",
	"--wfx-el-br-w",
	"--wfx-el-br-h",
	"--wfx-el-top-x",
	"--wfx-el-snow-x",
	"--wfx-el-op"
];
function fn(e, t, n, r, i = 1, a) {
	if (t === "none") {
		for (let t of un) e.style.removeProperty(t);
		return;
	}
	let o = ln(n, r, i), s = o.variants[0];
	e.style.setProperty("--wfx-frost-tr-url", s.frostTrUrl), e.style.setProperty("--wfx-frost-tl-url", s.frostTlUrl), e.style.setProperty("--wfx-frost-bl-url", s.frostBlUrl), e.style.setProperty("--wfx-frost-br-url", s.frostBrUrl), e.style.setProperty("--wfx-frost-top-url", s.frostTopUrl), t === "frost" ? (e.style.setProperty("--wfx-snow-cap-url", o.snowCapUrl), a?.hideStaticSnowTile ? e.style.setProperty("--wfx-snow-tile-url", "none") : e.style.setProperty("--wfx-snow-tile-url", o.snowTileUrl), e.style.setProperty("--wfx-frost-cap-h", `${o.capHeightPx}px`), e.style.setProperty("--wfx-frost-cap-top", `-${Math.max(3, o.capHeightPx - 2)}px`), e.style.removeProperty("--wfx-icicle-url"), e.style.removeProperty("--wfx-icicle-h")) : (e.style.removeProperty("--wfx-snow-cap-url"), e.style.removeProperty("--wfx-snow-tile-url"), e.style.removeProperty("--wfx-frost-cap-h"), e.style.removeProperty("--wfx-frost-cap-top"), e.style.setProperty("--wfx-icicle-url", o.icicleUrl), e.style.setProperty("--wfx-icicle-h", `${o.icicleHeightPx}px`));
}
function pn(n, r, i, a, o = 18, s = 1, c, l) {
	let u = ln(i, a, s), d = t(e(`${s}:${r}`)), f = Math.max(1, u.variants.length), p = u.variants[Math.floor(d() * f)], m = u.variants[Math.floor(d() * f)], h = u.variants[Math.floor(d() * f)], g = u.variants[Math.floor(d() * f)], _ = u.variants[Math.floor(d() * f)], v = o * Math.PI / 180, y = Math.sin(v), b = -Math.cos(v), x = typeof c == "number" && c > 0 ? Math.max(24, Math.round(c * .46)) : 1e400, S = typeof l == "number" && l > 0 ? Math.max(18, Math.round(l * .52)) : 1e400, C = (e, t, n) => {
		let r = (e * y + t * b) * .34, a = Math.max(n, Math.min(1.36, .72 + d() * .48 + r));
		return i <= 2 && d() < .22 ? [0, 0] : [Math.min(x, Math.round(138 * a)), Math.min(S, Math.round(94 * a))];
	}, [w, T] = C(-1, -1, .55), [E, D] = C(1, -1, .45), [O, ee] = C(-1, 1, .45), [k, A] = C(1, 1, .4), j = Math.round(d() * 256), M = Math.round(d() * 256), te = (.62 + d() * .36).toFixed(3);
	n.style.setProperty("--wfx-el-frost-top", p.frostTopUrl), n.style.setProperty("--wfx-el-frost-tl", w > 0 ? m.frostTlUrl : "none"), n.style.setProperty("--wfx-el-frost-tr", E > 0 ? h.frostTrUrl : "none"), n.style.setProperty("--wfx-el-frost-bl", O > 0 ? g.frostBlUrl : "none"), n.style.setProperty("--wfx-el-frost-br", k > 0 ? _.frostBrUrl : "none"), n.style.setProperty("--wfx-el-tl-w", `${w}px`), n.style.setProperty("--wfx-el-tl-h", `${T}px`), n.style.setProperty("--wfx-el-tr-w", `${E}px`), n.style.setProperty("--wfx-el-tr-h", `${D}px`), n.style.setProperty("--wfx-el-bl-w", `${O}px`), n.style.setProperty("--wfx-el-bl-h", `${ee}px`), n.style.setProperty("--wfx-el-br-w", `${k}px`), n.style.setProperty("--wfx-el-br-h", `${A}px`), n.style.setProperty("--wfx-el-top-x", `-${j}px`), n.style.setProperty("--wfx-el-snow-x", `-${M}px`), n.style.setProperty("--wfx-el-op", te);
}
function mn(e) {
	for (let t of dn) e.style.removeProperty(t);
}
function hn(e) {
	return typeof e != "number" || !Number.isFinite(e) ? 0 : e <= 12 ? 4 : e <= 28 ? 3 : e <= 38 ? 2 : +(e <= 44);
}
function gn(e) {
	let t = hn(e);
	return t === 4 ? "Deep Freeze" : t === 3 ? "Hard Freeze" : t === 2 ? "Cooler Frost" : t === 1 ? "Chill Mist" : null;
}
function _n(n, r = !0, i, a = 1, o, s) {
	let c = ln(n, r, a), l = t(e(`${a}:sensor:${i ?? "el"}:${n}`)), u = Math.max(1, c.variants.length), d = c.variants[Math.floor(l() * u)], f = c.variants[Math.floor(l() * u)], p = c.variants[Math.floor(l() * u)], m = c.variants[Math.floor(l() * u)], h = c.variants[Math.floor(l() * u)], g = .72 + n * .11, _ = typeof o == "number" && o > 0 ? Math.max(24, Math.round(o * .48)) : 1e400, v = typeof s == "number" && s > 0 ? Math.max(18, Math.round(s * .52)) : 1e400, y = Math.min(_, Math.round((86 + l() * 54) * g)), b = Math.min(v, Math.round((60 + l() * 38) * g)), x = Math.min(_, Math.round((96 + l() * 58) * g)), S = Math.min(v, Math.round((66 + l() * 42) * g)), C = Math.min(_, Math.round((92 + l() * 58) * g)), w = Math.min(v, Math.round((64 + l() * 40) * g)), T = Math.min(_, Math.round((88 + l() * 54) * g)), E = Math.min(v, Math.round((62 + l() * 38) * g)), D = Math.round(l() * 240), O = n >= 2 || l() < .75, ee = n >= 2 || l() < .75, k = n >= 3 || (n === 2 ? l() < .85 : l() < .45), A = [
		.22,
		.44,
		.68,
		.86
	][n - 1] ?? .44;
	return {
		"--wfx-s-frost-top": d.frostTopUrl,
		"--wfx-s-frost-tl": O ? f.frostTlUrl : "none",
		"--wfx-s-frost-tr": p.frostTrUrl,
		"--wfx-s-frost-bl": ee ? m.frostBlUrl : "none",
		"--wfx-s-frost-br": k ? h.frostBrUrl : "none",
		"--wfx-s-snow-tile": c.snowTileUrl,
		"--wfx-s-tl-w": `${y}px`,
		"--wfx-s-tl-h": `${b}px`,
		"--wfx-s-tr-w": `${x}px`,
		"--wfx-s-tr-h": `${S}px`,
		"--wfx-s-bl-w": `${C}px`,
		"--wfx-s-bl-h": `${w}px`,
		"--wfx-s-br-w": `${T}px`,
		"--wfx-s-br-h": `${E}px`,
		"--wfx-s-top-x": `-${D}px`,
		"--wfx-s-frost-op": Math.max(.12, Math.min(.92, A + (l() - .5) * .08)).toFixed(3)
	};
}
function vn(e, t = !0, n, r = 1, i, a) {
	let o = hn(e);
	if (o !== 0) return _n(o, t, n ?? e ?? 0, r, i, a);
}
var yn = {
	"--wfx-s-frost-top": "--wfx-rt-s-frost-top",
	"--wfx-s-frost-tl": "--wfx-rt-s-frost-tl",
	"--wfx-s-frost-tr": "--wfx-rt-s-frost-tr",
	"--wfx-s-frost-bl": "--wfx-rt-s-frost-bl",
	"--wfx-s-frost-br": "--wfx-rt-s-frost-br",
	"--wfx-s-tl-w": "--wfx-rt-s-tl-w",
	"--wfx-s-tl-h": "--wfx-rt-s-tl-h",
	"--wfx-s-tr-w": "--wfx-rt-s-tr-w",
	"--wfx-s-tr-h": "--wfx-rt-s-tr-h",
	"--wfx-s-bl-w": "--wfx-rt-s-bl-w",
	"--wfx-s-bl-h": "--wfx-rt-s-bl-h",
	"--wfx-s-br-w": "--wfx-rt-s-br-w",
	"--wfx-s-br-h": "--wfx-rt-s-br-h",
	"--wfx-s-top-x": "--wfx-rt-s-top-x",
	"--wfx-s-frost-op": "--wfx-rt-s-frost-op"
}, bn = /* @__PURE__ */ new WeakMap(), xn = /* @__PURE__ */ new Set(), Sn = 1;
function Cn(e) {
	for (let t of Object.values(yn)) e.style.removeProperty(t);
	e.removeAttribute("data-wfx-pos-rel"), bn.delete(e), xn.delete(e);
}
function wn(e, t = 1) {
	if (typeof document > "u") return;
	let n = document.querySelectorAll("[data-wfx-temp-frost], [data-sensor-frost]"), r = /* @__PURE__ */ new Set();
	for (let i = 0; i < n.length; i++) {
		let a = n[i];
		if (!(a instanceof HTMLElement)) continue;
		let o = a.getAttribute("data-wfx-temp-frost") ?? a.getAttribute("data-sensor-frost"), s = o ? Number(o) : 0;
		if (s !== 1 && s !== 2 && s !== 3 && s !== 4) continue;
		let c = s;
		r.add(a);
		let l = bn.get(a);
		l || (l = {
			key: "",
			seedId: Sn++
		}, bn.set(a, l));
		let u = a.getBoundingClientRect(), d = Math.round(u.width / 24), f = Math.round(u.height / 24), p = `${c}:${e ? "d" : "l"}:${t}:${d}x${f}`;
		if (l.key !== p) {
			l.key = p;
			let n = _n(c, e, `rt-${l.seedId}`, t, u.width > 0 ? u.width : void 0, u.height > 0 ? u.height : void 0);
			for (let [e, t] of Object.entries(yn)) {
				let r = n[e];
				r !== void 0 && a.style.setProperty(t, r);
			}
			getComputedStyle(a).position === "static" && a.setAttribute("data-wfx-pos-rel", "1");
		}
		xn.add(a);
	}
	for (let e of xn) r.has(e) && e.isConnected || Cn(e);
}
// src/core/weatherFetcher.ts
async function Tn(e) {
	let t = e.timeoutMs ?? 8e3, n = null;
	if (e.proxyUrl) try {
		let r = new AbortController(), i = globalThis.setTimeout(() => r.abort(), t), a = await fetch(e.proxyUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				action: "weather",
				lat: e.lat,
				lon: e.lon
			}),
			signal: r.signal
		});
		if (globalThis.clearTimeout(i), a.ok && (a.headers.get("Content-Type") || "").includes("application/json")) {
			let e = await a.json();
			e.current && (n = e);
		}
	} catch {}
	let r = e.disableAirQuality ? Promise.resolve(null) : (async () => {
		try {
			let n = new AbortController(), r = globalThis.setTimeout(() => n.abort(), Math.min(t, 5e3)), i = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${e.lat}&longitude=${e.lon}&current=pm2_5,pm10,dust,us_aqi,alder_pollen,birch_pollen,grass_pollen,ragweed_pollen`, a = await fetch(i, { signal: n.signal });
			if (globalThis.clearTimeout(r), a.ok) {
				let e = await a.json();
				if (e.current) return e;
			}
		} catch {}
		return null;
	})(), i;
	if (n) i = await r;
	else try {
		let a = new AbortController(), o = globalThis.setTimeout(() => a.abort(), t), s = `https://api.open-meteo.com/v1/forecast?latitude=${e.lat}&longitude=${e.lon}&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,surface_pressure,pressure_msl,visibility,shortwave_radiation,uv_index,vapour_pressure_deficit,apparent_temperature,cloud_cover,precipitation,rain,showers,snowfall,is_day&hourly=cape,freezing_level_height&forecast_hours=1&temperature_unit=fahrenheit&wind_speed_unit=mph`, [c, l] = await Promise.all([fetch(s, { signal: a.signal }), r]);
		if (globalThis.clearTimeout(o), i = l, c.ok) {
			let e = await c.json();
			e.current && (n = e);
		}
	} catch {
		return null;
	}
	if (!n?.current) return null;
	let a = n.current, o = n.hourly, s = i?.current, c = o?.cape?.[0], l = o?.freezing_level_height?.[0], u = (typeof s?.alder_pollen == "number" ? s.alder_pollen : 0) + (typeof s?.birch_pollen == "number" ? s.birch_pollen : 0) + (typeof s?.grass_pollen == "number" ? s.grass_pollen : 0) + (typeof s?.ragweed_pollen == "number" ? s.ragweed_pollen : 0);
	return {
		available: typeof a.temperature_2m == "number",
		tempF: typeof a.temperature_2m == "number" ? Math.round(a.temperature_2m) : void 0,
		feelsF: typeof a.apparent_temperature == "number" ? Math.round(a.apparent_temperature) : void 0,
		windMph: typeof a.wind_speed_10m == "number" ? Math.round(a.wind_speed_10m) : void 0,
		windGustsMph: typeof a.wind_gusts_10m == "number" ? Math.round(a.wind_gusts_10m) : void 0,
		windDirectionDeg: typeof a.wind_direction_10m == "number" ? Math.round(a.wind_direction_10m) : void 0,
		surfacePressureHpa: typeof a.surface_pressure == "number" ? a.surface_pressure : void 0,
		pressureMslHpa: typeof a.pressure_msl == "number" ? a.pressure_msl : void 0,
		visibilityM: typeof a.visibility == "number" ? a.visibility : void 0,
		shortwaveWm2: typeof a.shortwave_radiation == "number" ? a.shortwave_radiation : void 0,
		uvIndex: typeof a.uv_index == "number" ? a.uv_index : void 0,
		vpdHpa: typeof a.vapour_pressure_deficit == "number" ? a.vapour_pressure_deficit * 10 : void 0,
		capeJKg: typeof c == "number" ? c : void 0,
		freezingLevelM: typeof l == "number" ? l : void 0,
		pm25UgM3: typeof s?.pm2_5 == "number" ? s.pm2_5 : void 0,
		pm10UgM3: typeof s?.pm10 == "number" ? s.pm10 : void 0,
		dustUgM3: typeof s?.dust == "number" ? s.dust : void 0,
		usAqi: typeof s?.us_aqi == "number" ? s.us_aqi : void 0,
		pollenGrainsM3: u > 0 ? Math.round(u) : void 0,
		precipMm: typeof a.precipitation == "number" ? a.precipitation : void 0,
		rainMm: typeof a.rain == "number" ? a.rain : void 0,
		showersMm: typeof a.showers == "number" ? a.showers : void 0,
		snowfallCm: typeof a.snowfall == "number" ? a.snowfall : void 0,
		cloudCover: typeof a.cloud_cover == "number" ? Math.round(a.cloud_cover) : void 0,
		humidity: typeof a.relative_humidity_2m == "number" ? Math.round(a.relative_humidity_2m) : void 0,
		code: typeof a.weather_code == "number" ? a.weather_code : void 0,
		isDay: a.is_day === 1,
		fetchedAt: Date.now()
	};
}
var En = {
	0: {
		kind: "clear_day",
		gifFile: "Sunny.gif",
		label: "Clear"
	},
	1: {
		kind: "mostly_clear_day",
		gifFile: "Mostly-Clear.gif",
		label: "Mainly Clear"
	},
	2: {
		kind: "partly_cloudy",
		gifFile: "Partly-Cloudy.gif",
		label: "Partly Cloudy"
	},
	3: {
		kind: "cloudy",
		gifFile: "Cloudy.gif",
		label: "Cloudy"
	},
	45: {
		kind: "fog",
		gifFile: "Cloudy.gif",
		label: "Fog"
	},
	48: {
		kind: "fog",
		gifFile: "Cloudy.gif",
		label: "Rime Fog"
	},
	51: {
		kind: "shower",
		gifFile: "Shower.gif",
		label: "Light Drizzle"
	},
	53: {
		kind: "shower",
		gifFile: "Shower.gif",
		label: "Drizzle"
	},
	55: {
		kind: "rain",
		gifFile: "Rain.gif",
		label: "Dense Drizzle"
	},
	56: {
		kind: "freezing_rain",
		gifFile: "Freezing-Rain.gif",
		label: "Freezing Drizzle"
	},
	57: {
		kind: "freezing_rain",
		gifFile: "Freezing-Rain.gif",
		label: "Heavy Freezing Drizzle"
	},
	61: {
		kind: "shower",
		gifFile: "Shower.gif",
		label: "Slight Rain"
	},
	63: {
		kind: "rain",
		gifFile: "Rain.gif",
		label: "Rain"
	},
	65: {
		kind: "rain",
		gifFile: "Rain.gif",
		label: "Heavy Rain"
	},
	66: {
		kind: "freezing_rain",
		gifFile: "Freezing-Rain.gif",
		label: "Freezing Rain"
	},
	67: {
		kind: "freezing_rain",
		gifFile: "Freezing-Rain.gif",
		label: "Heavy Freezing Rain"
	},
	71: {
		kind: "light_snow",
		gifFile: "Light-Snow.gif",
		label: "Light Snow"
	},
	73: {
		kind: "light_snow",
		gifFile: "Light-Snow.gif",
		label: "Snow"
	},
	75: {
		kind: "heavy_snow",
		gifFile: "Heavy-Snow.gif",
		label: "Heavy Snow"
	},
	77: {
		kind: "light_snow",
		gifFile: "Light-Snow.gif",
		label: "Snow Grains"
	},
	80: {
		kind: "shower",
		gifFile: "Shower.gif",
		label: "Rain Showers"
	},
	81: {
		kind: "rain",
		gifFile: "Rain.gif",
		label: "Rain Showers"
	},
	82: {
		kind: "rain",
		gifFile: "Rain.gif",
		label: "Violent Showers"
	},
	85: {
		kind: "light_snow",
		gifFile: "Light-Snow.gif",
		label: "Snow Showers"
	},
	86: {
		kind: "heavy_snow",
		gifFile: "Heavy-Snow.gif",
		label: "Heavy Snow Showers"
	},
	95: {
		kind: "thunderstorm",
		gifFile: "Thunderstorm.gif",
		label: "Thunderstorm"
	},
	96: {
		kind: "thunderstorm",
		gifFile: "Thunderstorm.gif",
		label: "Thunderstorm w/ Hail"
	},
	99: {
		kind: "thunderstorm",
		gifFile: "Thunderstorm.gif",
		label: "Severe Thunderstorm"
	}
};
function Dn(e, t) {
	let n = En[e] ?? {
		kind: "clear_day",
		gifFile: "Sunny.gif",
		label: "Fair"
	};
	if (t === !1) {
		if (e === 0) return {
			kind: "clear_night",
			gifFile: "Clear.gif",
			label: n.label
		};
		if (e === 1) return {
			kind: "mostly_clear_night",
			gifFile: "Mostly-Clear.gif",
			label: n.label
		};
	}
	return n;
}
async function On(e) {
	let t = e.timeoutMs ?? 8e3, n = null;
	if (e.proxyUrl) try {
		let r = new AbortController(), i = globalThis.setTimeout(() => r.abort(), t), a = await fetch(e.proxyUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				action: "weather",
				lat: e.lat,
				lon: e.lon
			}),
			signal: r.signal
		});
		if (globalThis.clearTimeout(i), a.ok && (a.headers.get("Content-Type") || "").includes("application/json")) {
			let e = await a.json();
			e.current && e.daily && (n = e);
		}
	} catch {}
	if (!n) try {
		let r = new AbortController(), i = globalThis.setTimeout(() => r.abort(), t), a = `https://api.open-meteo.com/v1/forecast?latitude=${e.lat}&longitude=${e.lon}&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m,apparent_temperature,uv_index,precipitation,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&wind_speed_unit=mph&forecast_days=8`, o = await fetch(a, { signal: r.signal });
		if (globalThis.clearTimeout(i), o.ok) {
			let e = await o.json();
			e.current && e.daily && (n = e);
		}
	} catch {
		return null;
	}
	if (!n?.current || !n.daily?.time || !n.daily.weather_code || !n.daily.temperature_2m_max || !n.daily.temperature_2m_min) return null;
	let r = typeof n.current.weather_code == "number" ? n.current.weather_code : 0, i = n.current.precipitation;
	return i && i > .05 && (r <= 3 || r === 45 || r === 48) && (r = 63), {
		current: {
			tempF: Math.round(n.current.temperature_2m ?? 60),
			code: r,
			humidity: n.current.relative_humidity_2m,
			wind: typeof n.current.wind_speed_10m == "number" ? Math.round(n.current.wind_speed_10m) : void 0,
			feels: typeof n.current.apparent_temperature == "number" ? Math.round(n.current.apparent_temperature) : void 0,
			uv: n.current.uv_index,
			precipMm: i,
			isDay: n.current.is_day === 1
		},
		daily: n.daily.time.slice(1, 8).map((e, t) => ({
			date: e,
			day: (/* @__PURE__ */ new Date(e + "T00:00:00")).toLocaleDateString("en-US", {
				weekday: "short",
				timeZone: "UTC"
			}).toUpperCase(),
			dateShort: (/* @__PURE__ */ new Date(e + "T00:00:00")).toLocaleDateString("en-US", {
				month: "short",
				day: "numeric",
				timeZone: "UTC"
			}),
			codeMax: n.daily.weather_code[t + 1] ?? 0,
			max: Math.round(n.daily.temperature_2m_max[t + 1] ?? 60),
			min: Math.round(n.daily.temperature_2m_min[t + 1] ?? 45)
		})),
		fetchedAt: Date.now()
	};
}
// src/core/seasonalTheme.ts
function kn(e) {
	let t = e.getMonth();
	return t <= 1 || t === 11 ? "winter" : t <= 4 ? "spring" : t <= 7 ? "summer" : "fall";
}
function An(e, t, n) {
	if (typeof t == "number" && typeof n == "number" && Number.isFinite(t) && Number.isFinite(n)) {
		let r = g(e, t, n);
		return r.elevationDeg < -6 ? "night" : r.elevationDeg < 6 ? r.azimuthDeg < 180 ? r.elevationDeg < 0 ? "pre-dawn" : "morning" : r.elevationDeg < 0 ? "dusk" : "golden" : r.elevationDeg < 28 ? r.azimuthDeg < 180 ? "morning" : "golden" : "midday";
	}
	let r = e.getHours();
	return r < 5 ? "night" : r < 7 ? "pre-dawn" : r < 11 ? "morning" : r < 15 ? "midday" : r < 18 ? "golden" : r < 21 ? "dusk" : "night";
}
function jn(e, t) {
	return t && t > .5 ? e != null && e >= 71 && e <= 86 ? "snow" : "rain" : e == null || e === 0 || e === 1 || e === 2 ? "clear" : e === 3 ? "cloudy" : e === 45 || e === 48 ? "fog" : e >= 51 && e <= 67 ? "rain" : e >= 71 && e <= 86 ? "snow" : e >= 80 && e <= 82 ? "rain" : e >= 95 && e <= 99 ? "storm" : "clear";
}
function Mn(e) {
	switch (e) {
		case "rain":
		case "freezing_rain": return "rain";
		case "snow":
		case "sleet":
		case "frost": return "snow";
		case "storm":
		case "hail": return "storm";
		case "fog":
		case "freezing_fog":
		case "haze": return "fog";
		case "cloudy": return "cloudy";
		default: return "clear";
	}
}
function Nn(e, t, n) {
	return ze(e, t, e === "frost" ? 28 : e === "freezing_rain" ? 29 : void 0, n);
}
function Pn(e, t, n, r) {
	let i = Array.isArray(r) ? r : r ? [r] : [];
	if (i.length >= 2) {
		let e = i[0], t = i[1];
		return {
			a: e.accent,
			b: t.accent,
			accent: (i[2] ?? e).glow
		};
	}
	let a = i[0] ?? null;
	if (a?.id === "hanukkah") return {
		a: "#7dd3fc",
		b: "#2563eb",
		accent: "#f59e0b"
	};
	if (a?.id === "christmas" && n !== "storm" && n !== "hail") return {
		a: "#34d399",
		b: "#15803d",
		accent: "#fb7185"
	};
	if (a?.id === "july4") return {
		a: "#60a5fa",
		b: "#1d4ed8",
		accent: "#f87171"
	};
	if (a?.id === "halloween") return {
		a: "#f97316",
		b: "#7e22ce",
		accent: "#fbbf24"
	};
	if (n === "storm" || n === "hail") return {
		a: "#64748b",
		b: "#334155",
		accent: "#facc15"
	};
	if (n === "freezing_rain" || n === "sleet" || n === "freezing_fog") return {
		a: "#bae6fd",
		b: "#0284c7",
		accent: "#e0f2fe"
	};
	if (n === "snow" || n === "frost") return {
		a: "#7dd3fc",
		b: "#1d4ed8",
		accent: "#e0f2fe"
	};
	if (n === "rain") return {
		a: "#38bdf8",
		b: "#0c4a6e",
		accent: "#bae6fd"
	};
	if (n === "fog") return {
		a: "#94a3b8",
		b: "#475569",
		accent: "#cbd5e1"
	};
	if (n === "haze") return {
		a: "#fbbf24",
		b: "#92400e",
		accent: "#fde68a"
	};
	if (n === "heat") return {
		a: "#fb923c",
		b: "#b91c1c",
		accent: "#fde047"
	};
	if (n === "wind") return {
		a: "#34d399",
		b: "#0f766e",
		accent: "#a7f3d0"
	};
	if (t === "night") return {
		a: "#a78bfa",
		b: "#2563eb",
		accent: "#f59e0b"
	};
	if (t === "pre-dawn") return {
		a: "#60a5fa",
		b: "#7c3aed",
		accent: "#fbbf24"
	};
	if (t === "dusk") return {
		a: "#c084fc",
		b: "#7c3aed",
		accent: "#fbbf24"
	};
	if (t === "golden") return {
		a: "#f59e0b",
		b: "#b45309",
		accent: "#fde68a"
	};
	switch (e) {
		case "spring": return {
			a: "#34d399",
			b: "#15803d",
			accent: "#f9a8d4"
		};
		case "summer": return {
			a: "#22c55e",
			b: "#15803d",
			accent: "#fbbf24"
		};
		case "fall": return {
			a: "#f59e0b",
			b: "#b45309",
			accent: "#ea580c"
		};
		case "winter": return {
			a: "#38bdf8",
			b: "#0369a1",
			accent: "#7dd3fc"
		};
	}
}
var Fn = [
	{
		hour: 0,
		a: [
			10,
			20,
			40
		],
		b: [
			26,
			31,
			60
		]
	},
	{
		hour: 4.5,
		a: [
			40,
			50,
			110
		],
		b: [
			120,
			90,
			160
		]
	},
	{
		hour: 6.5,
		a: [
			249,
			168,
			122
		],
		b: [
			251,
			209,
			176
		]
	},
	{
		hour: 8,
		a: [
			253,
			212,
			126
		],
		b: [
			254,
			243,
			199
		]
	},
	{
		hour: 11,
		a: [
			186,
			230,
			253
		],
		b: [
			254,
			243,
			199
		]
	},
	{
		hour: 14,
		a: [
			254,
			215,
			170
		],
		b: [
			253,
			212,
			126
		]
	},
	{
		hour: 17,
		a: [
			245,
			158,
			11
		],
		b: [
			180,
			83,
			9
		]
	},
	{
		hour: 18.5,
		a: [
			249,
			115,
			22
		],
		b: [
			126,
			34,
			206
		]
	},
	{
		hour: 20,
		a: [
			126,
			34,
			206
		],
		b: [
			49,
			46,
			129
		]
	},
	{
		hour: 21.5,
		a: [
			49,
			46,
			129
		],
		b: [
			15,
			23,
			42
		]
	},
	{
		hour: 24,
		a: [
			10,
			20,
			40
		],
		b: [
			26,
			31,
			60
		]
	}
];
function In(e, t, n) {
	return [
		Math.round(e[0] + (t[0] - e[0]) * n),
		Math.round(e[1] + (t[1] - e[1]) * n),
		Math.round(e[2] + (t[2] - e[2]) * n)
	];
}
function Ln([e, t, n]) {
	return `rgb(${e}, ${t}, ${n})`;
}
function Rn(e) {
	let t = (e % 24 + 24) % 24;
	for (let e = 0; e < Fn.length - 1; e++) {
		let n = Fn[e], r = Fn[e + 1];
		if (n && r && t >= n.hour && t < r.hour) {
			let e = (t - n.hour) / (r.hour - n.hour);
			return {
				a: Ln(In(n.a, r.a, e)),
				b: Ln(In(n.b, r.b, e))
			};
		}
	}
	let n = Fn[0];
	return {
		a: Ln(n.a),
		b: Ln(n.b)
	};
}
// src/core/deviceMotion.ts
var zn = {
	active: !1,
	mobile: !1,
	permission: "unsupported",
	tiltX: 0,
	tiltY: 1,
	joltX: 0,
	joltY: 0,
	shakeG: 0,
	gravityX: 0,
	gravityY: 1,
	gravityZ: 0,
	inPlaneGravityMag: 1,
	gravityAngleRad: 0,
	accelX: 0,
	accelY: 0,
	accelZ: 0,
	angularVelZ: 0,
	sensorSource: "none"
}, Bn = 9.80665, Vn = Math.PI / 180;
function U(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function Hn(e, t, n) {
	let r = Math.hypot(e, t, n);
	return r < 1e-6 ? {
		x: 0,
		y: 1,
		z: 0
	} : {
		x: e / r,
		y: t / r,
		z: n / r
	};
}
function Un(e, t, n) {
	let r = (Math.round(n / 90) * 90 % 360 + 360) % 360;
	return r === 90 ? {
		sx: -t,
		sy: e
	} : r === 180 ? {
		sx: -e,
		sy: t
	} : r === 270 ? {
		sx: t,
		sy: -e
	} : {
		sx: e,
		sy: -t
	};
}
function Wn(e, t, n, r) {
	let i = t * Vn, a = n * Vn, o = e * Vn, { sx: s, sy: c } = Un(i, a, r);
	return {
		wx: s,
		wy: c,
		wz: -o
	};
}
function Gn() {
	if (typeof window > "u" || typeof navigator > "u") return !1;
	let e = navigator.userAgent || "";
	if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(e)) return !0;
	let t = (navigator.maxTouchPoints ?? 0) > 0, n = typeof window.matchMedia == "function" && window.matchMedia("(pointer: coarse)").matches;
	return t && n;
}
function Kn() {
	if (typeof navigator > "u") return !1;
	let e = navigator.userAgent || "";
	return /iPhone|iPad|iPod/i.test(e) ? !0 : /Macintosh/i.test(e) && (navigator.maxTouchPoints ?? 0) > 1;
}
function qn() {
	if (typeof window > "u") return !1;
	let e = window.DeviceMotionEvent;
	if (e && typeof e.requestPermission == "function") return !0;
	let t = window.DeviceOrientationEvent;
	return !!(t && typeof t.requestPermission == "function");
}
function Jn() {
	if (typeof window > "u") return 0;
	let e = window.screen;
	if (e?.orientation && typeof e.orientation.angle == "number") return e.orientation.angle;
	let t = window.orientation;
	return typeof t == "number" ? t : 0;
}
function Yn(e) {
	if (!e || !e.active) return {
		active: !1,
		gx: 0,
		gy: 1,
		gz: 0,
		inPlaneMag: 1,
		gAngle: 0,
		ix: 0,
		iy: 0,
		iz: 0,
		omegaZ: 0,
		shakeG: 0
	};
	let t = typeof e.gravityX == "number" ? e.gravityX : e.tiltX, n = typeof e.gravityY == "number" ? e.gravityY : e.tiltY, r = Hn(t, n, typeof e.gravityZ == "number" ? e.gravityZ : Math.sqrt(Math.max(0, 1 - Math.min(1, t * t + n * n)))), i = typeof e.inPlaneGravityMag == "number" ? U(e.inPlaneGravityMag, 0, 1) : Math.min(1, Math.hypot(r.x, r.y)), a = typeof e.gravityAngleRad == "number" ? e.gravityAngleRad : Math.atan2(r.x, r.y), o = typeof e.accelX == "number" ? e.accelX : e.joltX, s = typeof e.accelY == "number" ? e.accelY : e.joltY, c = typeof e.accelZ == "number" ? e.accelZ : 0;
	return {
		active: !0,
		gx: r.x,
		gy: r.y,
		gz: r.z,
		inPlaneMag: i,
		gAngle: a,
		ix: o,
		iy: s,
		iz: c,
		omegaZ: e.angularVelZ ?? 0,
		shakeG: e.shakeG
	};
}
function Xn(e) {
	let t = e.orientationAngleDeg ?? 0, n = U(e.dt ?? .016, .004, .25), r = e.properAcceleration ? -1 : 1, i = e.ax * r, a = e.ay * r, o = e.az * r, { sx: s, sy: c } = Un(i, a, t), l = -o, u = Math.hypot(s, c, l), d = u > 1e-4 ? {
		x: s / u,
		y: c / u,
		z: l / u
	} : {
		x: 0,
		y: 1,
		z: 0
	}, f = e.prevGravityX ?? e.prevTiltX ?? 0, p = e.prevGravityY ?? e.prevTiltY ?? 1, m = Hn(f, p, e.prevGravityZ ?? Math.sqrt(Math.max(0, 1 - Math.min(1, f * f + p * p)))), h = m.x, g = m.y, _ = m.z, v = 0, y = typeof e.rotAlphaDegS == "number" && typeof e.rotBetaDegS == "number" && typeof e.rotGammaDegS == "number";
	if (y) {
		let { wx: r, wy: i, wz: a } = Wn(e.rotAlphaDegS, e.rotBetaDegS, e.rotGammaDegS, t);
		v = a;
		let o = i * m.z - a * m.y, s = a * m.x - r * m.z, c = r * m.y - i * m.x, l = Hn(m.x - o * n, m.y - s * n, m.z - c * n);
		h = l.x, g = l.y, _ = l.z;
	}
	let b = u / Bn, x = Math.abs(b - 1), S = U((y ? .14 : .24) * (x > .15 ? U(1 - (x - .15) * 1.4, .12, 1) : 1) * (n / .016 > 1 ? 1.35 : 1), .02, .45), C = Hn(h * (1 - S) + d.x * S, g * (1 - S) + d.y * S, _ * (1 - S) + d.z * S), w, T, E, D;
	if (typeof e.linAx == "number" && typeof e.linAy == "number") {
		let n = Un(e.linAx, e.linAy, t), r = typeof e.linAz == "number" ? -e.linAz : 0;
		w = U(-n.sx / Bn, -3, 3), T = U(-n.sy / Bn, -3, 3), E = U(-r / Bn, -3, 3), D = Math.hypot(w, T, E);
	} else {
		let e = s / Bn, t = c / Bn, n = l / Bn;
		w = U(C.x - e, -3, 3), T = U(C.y - t, -3, 3), E = U(C.z - n, -3, 3), D = Math.max(Math.hypot(w, T, E), x);
	}
	let O = Math.max(0, D - .04), ee = e.prevShakeG ?? 0, k = U(Math.max(O, ee * Math.exp(-n * 4.5)), 0, 4), A = Math.min(1, Math.hypot(C.x, C.y)), j = Math.atan2(C.x, C.y);
	return {
		tiltX: C.x,
		tiltY: C.y,
		joltX: w,
		joltY: T,
		shakeG: k,
		gravityX: C.x,
		gravityY: C.y,
		gravityZ: C.z,
		inPlaneGravityMag: A,
		gravityAngleRad: j,
		accelX: w,
		accelY: T,
		accelZ: E,
		angularVelZ: v
	};
}
function Zn(e) {
	return Xn(e);
}
function Qn(e, t, n = 0) {
	let r = U(e, -90, 90) * Vn, i = U(t, -180, 180) * Vn, a = Math.sin(r) * Math.cos(i) + Math.sin(r) * (1 - Math.abs(Math.cos(i))), o = Math.sin(i), s = Math.cos(i) * Math.cos(r), c = (Math.round(n / 90) * 90 % 360 + 360) % 360, l = a, u = o;
	c === 90 ? (l = -o, u = a) : c === 180 ? (l = -a, u = -o) : c === 270 && (l = o, u = -a);
	let d = Hn(l, u, s);
	return {
		gravityX: d.x,
		gravityY: d.y,
		gravityZ: d.z
	};
}
function $n(e, t, n = 0) {
	let r = U(e, -90, 90) * Vn, i = U(t, -180, 180) * Vn, a = Math.sin(r), o = Math.sin(i), s = (Math.round(n / 90) * 90 % 360 + 360) % 360;
	return s === 90 ? {
		tiltX: U(-o, -1, 1),
		tiltY: U(a, -1, 1)
	} : s === 180 ? {
		tiltX: U(-a, -1, 1),
		tiltY: U(-o, -1, 1)
	} : s === 270 ? {
		tiltX: U(o, -1, 1),
		tiltY: U(-a, -1, 1)
	} : {
		tiltX: U(a, -1, 1),
		tiltY: U(o, -1, 1)
	};
}
var er = class {
	state;
	statusListeners = /* @__PURE__ */ new Set();
	lastSampleAt = 0;
	started = !1;
	listenersAttached = !1;
	gestureHookAttached = !1;
	requesting = !1;
	lastStatusKey = "";
	simulatedTiltDeg = null;
	gravitySensor = null;
	linearSensor = null;
	gyroSensor = null;
	constructor() {
		let e = Gn(), t = typeof window < "u" && ("DeviceMotionEvent" in window || "DeviceOrientationEvent" in window || "GravitySensor" in window) ? qn() ? "prompt" : "granted" : "unsupported";
		this.state = {
			...zn,
			mobile: e,
			permission: t
		};
	}
	setSimulatedTilt(e, t = 0) {
		if (e === null || !Number.isFinite(e)) {
			this.simulatedTiltDeg = null, this.state.sensorSource === "simulated" && (this.state = {
				...zn,
				mobile: this.state.mobile,
				permission: this.state.permission
			}, this.emitStatusIfChanged());
			return;
		}
		let n = this.state.gravityX ?? this.state.tiltX, r = this.state.gravityY ?? this.state.tiltY, i = U(e, -180, 180) * Vn, a = U(t, -89, 89) * Vn, o = Math.cos(a), s = Hn(Math.sin(i) * o, Math.cos(i) * o, Math.sin(a));
		this.simulatedTiltDeg = e, this.lastSampleAt = typeof performance < "u" ? performance.now() : 0;
		let c = s.x - n, l = s.y - r, u = Math.hypot(c, l), d = U(c * 2.2, -2.5, 2.5), f = U(l * 2.2, -2.5, 2.5);
		this.state = {
			...this.state,
			active: !0,
			tiltX: s.x,
			tiltY: s.y,
			gravityX: s.x,
			gravityY: s.y,
			gravityZ: s.z,
			inPlaneGravityMag: Math.min(1, Math.hypot(s.x, s.y)),
			gravityAngleRad: Math.atan2(s.x, s.y),
			joltX: d,
			joltY: f,
			accelX: d,
			accelY: f,
			accelZ: 0,
			angularVelZ: U((c * r - l * n) * 8, -12, 12),
			shakeG: U(Math.max(u * 2.1, this.state.shakeG * .72), 0, 3.5),
			sensorSource: "simulated"
		}, this.emitStatusIfChanged();
	}
	getSimulatedTiltDeg() {
		return this.simulatedTiltDeg;
	}
	getState() {
		if (this.state.active && this.lastSampleAt > 0 && typeof performance < "u") {
			let e = (performance.now() - this.lastSampleAt) / 1e3;
			if (e > .25) {
				let t = Math.exp(-(e - .25) * 4.5);
				this.state.joltX *= t, this.state.joltY *= t, this.state.accelX = (this.state.accelX ?? this.state.joltX) * t, this.state.accelY = (this.state.accelY ?? this.state.joltY) * t, this.state.accelZ = (this.state.accelZ ?? 0) * t, this.state.angularVelZ = (this.state.angularVelZ ?? 0) * t, this.state.shakeG *= t;
			}
		}
		return this.state;
	}
	subscribe(e) {
		return this.statusListeners.add(e), e({ ...this.state }), () => {
			this.statusListeners.delete(e);
		};
	}
	emitStatusIfChanged() {
		let e = `${this.state.active}|${this.state.mobile}|${this.state.permission}|${this.state.sensorSource ?? "none"}`;
		if (e === this.lastStatusKey) return;
		this.lastStatusKey = e;
		let t = { ...this.state };
		for (let e of this.statusListeners) e(t);
	}
	applyComputedSample(e, t) {
		this.simulatedTiltDeg === null && (this.state.active = !0, this.state.permission = "granted", this.state.tiltX = e.tiltX, this.state.tiltY = e.tiltY, this.state.gravityX = e.gravityX, this.state.gravityY = e.gravityY, this.state.gravityZ = e.gravityZ, this.state.inPlaneGravityMag = e.inPlaneGravityMag, this.state.gravityAngleRad = e.gravityAngleRad, this.state.joltX = e.joltX, this.state.joltY = e.joltY, this.state.accelX = e.accelX, this.state.accelY = e.accelY, this.state.accelZ = e.accelZ, this.state.angularVelZ = e.angularVelZ, this.state.shakeG = e.shakeG, this.state.sensorSource = t, this.emitStatusIfChanged());
	}
	onGenericGravityReading = () => {
		let e = this.gravitySensor;
		if (!e || typeof e.x != "number" || typeof e.y != "number") return;
		let t = performance.now(), n = this.lastSampleAt > 0 ? (t - this.lastSampleAt) / 1e3 : .016;
		this.lastSampleAt = t;
		let r = this.linearSensor, i = this.gyroSensor, a = Xn({
			ax: e.x,
			ay: e.y,
			az: typeof e.z == "number" ? e.z : 0,
			linAx: typeof r?.x == "number" ? r.x : null,
			linAy: typeof r?.y == "number" ? r.y : null,
			linAz: typeof r?.z == "number" ? r.z : null,
			rotBetaDegS: typeof i?.x == "number" ? i.x / Vn : null,
			rotGammaDegS: typeof i?.y == "number" ? i.y / Vn : null,
			rotAlphaDegS: typeof i?.z == "number" ? i.z / Vn : null,
			orientationAngleDeg: Jn(),
			properAcceleration: !0,
			prevGravityX: this.state.gravityX ?? this.state.tiltX,
			prevGravityY: this.state.gravityY ?? this.state.tiltY,
			prevGravityZ: this.state.gravityZ ?? 0,
			prevShakeG: this.state.shakeG,
			dt: n
		});
		this.applyComputedSample(a, "generic-sensor");
	};
	onDeviceMotion = (e) => {
		if (this.simulatedTiltDeg !== null) return;
		let t = e.accelerationIncludingGravity ?? e.acceleration;
		if (!t) return;
		let n = t.x, r = t.y, i = t.z;
		if (typeof n != "number" || typeof r != "number") return;
		let a = performance.now();
		if (this.state.sensorSource === "generic-sensor" && a - this.lastSampleAt < 120) return;
		let o = this.lastSampleAt > 0 ? (a - this.lastSampleAt) / 1e3 : .016;
		this.lastSampleAt = a;
		let s = e.acceleration, c = e.rotationRate, l = Xn({
			ax: n,
			ay: r,
			az: typeof i == "number" ? i : 0,
			linAx: typeof s?.x == "number" ? s.x : null,
			linAy: typeof s?.y == "number" ? s.y : null,
			linAz: typeof s?.z == "number" ? s.z : null,
			rotAlphaDegS: typeof c?.alpha == "number" ? c.alpha : null,
			rotBetaDegS: typeof c?.beta == "number" ? c.beta : null,
			rotGammaDegS: typeof c?.gamma == "number" ? c.gamma : null,
			orientationAngleDeg: Jn(),
			properAcceleration: !(!e.accelerationIncludingGravity || Kn()),
			prevGravityX: this.state.gravityX ?? this.state.tiltX,
			prevGravityY: this.state.gravityY ?? this.state.tiltY,
			prevGravityZ: this.state.gravityZ ?? 0,
			prevShakeG: this.state.shakeG,
			dt: o
		});
		this.applyComputedSample(l, "devicemotion-fused");
	};
	onDeviceOrientation = (e) => {
		if (this.simulatedTiltDeg !== null || typeof e.gamma != "number" || typeof e.beta != "number") return;
		let t = performance.now();
		if (this.state.active && (this.state.sensorSource === "generic-sensor" || this.state.sensorSource === "devicemotion-fused") && t - this.lastSampleAt < 180) return;
		let n = this.state.gravityX ?? this.state.tiltX, r = this.state.gravityY ?? this.state.tiltY, i = this.state.gravityZ ?? 0, a = Qn(e.gamma, e.beta, Jn()), o = Hn(n * .72 + a.gravityX * .28, r * .72 + a.gravityY * .28, i * .72 + a.gravityZ * .28), s = o.x - n, c = o.y - r, l = this.lastSampleAt > 0 ? U((t - this.lastSampleAt) / 1e3, .008, .2) : .016;
		this.lastSampleAt = t, this.state.active = !0, this.state.permission = "granted", this.state.tiltX = o.x, this.state.tiltY = o.y, this.state.gravityX = o.x, this.state.gravityY = o.y, this.state.gravityZ = o.z, this.state.inPlaneGravityMag = Math.min(1, Math.hypot(o.x, o.y)), this.state.gravityAngleRad = Math.atan2(o.x, o.y), this.state.joltX = U(s * 2.5, -2.5, 2.5), this.state.joltY = U(c * 2.5, -2.5, 2.5), this.state.accelX = this.state.joltX, this.state.accelY = this.state.joltY, this.state.accelZ = 0, this.state.angularVelZ = U((s * r - c * n) / l, -12, 12), this.state.shakeG = U(Math.max(Math.hypot(s, c) * 3.2, this.state.shakeG * .85), 0, 3), this.state.sensorSource = "deviceorientation", this.emitStatusIfChanged();
	};
	onFirstUserGesture = () => {
		this.state.permission === "prompt" && this.requestPermission();
	};
	attachGenericSensors() {
		if (typeof window > "u") return;
		let e = window;
		try {
			if (typeof e.GravitySensor == "function") {
				let t = new e.GravitySensor({ frequency: 60 });
				t.addEventListener("reading", this.onGenericGravityReading), t.addEventListener("error", () => {
					try {
						t.stop();
					} catch {}
					this.gravitySensor = null;
				}), t.start(), this.gravitySensor = t;
			}
			if (typeof e.LinearAccelerationSensor == "function") {
				let t = new e.LinearAccelerationSensor({ frequency: 60 });
				t.addEventListener("error", () => {
					this.linearSensor = null;
				}), t.start(), this.linearSensor = t;
			}
			if (typeof e.Gyroscope == "function") {
				let t = new e.Gyroscope({ frequency: 60 });
				t.addEventListener("error", () => {
					this.gyroSensor = null;
				}), t.start(), this.gyroSensor = t;
			}
		} catch {
			this.gravitySensor = null, this.linearSensor = null, this.gyroSensor = null;
		}
	}
	detachGenericSensors() {
		for (let e of [
			this.gravitySensor,
			this.linearSensor,
			this.gyroSensor
		]) if (e) try {
			e.stop();
		} catch {}
		this.gravitySensor = null, this.linearSensor = null, this.gyroSensor = null;
	}
	attachSensorListeners() {
		this.listenersAttached || typeof window > "u" || (window.addEventListener("devicemotion", this.onDeviceMotion, { passive: !0 }), window.addEventListener("deviceorientation", this.onDeviceOrientation, { passive: !0 }), this.attachGenericSensors(), this.listenersAttached = !0);
	}
	detachGestureHook() {
		this.gestureHookAttached && typeof window < "u" && (window.removeEventListener("click", this.onFirstUserGesture), window.removeEventListener("touchend", this.onFirstUserGesture), this.gestureHookAttached = !1);
	}
	start() {
		this.started || typeof window > "u" || (this.started = !0, this.state.mobile = Gn(), this.state.permission === "unsupported" ? this.emitStatusIfChanged() : this.state.permission === "granted" ? (this.attachSensorListeners(), this.emitStatusIfChanged()) : (this.gestureHookAttached ||= (window.addEventListener("click", this.onFirstUserGesture, { passive: !0 }), window.addEventListener("touchend", this.onFirstUserGesture, { passive: !0 }), !0), this.emitStatusIfChanged()));
	}
	async requestPermission() {
		if (typeof window > "u") return "unsupported";
		if (this.state.permission === "granted" || this.state.permission === "unsupported" || this.requesting) return this.state.permission;
		this.requesting = !0;
		try {
			let e = window, t = e.DeviceMotionEvent, n = e.DeviceOrientationEvent, r = "granted";
			t && typeof t.requestPermission == "function" ? r = await t.requestPermission() : n && typeof n.requestPermission == "function" && (r = await n.requestPermission()), r === "granted" ? (this.state.permission = "granted", this.detachGestureHook(), this.attachSensorListeners()) : (this.state.permission = "denied", this.detachGestureHook());
		} catch {
			this.state.permission !== "granted" && (this.state.permission = "prompt");
		} finally {
			this.requesting = !1, this.emitStatusIfChanged();
		}
		return this.state.permission;
	}
	stop() {
		this.started && (this.started = !1, this.detachGestureHook(), this.detachGenericSensors(), this.listenersAttached && typeof window < "u" && (window.removeEventListener("devicemotion", this.onDeviceMotion), window.removeEventListener("deviceorientation", this.onDeviceOrientation), this.listenersAttached = !1), this.simulatedTiltDeg === null && (this.state.active = !1, this.state.sensorSource = "none"), this.emitStatusIfChanged());
	}
}, tr = [
	"maple",
	"oak",
	"birch",
	"ginkgo",
	"elm"
], nr = ["sakura", "magnolia"], rr = [
	{
		center: "#f59e0b",
		mid: "#ea580c",
		tip: "#991b1b",
		vein: "rgba(120, 38, 12, 0.72)",
		edge: "rgba(69, 10, 10, 0.55)",
		undersideCenter: "#d6a36c",
		undersideTip: "#a15a42"
	},
	{
		center: "#fde047",
		mid: "#f59e0b",
		tip: "#b45309",
		vein: "rgba(146, 64, 14, 0.68)",
		edge: "rgba(92, 40, 8, 0.48)",
		undersideCenter: "#e2c97a",
		undersideTip: "#b88346"
	},
	{
		center: "#fb923c",
		mid: "#dc2626",
		tip: "#7f1d1d",
		vein: "rgba(69, 10, 10, 0.7)",
		edge: "rgba(60, 14, 14, 0.56)",
		undersideCenter: "#cf7d59",
		undersideTip: "#8d413b"
	},
	{
		center: "#d97706",
		mid: "#9a3412",
		tip: "#451a03",
		vein: "rgba(67, 20, 7, 0.76)",
		edge: "rgba(41, 15, 6, 0.62)",
		undersideCenter: "#b48a5b",
		undersideTip: "#764d32"
	},
	{
		center: "#bef264",
		mid: "#eab308",
		tip: "#a16207",
		vein: "rgba(113, 63, 18, 0.65)",
		edge: "rgba(66, 32, 6, 0.44)",
		undersideCenter: "#c9cf8a",
		undersideTip: "#9c8649"
	}
], ir = [
	{
		center: "#fef2f2",
		mid: "#fbcfe8",
		tip: "#f472b6",
		vein: "rgba(219, 39, 119, 0.28)",
		edge: "rgba(190, 24, 93, 0.28)",
		undersideCenter: "#f9e6ee",
		undersideTip: "#e7a1c1"
	},
	{
		center: "#fff1f2",
		mid: "#fecdd3",
		tip: "#fb7185",
		vein: "rgba(225, 29, 72, 0.24)",
		edge: "rgba(190, 18, 60, 0.25)",
		undersideCenter: "#fae5e7",
		undersideTip: "#ea9da8"
	},
	{
		center: "#fefce8",
		mid: "#fce7f3",
		tip: "#e879f9",
		vein: "rgba(162, 28, 175, 0.22)",
		edge: "rgba(134, 25, 143, 0.24)",
		undersideCenter: "#f5ebf6",
		undersideTip: "#d6a4de"
	}
], ar = /* @__PURE__ */ new Map();
function or(e, t) {
	let n = t ? nr : tr;
	return n[Math.abs(Math.floor(e)) % n.length];
}
function sr(e, t) {
	let n = e === "sakura" || e === "magnolia" ? ir : rr;
	return n[Math.abs(Math.floor(t)) % n.length];
}
function cr(e, t, n) {
	if (e.beginPath(), t === "maple") e.moveTo(0, n * .62), e.lineTo(-n * .22, n * .44), e.lineTo(-n * .78, n * .52), e.lineTo(-n * .56, n * .22), e.lineTo(-n * .96, -n * .04), e.lineTo(-n * .46, -n * .18), e.lineTo(-n * .72, -n * .62), e.lineTo(-n * .28, -n * .48), e.lineTo(0, +-n), e.lineTo(n * .28, -n * .48), e.lineTo(n * .72, -n * .62), e.lineTo(n * .46, -n * .18), e.lineTo(n * .96, -n * .04), e.lineTo(n * .56, n * .22), e.lineTo(n * .78, n * .52), e.lineTo(n * .22, n * .44), e.closePath();
	else if (t === "oak") e.moveTo(0, n * .85), e.quadraticCurveTo(-n * .25, n * .68, -n * .48, n * .46), e.quadraticCurveTo(-n * .22, n * .34, -n * .68, n * .18), e.quadraticCurveTo(-n * .28, n * .05, -n * .74, -n * .22), e.quadraticCurveTo(-n * .3, -n * .36, -n * .52, -n * .64), e.quadraticCurveTo(-n * .22, -n * .74, 0, -n * .98), e.quadraticCurveTo(n * .22, -n * .74, n * .52, -n * .64), e.quadraticCurveTo(n * .3, -n * .36, n * .74, -n * .22), e.quadraticCurveTo(n * .28, n * .05, n * .68, n * .18), e.quadraticCurveTo(n * .22, n * .34, n * .48, n * .46), e.quadraticCurveTo(n * .25, n * .68, 0, n * .85), e.closePath();
	else if (t === "ginkgo") e.moveTo(0, n * .76), e.quadraticCurveTo(-n * .32, n * .42, -n * .88, -n * .24), e.quadraticCurveTo(-n * .96, -n * .72, -n * .44, -n * .88), e.quadraticCurveTo(-n * .15, -n * .92, -n * .05, -n * .56), e.lineTo(0, -n * .62), e.lineTo(n * .05, -n * .56), e.quadraticCurveTo(n * .15, -n * .92, n * .44, -n * .88), e.quadraticCurveTo(n * .96, -n * .72, n * .88, -n * .24), e.quadraticCurveTo(n * .32, n * .42, 0, n * .76), e.closePath();
	else if (t === "birch") {
		e.moveTo(0, n * .8);
		let t = [
			[-n * .42, n * .62],
			[-n * .38, n * .5],
			[-n * .62, n * .26],
			[-n * .52, n * .14],
			[-n * .64, -n * .12],
			[-n * .46, -n * .24],
			[-n * .48, -n * .52],
			[-n * .24, -n * .66],
			[0, -n * .98]
		];
		for (let [n, r] of t) e.lineTo(n, r);
		for (let n = t.length - 2; n >= 0; n--) e.lineTo(-t[n][0], t[n][1]);
		e.lineTo(0, n * .8), e.closePath();
	} else t === "elm" ? (e.moveTo(-n * .04, n * .8), e.quadraticCurveTo(-n * .66, n * .44, -n * .56, -n * .18), e.quadraticCurveTo(-n * .46, -n * .66, .03 * n, -n * .98), e.quadraticCurveTo(n * .52, -n * .58, n * .6, -n * .06), e.quadraticCurveTo(n * .62, n * .52, -n * .04, n * .8), e.closePath()) : t === "sakura" ? (e.moveTo(0, n * .84), e.bezierCurveTo(-n * .55, n * .45, -n * .72, -n * .35, -n * .38, -n * .86), e.lineTo(-n * .12, -n * .94), e.lineTo(0, -n * .72), e.lineTo(n * .12, -n * .94), e.lineTo(n * .38, -n * .86), e.bezierCurveTo(n * .72, -n * .35, n * .55, n * .45, 0, n * .84), e.closePath()) : (e.moveTo(0, n * .86), e.bezierCurveTo(-n * .62, n * .4, -n * .6, -n * .45, 0, -n * .96), e.bezierCurveTo(n * .6, -n * .45, n * .62, n * .4, 0, n * .86), e.closePath());
}
function lr(e, t, n, r, i) {
	let a = sr(t, n), o = t === "sakura" || t === "magnolia";
	e.save(), cr(e, t, r);
	let s = e.createRadialGradient(0, r * .35, r * .08, 0, -r * .15, r * 1.08);
	if (i ? (s.addColorStop(0, a.undersideCenter), s.addColorStop(1, a.undersideTip)) : (s.addColorStop(0, a.center), s.addColorStop(.56, a.mid), s.addColorStop(1, a.tip)), e.fillStyle = s, e.fill(), e.lineWidth = Math.max(.55, r * .045), e.strokeStyle = a.edge, e.stroke(), o) {
		e.save(), e.clip(), e.strokeStyle = a.vein, e.lineWidth = Math.max(.4, r * .03);
		for (let t = -2; t <= 2; t++) e.beginPath(), e.moveTo(0, r * .76), e.quadraticCurveTo(t * r * .14, r * .08, t * r * .19, -r * .68), e.stroke();
		e.restore();
	} else {
		e.save(), e.clip(), e.fillStyle = "rgba(69, 26, 3, 0.22)";
		let i = (n + 1) * 19 + t.length * 7;
		for (let t = 0; t < 5; t++) {
			let n = Math.sin(i + t * 2.4) * r * .42, a = Math.cos(i + t * 3.1) * r * .48 - r * .1;
			e.beginPath(), e.arc(n, a, r * .065, 0, Math.PI * 2), e.fill();
		}
		if (e.strokeStyle = a.vein, e.lineCap = "round", e.lineWidth = Math.max(.6, r * .055), e.beginPath(), e.moveTo(0, r * 1.12), e.quadraticCurveTo(r * .04, r * .3, 0, -r * .9), e.stroke(), e.lineWidth = Math.max(.45, r * .032), t === "maple") {
			let t = [
				[-r * .68, -r * .56],
				[r * .68, -r * .56],
				[-r * .86, -r * .04],
				[r * .86, -r * .04],
				[-r * .64, r * .42],
				[r * .64, r * .42]
			];
			for (let [n, i] of t) e.beginPath(), e.moveTo(0, r * .34), e.lineTo(n, i), e.stroke();
		} else if (t === "ginkgo") for (let t = -3; t <= 3; t++) e.beginPath(), e.moveTo(0, r * .68), e.lineTo(t * r * .22, -r * .72), e.stroke();
		else for (let t = -2; t <= 1; t++) {
			let n = t * r * .28 + r * .18;
			e.beginPath(), e.moveTo(0, n), e.lineTo(-r * .46, n - r * .24), e.moveTo(0, n), e.lineTo(r * .46, n - r * .24), e.stroke();
		}
		e.restore(), e.strokeStyle = a.edge, e.lineWidth = Math.max(.7, r * .065), e.lineCap = "round", e.beginPath(), e.moveTo(0, r * .64), e.quadraticCurveTo(r * .1, r * .92, r * .04, r * 1.15), e.stroke();
	}
	e.restore();
}
function ur(e, t, n) {
	if (typeof document > "u") return null;
	let r = Math.abs(Math.floor(t)) % 5, i = `${e}:${r}:${+!!n}`, a = ar.get(i);
	if (a) return a;
	let o = document.createElement("canvas");
	o.width = 64, o.height = 64;
	let s = o.getContext("2d");
	return s ? (s.translate(32, 31), lr(s, e, r, 23, n), ar.set(i, o), o) : null;
}
function dr(e, t, n, r) {
	let { species: i = "maple", paletteIdx: a = 0, size: o, rot: s, pitch: c = .2, roll: l = 0, alpha: u = .92, shadow: d = !1 } = r, f = Math.cos(c), p = Math.max(.22, Math.abs(f)), m = Math.max(.62, 1 - Math.abs(Math.sin(l)) * .28), h = f < -.15, g = Math.max(4, o * 2.55);
	d && (e.save(), e.translate(t + 1.4, n + 1.8), e.rotate(s), e.scale(m, p), e.fillStyle = `rgba(12, 8, 4, ${(u * .28).toFixed(3)})`, e.beginPath(), e.ellipse(0, 0, g * .42, g * .34, 0, 0, Math.PI * 2), e.fill(), e.restore()), e.save(), e.globalAlpha = Math.max(.05, Math.min(1, u)), e.translate(t, n), e.rotate(s), e.scale(m, p);
	let _ = ur(i, a, h);
	_ ? e.drawImage(_, -g * .5, -g * .5, g, g) : lr(e, i, a, o * .95, h), e.restore();
}
function fr(e, t, n, r, i, a, o, s = 0) {
	let c = t.length, l = 0;
	for (let e = 0; e < c; e++) {
		let n = t[e] ?? 0;
		n > l && (l = n);
	}
	if (l <= 1.2) return;
	e.beginPath(), e.moveTo(0, r);
	for (let n = 0; n < c; n++) e.lineTo(n * i, r - Math.max(0, (t[n] ?? 0) - 2));
	e.lineTo(n, r - Math.max(0, (t[c - 1] ?? 0) - 2)), e.lineTo(n, r), e.closePath();
	let u = e.createLinearGradient(0, r - Math.max(24, l), 0, r);
	a ? (u.addColorStop(0, o ? "rgba(131, 24, 67, 0.56)" : "rgba(244, 114, 182, 0.48)"), u.addColorStop(1, o ? "rgba(65, 11, 34, 0.88)" : "rgba(157, 23, 77, 0.72)")) : (u.addColorStop(0, o ? "rgba(120, 53, 15, 0.62)" : "rgba(146, 64, 14, 0.54)"), u.addColorStop(.5, o ? "rgba(69, 26, 3, 0.84)" : "rgba(92, 40, 8, 0.78)"), u.addColorStop(1, o ? "rgba(32, 14, 4, 0.94)" : "rgba(56, 24, 6, 0.88)")), e.fillStyle = u, e.fill();
	let d = Math.max(12, Math.round(i * 2));
	for (let l = 0; l < 3; l++) {
		let u = l === 0 ? .62 : l === 1 ? .84 : .97;
		for (let f = 4; f < n - 4; f += d) {
			let n = Math.min(c - 1, Math.max(0, Math.floor(f / i))), p = t[n] ?? 0;
			if (p < 2.5) continue;
			let m = l === 2 ? 1 : Math.min(8, Math.max(1, Math.floor(p / 18)));
			for (let t = 0; t < m; t++) {
				let i = n * 37 + l * 113 + t * 19, c = Math.sin(i * 1.7) * (d * .48), h = l === 2 ? .92 + Math.sin(i * 2.3) * .08 : (t + .35 + Math.cos(i * 1.9) * .25) / Math.max(1, m), g = r - Math.min(p, Math.max(3, p * h)), _ = l === 2 ? Math.sin(s * 2.1 + i) * .09 : 0, v = or(i, a), y = l === 2 ? 5.6 + i % 4 * 1.15 : 5 + i % 3 * 1.25;
				dr(e, f + c, g, {
					species: v,
					paletteIdx: i + l,
					size: y,
					rot: i * .73 % (Math.PI * 2) + _,
					pitch: l === 2 ? .25 + i % 5 * .12 : .4 + i % 4 * .14,
					roll: (i % 7 - 3) * .14,
					alpha: u,
					isDark: o,
					shadow: l === 2
				});
			}
		}
	}
}
// src/core/wordartContour.ts
var pr = 64, mr = /* @__PURE__ */ new Map(), hr = null;
function gr() {
	mr.clear();
}
function _r(e) {
	let t = e;
	return (t.webkitBackgroundClip || t.backgroundClip || "").toLowerCase();
}
function vr(e) {
	return _r(e).includes("text");
}
function yr(e) {
	let t = Number.parseInt(e, 10);
	if (Number.isFinite(t)) return t;
	let n = e.trim().toLowerCase();
	return n === "bold" || n === "bolder" ? 700 : 400;
}
function br(e) {
	let t = vr(e), n = e.backgroundColor?.trim().toLowerCase() ?? "";
	if (n !== "" && n !== "transparent" && !n.endsWith(", 0)") && !n.endsWith("/ 0)") || !t && e.backgroundImage && e.backgroundImage !== "none") return !0;
	let r = Number.parseFloat(e.borderTopWidth || "0") || 0, i = (e.borderTopStyle || "none").toLowerCase();
	return !!(r >= 1 && i !== "none" || e.boxShadow && e.boxShadow !== "none");
}
function xr(e) {
	let t = [];
	if (typeof document > "u" || typeof document.createTreeWalker != "function") {
		let n = (e) => {
			for (let r = 0; r < e.childNodes.length; r++) {
				let i = e.childNodes[r];
				i.nodeType === 3 ? t.push(i) : i.nodeType === 1 && n(i);
			}
		};
		return n(e), t;
	}
	let n = document.createTreeWalker(e, 4), r = n.nextNode();
	for (; r;) t.push(r), r = n.nextNode();
	return t;
}
function Sr(e) {
	let t = 0, n = e.children;
	for (let e = 0; e < n.length; e++) {
		let r = n[e], i = getComputedStyle(r);
		if ((i.display === "block" || i.display === "flex" || i.display === "grid") && (t++, t >= 1 && n.length > 1)) return !0;
	}
	return !1;
}
function Cr(e, t, n) {
	let r = e.hasAttribute("data-wfx-wordart") || e.hasAttribute("data-wfx-text") || e.classList.contains("wfx-wordart");
	if (t.width < 40 || t.height < 18 || t.height > 280) return !1;
	let i = (e.textContent ?? "").replace(/\s+/g, " ").trim().replace(/\s+/g, "").length;
	if (i < 2 || i > 64 || !r && (e.closest("button, a[href], [role=\"button\"], nav, .wfx-pill, .wfx-badge, .jb-frost-bar, .pill-brass, .btn-primary, .btn-secondary, .btn-call, .start-btn") || e.children.length > 0 && Sr(e) || br(n))) return !1;
	let a = Number.parseFloat(n.fontSize || "16") || 16, o = yr(n.fontWeight || "400"), s = vr(n), c = e.tagName.toUpperCase(), l = typeof e.className == "string" ? e.className.toLowerCase() : "", u = c === "H1" || c === "H2" || l.includes("wordart") || l.includes("font-display") || l.includes("display-title") || l.includes("hero-title") || l.includes("noisy");
	if (!r) {
		if (s) {
			if (a < 22 || o < 500) return !1;
		} else if (u) {
			if (a < 28 || o < 600) return !1;
		} else return !1;
	}
	let d = Number.parseFloat(n.lineHeight || ""), f = Number.isFinite(d) && d > 0 ? d : a * 1.15;
	return !(t.height > Math.max(a * 2.55, f * 2.35));
}
function wr(e, t, n = 4) {
	let r = e.length, i = new Float32Array(r), a = [], o = [];
	for (let s = 0; s < r; s++) {
		let c = e[s];
		if (c < 0) continue;
		a.push(s);
		let l = s > 0 ? e[s - 1] : -1, u = s + 1 < r ? e[s + 1] : -1, d = l < 0 || Math.abs(c - l) > 8, f = u < 0 || Math.abs(c - u) > 8;
		d && f ? i[s] = .72 : d ? i[s] = u >= 0 ? Math.max(-1.35, Math.min(1.35, (u - c) / n - .55)) : -.9 : f ? i[s] = l >= 0 ? Math.max(-1.35, Math.min(1.35, (c - l) / n + .55)) : .9 : i[s] = Math.max(-1.6, Math.min(1.6, (u - l) / (2 * n)));
		let p = t[s], m = s > 0 ? t[s - 1] : -1, h = s + 1 < r ? t[s + 1] : -1;
		p >= m - .5 && p >= h - .5 && o.push(s);
	}
	if (o.length === 0 && a.length > 0) {
		let e = Math.max(1, Math.floor(a.length / 8));
		for (let t = 0; t < a.length; t += e) o.push(a[t]);
	}
	return {
		binWidth: n,
		numBins: r,
		topProfile: e,
		bottomProfile: t,
		slopeProfile: i,
		solidBins: Uint16Array.from(a),
		dripAnchorBins: Uint16Array.from(o),
		glyphInkRatio: a.length / Math.max(1, r)
	};
}
function Tr(e, t, n, r = 4) {
	let i = Math.max(4, Math.ceil(t)), a = Math.max(4, Math.ceil(n)), o = Math.max(2, Math.ceil(t / r)), s = new Float32Array(o), c = new Float32Array(o);
	s.fill(-1), c.fill(-1);
	for (let t = 0; t < o; t++) {
		let o = Math.floor(t * r), l = Math.min(i, Math.ceil((t + 1) * r)), u = a + 1, d = -1, f = 0;
		for (let t = o; t < l; t++) for (let n = 0; n < a; n++) e(t, n) >= 42 && (f++, n < u && (u = n), n > d && (d = n));
		f >= 2 && d >= u && (s[t] = Math.max(0, Math.min(n - 2, u)), c[t] = Math.max(2, Math.min(n, d + 1)));
	}
	return wr(s, c, r);
}
function Er(e, t, n, r, i = 4) {
	let a = Math.max(2, Math.ceil(t / i)), o = new Float32Array(a), s = new Float32Array(a);
	o.fill(-1), s.fill(-1);
	for (let t = 0; t < e.length; t++) {
		let c = e[t];
		if (!c.char.trim()) continue;
		let l = "SOoCcGQD0896ae".includes(c.char), u = c.char === c.char.toUpperCase() || "bdfhklti".includes(c.char), d = "gjpqyQ".includes(c.char), f = Math.max(1, c.rw * .08), p = c.rx + f, m = c.rx + Math.max(f + 2, c.rw - f), h = Math.max(0, Math.floor(p / i)), g = Math.min(a - 1, Math.floor(m / i)), _ = u ? Math.max(0, c.ry + c.rh * .12) : Math.max(0, c.ry + c.rh * .3), v = d ? Math.min(n, c.ry + c.rh * .94) : Math.min(n, c.ry + Math.max(r * .72, c.rh * .78)), y = (p + m) * .5, b = Math.max(1, (m - p) * .5);
		for (let e = h; e <= g; e++) {
			let t = (e + .5) * i, n = Math.min(1, Math.abs(t - y) / b), a = l ? n * n * Math.min(r * .24, 9) : 0, c = l ? n * n * Math.min(r * .2, 7) : 0, u = Math.min(v - 3, _ + a), d = Math.max(u + 3, v - c);
			(o[e] < 0 || u < o[e]) && (o[e] = u), (s[e] < 0 || d > s[e]) && (s[e] = d);
		}
	}
	return wr(o, s, i);
}
function Dr(e, t, n) {
	let r = t.toLowerCase();
	return r === "uppercase" ? e.toUpperCase() : r === "lowercase" ? e.toLowerCase() : r === "capitalize" && n ? e.toUpperCase() : e;
}
function Or(e, t, n = "none") {
	let r = xr(e), i = [];
	if (r.length === 0 || typeof document > "u" || typeof document.createRange != "function") return i;
	let a = document.createRange(), o = !0;
	for (let e = 0; e < r.length; e++) {
		let s = r[e], c = s.nodeValue ?? "";
		for (let e = 0; e < c.length; e++) {
			let r = c[e];
			if (/\s/.test(r)) {
				o = !0;
				continue;
			}
			a.setStart(s, e), a.setEnd(s, e + 1);
			let l = a.getBoundingClientRect();
			l.width >= .5 && l.height >= 2 && i.push({
				char: Dr(r, n, o),
				rx: l.left - t.left,
				ry: l.top - t.top,
				rw: l.width,
				rh: l.height
			}), o = !1;
		}
	}
	return i;
}
function kr(e, t, n, r = 4) {
	if (t < 8 || n < 8) return null;
	let i = getComputedStyle(e), a = (e.textContent ?? "").replace(/\s+/g, " ").trim();
	if (!a) return null;
	let o = `${i.fontStyle || "normal"} ${i.fontWeight || "700"} ${i.fontSize || "32px"} ${i.fontFamily || "sans-serif"}`, s = `${a}|${o}|${i.letterSpacing || "normal"}|${i.textTransform || "none"}|${Math.round(t)}x${Math.round(n)}|${r}`, c = mr.get(s);
	if (c) return c;
	let l = e.getBoundingClientRect(), u = Number.parseFloat(i.fontSize || "32") || 32, d = Or(e, l, i.textTransform || "none");
	if (d.length === 0) return null;
	let f = null;
	if (typeof document < "u") {
		hr ||= document.createElement("canvas");
		let e = Math.min(1800, Math.max(8, Math.ceil(t))), i = e / Math.max(1, t), a = Math.min(340, Math.max(8, Math.ceil(n) + 8));
		hr.width !== e && (hr.width = e), hr.height !== a && (hr.height = a);
		let s = hr.getContext("2d", { willReadFrequently: !0 });
		if (s) {
			s.clearRect(0, 0, e, a), s.save(), i < .999 && s.scale(i, 1), s.font = o, s.fillStyle = "#ffffff", s.textBaseline = "alphabetic", s.textAlign = "left";
			for (let e = 0; e < d.length; e++) {
				let t = d[e], n = s.measureText(t.char), r = typeof n.fontBoundingBoxAscent == "number" && n.fontBoundingBoxAscent > 0 ? n.fontBoundingBoxAscent : n.actualBoundingBoxAscent || u * .78, i = typeof n.fontBoundingBoxDescent == "number" ? n.fontBoundingBoxDescent : n.actualBoundingBoxDescent || u * .22, a = 4 + t.ry + t.rh * .5 + (r - i) * .5;
				s.fillText(t.char, t.rx, a);
			}
			s.restore();
			try {
				let o = s.getImageData(0, 0, e, a).data, c = Tr((t, n) => o[(n * e + t) * 4 + 3] ?? 0, e, a, r * i);
				if (c.solidBins.length >= 2) {
					let e = Math.max(2, Math.ceil(t / r)), i = new Float32Array(e), a = new Float32Array(e);
					i.fill(-1), a.fill(-1);
					for (let t = 0; t < e; t++) {
						let r = Math.min(c.numBins - 1, Math.floor(t * c.numBins / e)), o = c.topProfile[r], s = c.bottomProfile[r];
						if (o >= 0 && s >= 0) {
							let e = Math.max(0, Math.min(n - 2, o - 4)), r = Math.max(e + 2, Math.min(n, s - 4));
							i[t] = e, a[t] = r;
						}
					}
					f = wr(i, a, r);
				}
			} catch {
				f = null;
			}
		}
	}
	if (f ||= Er(d, t, n, u, r), !f || f.solidBins.length < 2) return null;
	if (mr.size >= pr) {
		let e = mr.keys().next().value;
		e !== void 0 && mr.delete(e);
	}
	return mr.set(s, f), f;
}
// src/core/surfacePhysics.ts
var Ar = 4, jr = (/* @__PURE__ */ "[data-wfx-circle],.wfx-circle,[data-jb-hero-logo],[data-wfx-triangle],.wfx-triangle,[data-wfx-pill],.wfx-pill,[data-jb-frost-pill],.jb-frost-bar,[data-wfx-surface],.wfx-surface,.glass-panel,.card-raised,.bg-brand-dark-surface,.ft-pill,.ft-nav-panel,.security-panel,.wxpill,[data-wfx-header],header.wfx-header,header.jb-frost-header,.ft-glass-bar,header,[data-wfx-temp-frost],[data-sensor-frost],.jb-sensor-frost,button:not([data-wfx-ignore])".split(",")).join(","), Mr = "[data-wfx-wordart],[data-wfx-text],.wfx-wordart,h1,h2,h1 span,h2 span,[class*=\"wordart\"],[class*=\"font-display\"],[class*=\"pointer\"],[id*=\"pointer\" i]", Nr = "button:not([data-wfx-ignore]),[role=\"button\"]:not([data-wfx-ignore]),a[href][class*=\"btn\"]:not([data-wfx-ignore]),[class*=\"pill\"]:not([data-wfx-ignore])", Pr = (/* @__PURE__ */ "header.nav.button.a[href].img.canvas.form.section.article.aside.h1.h2.[role=\"button\"].[role=\"banner\"].[role=\"region\"].[class*=\"card\"].[class*=\"panel\"].[class*=\"btn\"].[class*=\"pill\"].[class*=\"badge\"].[class*=\"avatar\"].[class*=\"logo\"].[class*=\"header\"].[class*=\"setup\"].[class*=\"box\"].[class*=\"banner\"].[class*=\"wheel\"].[class*=\"tile\"].[class*=\"widget\"].[class*=\"surface\"].[class*=\"wordart\"].[class*=\"font-display\"].[class*=\"pointer\"].[id*=\"pointer\" i]".split(".")).join(",");
function Fr(e) {
	if (!e) return 0;
	let t = e.trim().toLowerCase();
	if (!t || t === "transparent" || t === "none") return 0;
	let n = t.match(/\/\s*([\d.]+)(%?)\s*\)$/);
	if (n) {
		let e = Number.parseFloat(n[1]);
		return Number.isFinite(e) ? n[2] === "%" ? Math.max(0, Math.min(1, e / 100)) : Math.max(0, Math.min(1, e)) : 1;
	}
	let r = t.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\s*\)$/);
	if (r) {
		let e = Number.parseFloat(r[1]);
		return Number.isFinite(e) ? Math.max(0, Math.min(1, e)) : 1;
	}
	if (t.startsWith("rgb(") || t.startsWith("hsl(")) return 1;
	if (t.startsWith("#")) {
		if (t.length === 9) {
			let e = Number.parseInt(t.slice(7, 9), 16);
			return Number.isFinite(e) ? e / 255 : 1;
		}
		if (t.length === 5) {
			let e = Number.parseInt(t.slice(4, 5), 16);
			return Number.isFinite(e) ? e / 15 : 1;
		}
		return 1;
	}
	return 1;
}
function Ir(e) {
	let t = e.tagName.toUpperCase(), n = e.zIndex ? Number.parseInt(e.zIndex, 10) : NaN;
	if (Number.isFinite(n) && n < 0) return !1;
	if (t === "CANVAS") return !0;
	let r = (e.webkitBackgroundClip || e.backgroundClip || "").toLowerCase().includes("text"), i = !r && Fr(e.backgroundColor) >= .08, a = !r && !!(e.backgroundImage && e.backgroundImage !== "none"), o = Number.parseFloat(e.borderTopWidth ?? e.borderWidth ?? "0") || 0, s = (e.borderTopStyle ?? e.borderStyle ?? "none").toLowerCase(), c = e.borderTopColor ?? e.borderColor ?? "transparent", l = o >= 1 && s !== "none" && Fr(c) >= .08, u = !!(e.boxShadow && e.boxShadow !== "none"), d = e.backdropFilter || e.webkitBackdropFilter || "";
	return t === "IMG" ? typeof e.naturalWidth == "number" && e.naturalWidth === 0 ? i || a || l || u : !0 : i || a || l || u || !!(d && d !== "none");
}
function Lr(e, t, n) {
	if (!e) return 0;
	let r = e.trim();
	if (!r) return 0;
	let i = r.split(/\s+/), a = (e, t) => {
		let n = Number.parseFloat(e);
		return !Number.isFinite(n) || n <= 0 ? 0 : e.endsWith("%") ? n / 100 * t : n;
	};
	if (i.length >= 2) {
		let e = a(i[0], t), r = a(i[1], n);
		return Math.max(0, Math.min(e, r));
	}
	return a(i[0], Math.min(t, n));
}
function Rr(e) {
	if (e.explicitKind) return e.explicitKind;
	let t = e.tagName.toUpperCase();
	if (t === "HEADER" || e.fixed && e.top <= 16 && e.width >= e.viewportWidth * .72 && e.height <= 260) return "header";
	let n = Math.min(e.width, e.height), r = e.width / Math.max(1, e.height), i = e.borderTopLeftRadius, a = e.borderTopRightRadius ?? i, o = e.borderBottomLeftRadius ?? i, s = e.borderBottomRightRadius ?? i, c = Math.min(i, a, o, s);
	return n >= 36 && e.width <= Math.min(e.viewportWidth * .85, 680) && r >= .84 && r <= 1.18 && c >= n * .42 ? "circle" : (t === "BUTTON" || t === "A" || e.role === "button") && e.height <= 64 || e.height <= 56 && i >= Math.min(e.height * .28, 10) ? "pill" : "rect";
}
function zr(e) {
	return e.hasAttribute("data-wfx-triangle") || e.classList.contains("wfx-triangle") ? "triangle" : e.hasAttribute("data-wfx-wordart") || e.hasAttribute("data-wfx-text") || e.classList.contains("wfx-wordart") ? "wordart" : e.hasAttribute("data-wfx-circle") || e.classList.contains("wfx-circle") || e.hasAttribute("data-jb-hero-logo") ? "circle" : e.hasAttribute("data-wfx-header") || e.classList.contains("wfx-header") || e.classList.contains("jb-frost-header") || e.classList.contains("ft-glass-bar") || e.tagName === "HEADER" ? "header" : e.hasAttribute("data-wfx-temp-frost") || e.classList.contains("wfx-temp-frost") || e.hasAttribute("data-sensor-frost") || e.classList.contains("jb-sensor-frost") || e.hasAttribute("data-wfx-surface") || e.classList.contains("wfx-surface") || e.classList.contains("glass-panel") || e.classList.contains("card-raised") || e.classList.contains("bg-brand-dark-surface") || e.classList.contains("ft-nav-panel") || e.classList.contains("security-panel") ? "rect" : e.hasAttribute("data-wfx-pill") || e.classList.contains("wfx-pill") || e.hasAttribute("data-jb-frost-pill") || e.classList.contains("jb-frost-bar") || e.classList.contains("ft-pill") || e.classList.contains("wxpill") ? "pill" : null;
}
function Br(e) {
	let t = zr(e);
	if (t) return t;
	let n = e.getBoundingClientRect(), r = getComputedStyle(e), i = typeof window < "u" ? Math.max(1, window.innerWidth) : 1280, a = Lr(r.borderTopLeftRadius, n.width, n.height), o = Lr(r.borderTopRightRadius, n.width, n.height) || a, s = Lr(r.borderBottomLeftRadius, n.width, n.height) || a, c = Lr(r.borderBottomRightRadius, n.width, n.height) || o;
	return Rr({
		tagName: e.tagName,
		width: n.width,
		height: n.height,
		top: n.top,
		viewportWidth: i,
		fixed: Hr(e),
		borderTopLeftRadius: a,
		borderTopRightRadius: o,
		borderBottomLeftRadius: s,
		borderBottomRightRadius: c,
		role: e.getAttribute("role"),
		explicitKind: null
	});
}
function Vr(n, r) {
	let a = Math.max(4, Math.ceil(n / 4)), o = e(`collider-${r}`), s = t(o);
	return {
		binWidth: 4,
		snowBins: new Float32Array(a),
		drips: [],
		icicles: [],
		leaves: [],
		lastWidth: n,
		seed: o,
		thermalBias: .72 + s() * .58,
		roughness: .75 + s() * .5,
		driftProfile: i(64, o, 5 / 3),
		frostKey: "",
		sinterAgeSec: 2,
		snowDensityKgM3: 110,
		lwc: 0,
		crustStrength: 0,
		albedo: .84,
		wetness: 0,
		pollenDust: 0,
		rimeNeedles: [],
		sloughCooldown: 0,
		edgeSpillAccum: 0
	};
}
function Hr(e) {
	let t = e;
	for (; t && t !== document.documentElement;) {
		let e = getComputedStyle(t).position;
		if (e === "fixed" || e === "sticky") return !0;
		t = t.parentElement;
	}
	return !1;
}
function Ur(e, t) {
	if (t < 0 || t > e.width || e.kind === "header") return null;
	let n;
	if (e.kind === "triangle" && e.triangle) {
		let r = t / Math.max(1, e.width);
		if (r < e.triangle.topLeftFrac || r > e.triangle.topRightFrac) return null;
		n = e.top + e.triangle.topYFrac * e.height;
	} else if (e.kind === "wordart" && e.wordart) {
		let r = Math.max(0, Math.min(e.wordart.numBins - 1, Math.floor(t / e.wordart.binWidth))), i = e.wordart.topProfile[r] ?? -1;
		if (i < 0) return null;
		n = e.top + i;
	} else if (e.kind === "circle") {
		let r = e.radius, i = t - r;
		if (Math.abs(i) > r * .92) return null;
		let a = Math.sqrt(Math.max(0, r * r - i * i));
		n = e.cy - a;
	} else {
		let r = e.borderRadius;
		if (r > 1.5) {
			if (t < r) {
				let i = r - t, a = Math.sqrt(Math.max(0, r * r - i * i));
				n = e.top + (r - a);
			} else if (t > e.width - r) {
				let i = t - (e.width - r), a = Math.sqrt(Math.max(0, r * r - i * i));
				n = e.top + (r - a);
			} else n = e.top;
		} else n = e.top;
	}
	if (e.occluders && e.occluders.length > 0) {
		let r = e.left + t;
		for (let t = 0; t < e.occluders.length; t++) {
			let i = e.occluders[t];
			if (i.triangle) {
				if (mi(r, n, i, 2.5) || mi(r, n - 6, i, 2.5)) return null;
			} else {
				if (n < i.top - 2 || n > i.bottom + 2) continue;
				if (r >= i.left - 2 && r <= i.right + 2) return null;
			}
		}
	}
	return n;
}
function Wr(e, t) {
	if (t < 0 || t > e.width) return null;
	if (e.kind === "triangle" && e.triangle) {
		let n = e.triangle.tipXFrac * e.width;
		return Math.abs(t - n) > Math.max(4, e.width * .14) ? null : e.top + e.triangle.tipYFrac * e.height - .5;
	}
	if (e.kind === "header") return t < 4 || t > e.width - 4 ? null : e.bottom - .5;
	if (e.kind === "wordart" && e.wordart) {
		let n = Math.max(0, Math.min(e.wordart.numBins - 1, Math.floor(t / e.wordart.binWidth))), r = e.wordart.bottomProfile[n] ?? -1;
		return r < 0 ? null : e.top + r - .5;
	}
	if (e.kind === "circle") {
		let n = e.radius, r = t - n;
		if (Math.abs(r) > n * .58) return null;
		let i = Math.sqrt(Math.max(0, n * n - r * r));
		return e.cy + i - .8;
	}
	let n = e.borderBottomRadius;
	if (n > 1.5) {
		let r = n * .38;
		if (t < r || t > e.width - r) return null;
		if (t < n) {
			let r = n - t, i = Math.sqrt(Math.max(0, n * n - r * r));
			return e.bottom - (n - i) - .5;
		}
		if (t > e.width - n) {
			let r = t - (e.width - n), i = Math.sqrt(Math.max(0, n * n - r * r));
			return e.bottom - (n - i) - .5;
		}
	}
	return e.bottom - .5;
}
function Gr(e, t) {
	if (e.kind === "triangle" && e.triangle) return e.triangle.tipXFrac * e.width;
	if (e.kind === "wordart" && e.wordart) {
		let n = e.wordart.dripAnchorBins.length > 0 ? e.wordart.dripAnchorBins : e.wordart.solidBins;
		if (n.length > 0) {
			let r = n[Math.floor(Math.random() * n.length)];
			if (t != null && Math.random() < .72) {
				let i = Math.floor((t - e.left) / e.wordart.binWidth), a = 1e400;
				for (let e = 0; e < n.length; e++) {
					let t = n[e], o = Math.abs(t - i);
					o < a && (a = o, r = t);
				}
			}
			return (r + .5) * e.wordart.binWidth;
		}
	}
	let n = 8, r = Math.max(8, e.width - 8);
	if (e.kind === "circle") {
		let t = e.radius * .48;
		n = t, r = Math.max(t + 4, e.width - t);
	} else if (e.kind !== "header") {
		let t = Math.max(8, e.borderBottomRadius * .58);
		n = Math.min(e.width * .45, t), r = Math.max(n + 4, e.width - t);
	}
	let i = n + Math.random() * (r - n);
	return t == null ? i : Math.max(n, Math.min(r, t - e.left)) * .65 + i * .35;
}
function Kr(e, t, n) {
	let r = e.state.snowBins.length;
	if (r <= 2) return n;
	let i = (t + .5) * e.state.binWidth;
	if (e.occluders && e.occluders.length > 0 && Ur(e, i) === null) return 0;
	let a = (t + .5) / r, o = e.state.driftProfile, s = o ? .78 + ((o[Math.min(o.length - 1, Math.floor(a * o.length))] ?? 0) + 1) * .24 : 1, c = e.state.thermalBias ?? 1, l = n * s * c;
	if (e.kind === "triangle" && e.triangle) {
		let t = i / Math.max(1, e.width);
		if (t < e.triangle.topLeftFrac || t > e.triangle.topRightFrac) return 0;
		let n = Math.max(.1, e.triangle.topRightFrac - e.triangle.topLeftFrac), r = (t - e.triangle.topLeftFrac) / n, a = Math.sin(Math.PI * r);
		return Math.min(6.5, l * .42, Math.max(2.5, e.width * .14)) * (.45 + .55 * a);
	}
	if (e.kind === "wordart" && e.wordart) {
		let n = e.wordart.topProfile, i = e.wordart.bottomProfile, a = n[t] ?? -1;
		if (a < 0) return 0;
		let o = Math.max(6, (i[t] ?? e.height) - a), s = Math.min(l * .68, Math.max(4.5, o * .28));
		e.topClearance !== void 0 && (s = Math.min(s, e.topClearance < 2 ? 0 : Math.max(Math.min(6, e.topClearance - 1), e.topClearance - 2)));
		let c = t > 0 ? n[t - 1] ?? -1 : -1, u = t + 1 < r ? n[t + 1] ?? -1 : -1, d = c < 0 || Math.abs(a - c) > 7, f = u < 0 || Math.abs(a - u) > 7;
		return d && f ? s * .52 : d || f ? s * .64 : s;
	}
	if ((e.kind === "pill" || e.height < 52) && (l = Math.min(l, Math.max(4, e.height * .34))), e.topClearance !== void 0) {
		if (e.topClearance < 2.5) return 0;
		let t = e.kind === "pill" ? Math.max(Math.min(5.5, e.topClearance - 1.5), e.topClearance - 3) : Math.max(0, e.topClearance - 3);
		l = Math.min(l, t);
	}
	if (l <= 0) return 0;
	if (e.kind === "circle") {
		let t = e.radius, n = Math.abs(i - t) / Math.max(1, t * .88);
		if (n >= 1) return 0;
		let r = Math.sqrt(Math.max(0, 1 - n * n));
		return l * r * r;
	}
	if (e.kind === "pill" || e.borderRadius >= 12) {
		let t = Math.max(12, e.borderRadius, Math.min(20, e.width * .14)), n = Math.min(i, e.width - i), r = Math.min(1, n / Math.max(1, t));
		return l * r ** .7;
	}
	let u = Math.min(10, e.width * .06), d = Math.min(i, e.width - i), f = Math.min(1, d / Math.max(1, u));
	return l * (.45 + .55 * f);
}
var qr = /* @__PURE__ */ new Set([
	"INPUT",
	"SELECT",
	"TEXTAREA",
	"CODE",
	"KBD",
	"SCRIPT",
	"STYLE",
	"SVG",
	"PATH",
	"OPTION"
]);
function Jr(e) {
	return e.classList.contains("wfx-webgl-canvas") || e.classList.contains("wfx-air-canvas") || e.classList.contains("wfx-surface-canvas") || e.classList.contains("wfx-ambient-canvas") || e.id === "wfxMountRoot";
}
function Yr(e) {
	return !!(Jr(e) || e.closest(".wfx-basin-bar, .wfx-studio-badge, .wfx-studio-panel, .wfx-wp-screen, .wfx-attribution"));
}
function Xr(e) {
	return e.hasAttribute("data-wfx-triangle") || e.hasAttribute("data-wfx-wordart") || e.hasAttribute("data-wfx-text") || e.hasAttribute("data-wfx-circle") || e.hasAttribute("data-wfx-pill") || e.hasAttribute("data-wfx-surface") || e.hasAttribute("data-wfx-header") || e.hasAttribute("data-wfx-temp-frost") || e.hasAttribute("data-sensor-frost") || e.hasAttribute("data-jb-hero-logo") || e.hasAttribute("data-jb-frost-pill") || e.classList.contains("wfx-triangle") || e.classList.contains("wfx-wordart") || e.classList.contains("wfx-circle") || e.classList.contains("wfx-pill") || e.classList.contains("wfx-surface") || e.classList.contains("wfx-header") || e.classList.contains("wfx-temp-frost") || e.classList.contains("jb-sensor-frost") || e.classList.contains("jb-frost-bar") || e.classList.contains("jb-frost-header");
}
function Zr(e, t) {
	let n = Number.parseInt(t.zIndex, 10);
	if (Number.isFinite(n)) return n;
	let r = e.parentElement;
	for (; r && r !== document.documentElement;) {
		let e = Number.parseInt(getComputedStyle(r).zIndex, 10);
		if (Number.isFinite(e)) return e;
		r = r.parentElement;
	}
	return 0;
}
function Qr(e, t) {
	let n = /pointer/i.test(e.id) || typeof e.className == "string" && /pointer/i.test(e.className), r = e.tagName === "SVG" ? e : typeof e.querySelector == "function" ? e.querySelector("svg") : null;
	if (!r || t.width < 16 || t.height < 16 || t.width > 160 || t.height > 160) return null;
	let i = typeof r.querySelector == "function" ? r.querySelector("polygon") : null;
	if (i) {
		let e = (i.getAttribute("points") || "").trim().split(/[\s,]+/).map((e) => Number.parseFloat(e)).filter((e) => Number.isFinite(e));
		if (e.length >= 6) {
			let n = (r.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map((e) => Number.parseFloat(e)).filter((e) => Number.isFinite(e)), i = n.length === 4 ? n[0] : 0, a = n.length === 4 ? n[1] : 0, o = n.length === 4 && n[2] > 0 ? n[2] : Number.parseFloat(r.getAttribute("width") || "") || t.width, s = n.length === 4 && n[3] > 0 ? n[3] : Number.parseFloat(r.getAttribute("height") || "") || t.height, c = [];
			for (let t = 0; t + 1 < e.length; t += 2) c.push({
				fx: Math.max(0, Math.min(1, (e[t] - i) / Math.max(1, o))),
				fy: Math.max(0, Math.min(1, (e[t + 1] - a) / Math.max(1, s)))
			});
			if (c.length >= 3) {
				c.sort((e, t) => e.fy - t.fy);
				let e = c[0].fy, t = c[c.length - 1].fy, n = c.filter((t) => t.fy <= e + .14), r = c.filter((e) => e.fy >= t - .14);
				if (n.length >= 2 && r.length === 1) {
					n.sort((e, t) => e.fx - t.fx);
					let i = n[0].fx, a = n[n.length - 1].fx;
					if (a - i >= .45) return {
						topLeftFrac: i,
						topRightFrac: a,
						topYFrac: e,
						tipXFrac: r[0].fx,
						tipYFrac: t
					};
				}
			}
		}
	}
	return n ? {
		topLeftFrac: .04,
		topRightFrac: .96,
		topYFrac: 0,
		tipXFrac: .5,
		tipYFrac: 1
	} : null;
}
function $r(e) {
	let t = e.clipPath;
	if (t && (t === "inset(100%)" || t === "circle(0px)" || t === "polygon(0px 0px)")) return !0;
	let n = e.transform;
	if (n && n !== "none") {
		let e = n.match(/^matrix\(\s*([^,]+),\s*([^,]+),\s*([^,]+),\s*([^,]+),/);
		if (e) {
			let t = Number.parseFloat(e[1]), n = Number.parseFloat(e[2]), r = Number.parseFloat(e[3]), i = Number.parseFloat(e[4]);
			if (Math.hypot(t, n) < .05 || Math.hypot(r, i) < .05) return !0;
		}
	}
	return !1;
}
function ei(e, t, n, r, i, a) {
	let o = [], s = e, c = null, l = (e) => {
		a.set(e, {
			hidden: !0,
			clip: null
		});
		for (let e = 0; e < o.length; e++) a.set(o[e].el, {
			hidden: !0,
			clip: null
		});
	};
	for (; s && s !== document.documentElement;) {
		let t = a.get(s);
		if (t) {
			if (t.hidden) return l(s), !1;
			c = t.clip ? { ...t.clip } : null;
			break;
		}
		if (s.hasAttribute("hidden") || s.hasAttribute("inert") || s.getAttribute("aria-hidden") === "true") return l(s), !1;
		let n = getComputedStyle(s);
		if (n.display === "none" || n.visibility === "hidden" || n.visibility === "collapse" || (Number.parseFloat(n.opacity) || 0) < .12 || $r(n)) return l(s), !1;
		let r = null;
		if (s !== e) {
			let e = n.overflowX, t = n.overflowY;
			if (e === "hidden" || e === "clip" || e === "scroll" || e === "auto" || t === "hidden" || t === "clip" || t === "scroll" || t === "auto") {
				let e = s.getBoundingClientRect();
				r = {
					left: e.left,
					top: e.top,
					right: e.right,
					bottom: e.bottom
				};
			}
		}
		o.push({
			el: s,
			ownClip: r
		}), s = s.parentElement;
	}
	let u = c ? { ...c } : {
		left: 0,
		top: -360,
		right: n,
		bottom: r + 360
	};
	for (let e = o.length - 1; e >= 0; e--) {
		let t = o[e];
		t.ownClip && (u.left = Math.max(u.left, t.ownClip.left), u.top = Math.max(u.top, t.ownClip.top), u.right = Math.min(u.right, t.ownClip.right), u.bottom = Math.min(u.bottom, t.ownClip.bottom)), a.set(t.el, {
			hidden: !1,
			clip: { ...u }
		});
	}
	return !(t.bottom <= u.top + 4 || t.top >= u.bottom - 4 || t.right <= u.left + 4 || t.left >= u.right - 4 || i !== "header" && t.top < u.top - 4);
}
function ti(e, t, n, r, i, a = 6, o = !1) {
	if (typeof document > "u" || typeof document.elementsFromPoint != "function" || t.bottom <= 2 || t.top >= i - 2) return !0;
	let s = n.pointerEvents === "none", c = Math.max(1, Math.min(i - 1, Math.min(t.bottom - 2, t.top + Math.min(8, t.height * .25)))), l = Math.max(1, Math.min(i - 1, Math.min(t.bottom - 2, t.top + Math.min(20, t.height * .45)))), u = a <= 3 || c === l ? [c] : [c, l], d = a <= 2 ? [Math.max(1, Math.min(r - 1, t.left + t.width * .34)), Math.max(1, Math.min(r - 1, t.left + t.width * .66))] : [
		Math.max(1, Math.min(r - 1, t.left + t.width * .22)),
		Math.max(1, Math.min(r - 1, t.left + t.width * .5)),
		Math.max(1, Math.min(r - 1, t.left + t.width * .78))
	], f = 0;
	for (let t = 0; t < u.length; t++) {
		let n = u[t];
		for (let t = 0; t < d.length; t++) {
			if (f >= a) return !1;
			f++;
			let r = d[t], i = document.elementsFromPoint(r, n), c = null;
			for (let e = 0; e < i.length; e++) {
				let t = i[e];
				if (!Jr(t)) {
					c = t;
					break;
				}
			}
			if (c && (c === e || e.contains(c) || (s || o || e.tagName === "CANVAS") && e.parentElement && (c === e.parentElement || e.parentElement.contains(c)))) return !0;
		}
	}
	return !1;
}
function ni(e) {
	for (let t = 0; t < e.length; t++) {
		let n = e[t];
		if (n.kind === "header") {
			n.topClearance = void 0;
			continue;
		}
		let r = Math.max(0, n.top);
		for (let i = 0; i < e.length; i++) {
			if (t === i) continue;
			let a = e[i];
			a.bottom > n.top + 4 || Math.min(n.right, a.right) - Math.max(n.left, a.left) > 8 && (r = Math.min(r, Math.max(0, n.top - a.bottom)));
		}
		let i = n.el.previousElementSibling;
		if (i) {
			let e = typeof getComputedStyle == "function" ? getComputedStyle(i) : null;
			if (!e || e.display !== "none" && e.visibility !== "hidden" && (Number.parseFloat(e.opacity) || 0) >= .12) {
				let e = i.getBoundingClientRect();
				e.width > 8 && e.height > 6 && e.bottom <= n.top + 4 && Math.min(n.right, e.right) - Math.max(n.left, e.left) > 8 && (r = Math.min(r, Math.max(0, n.top - e.bottom)));
			}
		}
		n.topClearance = r, n.occluders = void 0;
	}
	for (let t = 0; t < e.length; t++) {
		let n = e[t];
		if (n.kind !== "header" && n.kind !== "triangle") for (let r = 0; r < e.length; r++) {
			if (t === r) continue;
			let i = e[r];
			if (i.kind === "header" || !(i.kind === "triangle" || (i.zOrder ?? 0) > (n.zOrder ?? 0)) || i.el.contains?.(n.el)) continue;
			let a = Math.min(n.right, i.right) - Math.max(n.left, i.left), o = Math.min(n.bottom, i.bottom) - Math.max(n.top, i.top);
			a <= 4 || o <= 4 || i.top > n.top + n.height * .42 && i.kind !== "triangle" || (n.occluders ||= [], n.occluders.push({
				left: i.left,
				right: i.right,
				top: i.top,
				bottom: i.bottom,
				triangle: i.triangle,
				rotRad: i.rotRad,
				pivotX: i.left + i.width * .5,
				pivotY: i.top + (i.triangle?.topYFrac ?? 0) * i.height
			}));
		}
	}
}
var ri = /* @__PURE__ */ new WeakMap(), ii = null, ai = null;
function oi(e) {
	return typeof document > "u" ? null : (ii ? (ii.width !== e || ii.height !== e) && (ii.width = e, ii.height = e, ai = ii.getContext("2d", { willReadFrequently: !0 })) : (ii = document.createElement("canvas"), ii.width = e, ii.height = e, ai = ii.getContext("2d", { willReadFrequently: !0 })), ai);
}
function si(e) {
	let t = [], n = 0, r = 0;
	for (let i = 0; i < e.length; i++) {
		let a = e[i];
		if (a === "(") n++;
		else if (a === ")" && n > 0) n--;
		else if (a === "," && n === 0) {
			let n = e.slice(r, i).trim();
			n && t.push(n), r = i + 1;
		}
	}
	let i = e.slice(r).trim();
	return i && t.push(i), t;
}
function ci(e) {
	if (!e || e === "none") return 0;
	let t = si(e), n = 0;
	for (let e = 0; e < t.length; e++) {
		let r = t[e];
		if (/\binset\b/i.test(r) || /\btransparent\b/i.test(r)) continue;
		let i = r.match(/(?:rgba|hsla)\([^)]*,\s*([0-9]*\.?[0-9]+)\s*\)/i);
		if (i && Number.parseFloat(i[1]) <= .02) continue;
		let a = r.replace(/[a-z]+\([^)]*\)/gi, " ").replace(/#[\da-f]+/gi, " "), o = [], s = /(?:^|\s)(-?(?:\d*\.)?\d+)(?:px)?(?=\s|$)/gi, c;
		for (; (c = s.exec(a)) !== null;) {
			let e = Number.parseFloat(c[1]);
			Number.isFinite(e) && o.push(e);
		}
		if (o.length < 4) continue;
		let l = o[0], u = o[1], d = o[2], f = o[3];
		f > 0 && Math.abs(l) <= 1.5 && Math.abs(u) <= 1.5 && d <= 1.8 && (n = Math.max(n, f));
	}
	return n;
}
function li(e, t, n = 48) {
	for (let r = 0; r < t; r++) if ((e[r * 4 + 3] ?? 0) >= n) return r;
	return -1;
}
function ui(e, t) {
	let n = e.width, r = e.height;
	if (n < 16 || r < 16) return 0;
	let i = ri.get(e);
	if (i && i.w === n && i.h === r) return i.ratio * Math.min(t.width, t.height);
	try {
		let i = [], a = e.getContext("2d");
		if (a) {
			let e = Math.min(64, Math.floor(Math.min(n, r) * .2));
			if (e < 2) return 0;
			let t = n >> 1, o = r >> 1, s = li(a.getImageData(t, 0, 1, e).data, e);
			s >= 0 && i.push(s / r);
			let c = a.getImageData(t, r - e, 1, e).data, l = -1;
			for (let t = 0; t < e; t++) if ((c[(e - 1 - t) * 4 + 3] ?? 0) >= 48) {
				l = t;
				break;
			}
			l >= 0 && i.push(l / r);
			let u = li(a.getImageData(0, o, e, 1).data, e);
			u >= 0 && i.push(u / n);
			let d = a.getImageData(n - e, o, e, 1).data, f = -1;
			for (let t = 0; t < e; t++) if ((d[(e - 1 - t) * 4 + 3] ?? 0) >= 48) {
				f = t;
				break;
			}
			f >= 0 && i.push(f / n);
		} else {
			let t = oi(64);
			if (!t) return 0;
			t.clearRect(0, 0, 64, 64), t.drawImage(e, 0, 0, 64, 64);
			let n = t.getImageData(0, 0, 64, 64).data;
			for (let e = 0; e < 12; e++) if ((n[(e * 64 + 32) * 4 + 3] ?? 0) >= 48) {
				i.push(e / 64);
				break;
			}
			for (let e = 0; e < 12; e++) if ((n[((63 - e) * 64 + 32) * 4 + 3] ?? 0) >= 48) {
				i.push(e / 64);
				break;
			}
			for (let e = 0; e < 12; e++) if ((n[(2048 + e) * 4 + 3] ?? 0) >= 48) {
				i.push(e / 64);
				break;
			}
			for (let e = 0; e < 12; e++) if ((n[(2048 + (63 - e)) * 4 + 3] ?? 0) >= 48) {
				i.push(e / 64);
				break;
			}
		}
		if (i.length < 3) return 0;
		i.sort((e, t) => e - t);
		let o = Math.max(0, Math.min(.18, i[i.length >> 1]));
		return ri.set(e, {
			w: n,
			h: r,
			ratio: o
		}), o * Math.min(t.width, t.height);
	} catch {
		return 0;
	}
}
function di(e) {
	if (!e || e === "none") return 0;
	let t = e.match(/^matrix\(\s*([^,]+),\s*([^,]+),/);
	if (t) {
		let e = Number.parseFloat(t[1]), n = Number.parseFloat(t[2]);
		if (Number.isFinite(e) && Number.isFinite(n)) return Math.atan2(n, e);
	}
	let n = e.match(/^matrix3d\(\s*([^,]+),\s*([^,]+),/);
	if (n) {
		let e = Number.parseFloat(n[1]), t = Number.parseFloat(n[2]);
		if (Number.isFinite(e) && Number.isFinite(t)) return Math.atan2(t, e);
	}
	return null;
}
function fi(e, t) {
	if (typeof getComputedStyle != "function" || typeof Element > "u" || !(e instanceof Element)) return 0;
	let n = di(getComputedStyle(e).transform);
	if ((n === null || Math.abs(n) < .001) && (t === "circle" || t === "triangle")) {
		let t = e.firstElementChild;
		if (t && (t.tagName.toUpperCase() === "IMG" || t.tagName.toUpperCase() === "SVG")) {
			let e = di(getComputedStyle(t).transform);
			e !== null && Math.abs(e) > .001 && (n = e);
		}
	}
	return n !== null && Number.isFinite(n) ? n : 0;
}
function pi(e, t = 0) {
	let n = e.triangle;
	if (!n) return null;
	let r = Math.max(1, e.right - e.left), i = Math.max(1, e.bottom - e.top), a = e.pivotX ?? e.left + r * .5, o = e.pivotY ?? e.top + n.topYFrac * i, s = e.rotRad ?? 0, c = s === 0 ? 1 : Math.cos(s), l = s === 0 ? 0 : Math.sin(s), u = (e, t) => {
		if (s === 0) return [e, t];
		let n = e - a, r = t - o;
		return [a + n * c - r * l, o + n * l + r * c];
	}, d = [
		u(e.left + n.topLeftFrac * r, e.top + n.topYFrac * i),
		u(e.left + n.topRightFrac * r, e.top + n.topYFrac * i),
		u(e.left + n.tipXFrac * r, e.top + n.tipYFrac * i)
	];
	if (t !== 0) {
		let e = (d[0][0] + d[1][0] + d[2][0]) / 3, n = (d[0][1] + d[1][1] + d[2][1]) / 3;
		for (let r = 0; r < 3; r++) {
			let i = d[r][0] - e, a = d[r][1] - n, o = Math.max(.001, Math.hypot(i, a));
			d[r][0] += i / o * t, d[r][1] += a / o * t;
		}
	}
	return d;
}
function mi(e, t, n, r = 2.5) {
	let i = n.triangle;
	if (!i) return !1;
	let a = Math.max(1, n.right - n.left), o = Math.max(1, n.bottom - n.top), s = n.rotRad ?? 0, c = e, l = t;
	if (s !== 0) {
		let r = n.pivotX ?? n.left + a * .5, u = n.pivotY ?? n.top + i.topYFrac * o, d = Math.cos(-s), f = Math.sin(-s), p = e - r, m = t - u;
		c = r + p * d - m * f, l = u + p * f + m * d;
	}
	let u = n.top + i.topYFrac * o, d = n.top + i.tipYFrac * o;
	if (l < u - r || l > d + r) return !1;
	let f = Math.max(0, Math.min(1, (l - u) / Math.max(1, d - u))), p = i.topLeftFrac + (i.tipXFrac - i.topLeftFrac) * f, m = i.topRightFrac + (i.tipXFrac - i.topRightFrac) * f;
	return c >= n.left + p * a - r && c <= n.left + m * a + r;
}
var hi = 72, gi = [
	.42,
	.56,
	.7,
	.82
];
function _i(e, t) {
	if (t < 16 || e.length < t * t * 4) return null;
	let n = /* @__PURE__ */ new Float32Array(216), r = (t - 1) * .5, i = (t - 1) * .5, a = Math.max(4, t * .48), o = 0, s = 0, c = 0;
	for (let l = 0; l < hi; l++) {
		let u = l / hi * Math.PI * 2, d = Math.cos(u), f = Math.sin(u), p = 0, m = 0, h = 0;
		for (let n = 0; n < gi.length; n++) {
			let o = gi[n] * a, s = Math.max(0, Math.min(t - 1, Math.round(r + d * o))), c = (Math.max(0, Math.min(t - 1, Math.round(i + f * o))) * t + s) * 4, l = (e[c + 3] ?? 0) / 255, u = (e[c] ?? 0) * l, g = (e[c + 1] ?? 0) * l, _ = (e[c + 2] ?? 0) * l;
			p += .299 * u + .587 * g + .114 * _, m += u - g, h += _ - .5 * (u + g);
		}
		let g = 1 / gi.length;
		p *= g, m *= g, h *= g, n[l * 3] = p, n[l * 3 + 1] = m, n[l * 3 + 2] = h, o += p, s += m, c += h;
	}
	o /= hi, s /= hi, c /= hi;
	let l = 0;
	for (let e = 0; e < hi; e++) {
		let t = n[e * 3] - o, r = n[e * 3 + 1] - s, i = n[e * 3 + 2] - c;
		n[e * 3] = t, n[e * 3 + 1] = r, n[e * 3 + 2] = i, l += t * t + r * r + i * i;
	}
	if (l < 12960) return null;
	let u = 1 / Math.sqrt(l);
	for (let e = 0; e < n.length; e++) n[e] = n[e] * u;
	return n;
}
function vi(e, t, n) {
	let r = 0;
	for (let i = 0; i < hi; i++) {
		let a = ((i + n) % hi + hi) % hi, o = i * 3, s = a * 3;
		r += e[o] * t[s] + e[o + 1] * t[s + 1] + e[o + 2] * t[s + 2];
	}
	return r;
}
function yi(e, t, n = 0) {
	let r = vi(e, t, 0), i = Math.max(0, 1 - r);
	if (r > .9985) return {
		deltaRad: 0,
		confidence: r,
		changed: !1,
		pixelDiff: i
	};
	let a = n / (Math.PI * 2) * hi, o = Math.abs(n) > .04, s = 0, c = -1e400, l = r;
	for (let n = -30; n <= 30; n++) {
		let i = n === 0 ? r : vi(e, t, n), u = i - (o ? .014 * Math.min(12, Math.abs(n - a)) : 0);
		u > c && (c = u, s = n, l = i);
	}
	let u = s;
	if (Math.abs(s) < 30) {
		let n = vi(e, t, s - 1), r = vi(e, t, s + 1), i = 2 * (n - 2 * l + r);
		if (Math.abs(i) > 1e-4) {
			let e = Math.max(-.5, Math.min(.5, (n - r) / i));
			u += e;
		}
	}
	let d = u / hi * (Math.PI * 2);
	return {
		deltaRad: d,
		confidence: l,
		changed: l >= .28 && Math.abs(d) >= .015,
		pixelDiff: i
	};
}
function bi(e, t) {
	let n = t - e;
	for (; n > Math.PI;) n -= Math.PI * 2;
	for (; n < -Math.PI;) n += Math.PI * 2;
	return n;
}
var xi = class {
	states = /* @__PURE__ */ new WeakMap();
	frostedElements = /* @__PURE__ */ new Set();
	nextElId = 1;
	selector;
	customSelector;
	classify;
	customClassify;
	autoDiscover;
	autoDiscoverInteractiveAndWordart;
	maxColliders;
	circleRingOutset;
	excludeAncestor;
	colliders = [];
	fallingDrops = [];
	iceShards = [];
	sloughChunks = [];
	puffs = [];
	pendingEjectedLeaves = [];
	hasSpinningCollider = !1;
	totalSloughEvents = 0;
	totalAnimationShedEvents = 0;
	currentSnowDensityKgM3 = 110;
	_averageWetness = 0;
	thermalThawPulse = 0;
	motion = null;
	setDeviceMotion(e) {
		this.motion = e;
	}
	get averageWetness() {
		return this._averageWetness;
	}
	pointer = {
		active: !1,
		x: -9999,
		y: -9999,
		vx: 0,
		vy: 0,
		speed: 0,
		lastMoveAt: 0,
		bursts: []
	};
	lastScanAt = 0;
	lastBoundsSyncAt = 0;
	lastBoundsScrollX = 0;
	lastBoundsScrollY = 0;
	colliderScanMs = 300;
	occlusionSamples = 6;
	constructor(e = {}) {
		this.customSelector = e.selector !== void 0, this.selector = e.selector ?? jr, this.customClassify = e.classify !== void 0, this.classify = e.classify ?? Br, this.autoDiscover = e.autoDiscover ?? !this.customSelector, this.autoDiscoverInteractiveAndWordart = e.autoDiscover !== !1, this.maxColliders = e.maxColliders ?? 48, this.circleRingOutset = e.circleRingOutset ?? 0, this.excludeAncestor = e.excludeAncestor ?? "[role=\"dialog\"]";
	}
	configure(e) {
		e.selector === void 0 ? e.autoDiscover !== void 0 && (this.customSelector = !1, this.selector = jr) : (this.customSelector = !0, this.selector = e.selector), e.classify !== void 0 && (this.customClassify = !0, this.classify = e.classify), e.autoDiscover === void 0 ? e.selector !== void 0 && (this.autoDiscover = !1, this.autoDiscoverInteractiveAndWordart = !0) : (this.autoDiscover = e.autoDiscover, this.autoDiscoverInteractiveAndWordart = e.autoDiscover), e.maxColliders !== void 0 && (this.maxColliders = e.maxColliders), e.circleRingOutset !== void 0 && (this.circleRingOutset = e.circleRingOutset), e.excludeAncestor !== void 0 && (this.excludeAncestor = e.excludeAncestor), this.lastScanAt = 0;
	}
	setPerformanceConfig(e) {
		e.maxColliders !== void 0 && (this.maxColliders = Math.max(2, Math.round(e.maxColliders))), e.colliderScanMs !== void 0 && (this.colliderScanMs = Math.max(80, Math.round(e.colliderScanMs))), e.occlusionSamples !== void 0 && (this.occlusionSamples = Math.max(1, Math.min(9, Math.round(e.occlusionSamples))));
	}
	shiftBoundsByScroll(e) {
		if (Number.isFinite(e) && e !== 0) {
			for (let t = 0; t < this.colliders.length; t++) {
				let n = this.colliders[t];
				n.fixed || (n.top -= e, n.bottom -= e, n.cy -= e, n.state.kinPrevTop !== void 0 && (n.state.kinPrevTop -= e));
			}
			this.lastBoundsScrollY += e;
			for (let t = 0; t < this.fallingDrops.length; t++) this.fallingDrops[t].y -= e;
			for (let t = 0; t < this.iceShards.length; t++) this.iceShards[t].y -= e;
			for (let t = 0; t < this.sloughChunks.length; t++) this.sloughChunks[t].y -= e;
			for (let t = 0; t < this.puffs.length; t++) this.puffs[t].y -= e;
			ni(this.colliders);
		}
	}
	syncElementFrost(e, t, n, r) {
		let i = /* @__PURE__ */ new Set(), a = e === 0 ? "off" : `${e}:${t ? "d" : "l"}:${Math.round(n)}:${r}`;
		for (let o = 0; o < this.colliders.length; o++) {
			let s = this.colliders[o];
			if (!(s.el instanceof HTMLElement) || s.el.hasAttribute("data-wfx-temp-frost") || s.el.hasAttribute("data-sensor-frost") || s.el.hasAttribute("data-wfx-no-frost") || s.kind === "header" || s.kind === "circle" || s.kind === "wordart") continue;
			i.add(s.el);
			let c = Math.round(s.width / 32), l = Math.round(s.height / 32), u = e === 0 ? "off" : `${a}:${c}x${l}`;
			if (s.state.frostKey !== u) {
				if (s.state.frostKey = u, e === 0) mn(s.el), s.el.removeAttribute("data-wfx-frosted"), s.el.removeAttribute("data-wfx-pos-rel"), this.frostedElements.delete(s.el);
				else {
					pn(s.el, s.state.seed ?? o + 1, e, t, n, r, s.width, s.height);
					let i = s.el.classList.contains("wfx-surface") || s.el.hasAttribute("data-wfx-surface") || s.el.classList.contains("wfx-pill") || s.el.hasAttribute("data-wfx-pill") || s.el.classList.contains("glass-panel") || s.el.classList.contains("card-raised") || s.el.classList.contains("jb-frost-bar"), a = this.autoDiscover && s.el.tagName !== "IMG" && s.el.tagName !== "CANVAS" && (s.kind === "rect" && s.width >= 100 && s.height >= 44 || s.kind === "pill" && s.width >= 80 && s.height >= 28);
					if (!i && s.width >= 64 && s.height >= 26 && (s.el.classList.contains("bg-brand-dark-surface") || s.el.classList.contains("ft-pill") || s.el.classList.contains("ft-nav-panel") || s.el.classList.contains("security-panel") || s.el.classList.contains("wxpill") || s.el.classList.contains("btn-primary") || s.el.classList.contains("btn-secondary") || s.el.classList.contains("btn-call") || a)) {
						let e = getComputedStyle(s.el), t = getComputedStyle(s.el, "::after").content;
						(t === "none" || t === "") && (s.el.setAttribute("data-wfx-frosted", s.kind === "pill" ? "pill" : "surface"), this.frostedElements.add(s.el), e.position === "static" && s.el.setAttribute("data-wfx-pos-rel", "1"));
					}
				}
			}
		}
		if (this.frostedElements.size > 0) {
			for (let e of Array.from(this.frostedElements)) if (!e.isConnected || !i.has(e)) {
				mn(e), e.removeAttribute("data-wfx-frosted"), e.removeAttribute("data-wfx-pos-rel");
				let t = this.states.get(e);
				t && (t.frostKey = ""), this.frostedElements.delete(e);
			}
		}
	}
	dislodgeColliderMaterial(e, t) {
		let n = e.state, r = n.snowBins, i = !!t.gentleOnly, a = Math.max(.05, Math.min(1, t.strength)), o = Math.max(-240, Math.min(240, t.vx ?? 0)), s = Math.max(-220, Math.min(220, t.vy ?? 0)), c = n.snowDensityKgM3 ?? this.currentSnowDensityKgM3, l = n.lwc ?? 0, u = !1, d = !1;
		if (e.kind !== "header" && r.length > 0) {
			if (i) {
				let t = 0;
				for (let i = 0; i < r.length && t < 2; i++) {
					let a = r[i] ?? 0;
					if (a < 1.8 || !(i <= 2 || i >= r.length - 3 || i % 5 == 0)) continue;
					let c = Math.min(.45, a * .055);
					r[i] = Math.max(0, a - c);
					let l = (i + .5) * n.binWidth, d = Ur(e, l) ?? e.top;
					this.puffs.length < 78 && this.puffs.push({
						x: e.left + l,
						y: d - a * .8,
						vx: o * .35 + (Math.random() - .5) * 38,
						vy: Math.min(-14, s * .35 - 16 - Math.random() * 18),
						r: .95 + Math.random() * 1.1,
						age: 0,
						maxAge: .36 + Math.random() * .22,
						iceBlue: Math.random() > .45
					}), t++, u = !0;
				}
			} else {
				let i = Math.min(.68, .2 + a * .42), f = t.focalX === void 0 ? void 0 : t.focalX - e.left, p = Math.max(28, e.width * .26), m = [];
				for (let a = 0; a < r.length; a++) {
					let o = r[a] ?? 0;
					if (o < .7) continue;
					let s = (a + .5) * n.binWidth;
					if (f !== void 0) {
						let e = Math.abs(s - f);
						if (e <= p) {
							let t = 1 - e / p * .55;
							r[a] = Math.max(0, o * (1 - i * t)), m.push(a);
						}
					} else if (Math.abs(t.scaleSign ?? 0) > 0) {
						let t = s / Math.max(1, e.width);
						(t < .32 || t > .68 || a % 4 == 0) && (r[a] = Math.max(0, o * (1 - i * (t < .32 || t > .68 ? 1 : .65))), m.push(a));
					} else (a % 2 == 0 || o > 2.2) && (r[a] = Math.max(0, o * (1 - i * .8)), m.push(a));
				}
				if (m.length > 0) {
					u = !0, d = !0;
					let t = Math.min(5, Math.max(2, Math.round(1.5 + a * 3.5)));
					for (let i = 0; i < t && this.sloughChunks.length < 52; i++) {
						let u = m[Math.floor(i / t * m.length)], d = (u + .5) * n.binWidth, f = Ur(e, d) ?? e.top, p = d >= e.width * .5 ? 1 : -1, h = Math.max(2.6, r[u] ?? 3);
						this.sloughChunks.push({
							x: e.left + d,
							y: f - 2,
							vx: p * (22 + Math.random() * 44) + o * .45,
							vy: -18 - Math.random() * 28 + s * .3,
							width: Math.max(5.5, Math.min(14, 6 + a * 7)),
							height: Math.max(2.8, Math.min(7.5, h * .68)),
							rot: (Math.random() - .5) * .5,
							rotSpeed: p * (2.5 + Math.random() * 4),
							densityKgM3: c,
							lwc: l,
							alpha: .94,
							mode: l > .03 ? "wet_slush" : "slab_fracture",
							sourceEl: e.el
						});
					}
					let i = Math.min(12, Math.max(4, Math.round(4 + a * 8)));
					for (let t = 0; t < i && this.puffs.length < 88; t++) {
						let t = (m[Math.floor(Math.random() * m.length)] + .5) * n.binWidth, r = Ur(e, t) ?? e.top;
						this.puffs.push({
							x: e.left + t + (Math.random() - .5) * 8,
							y: r - 3,
							vx: o * .35 + (Math.random() - .5) * 95,
							vy: -26 - Math.random() * 48 + s * .25,
							r: 1 + Math.random() * 1.4,
							age: 0,
							maxAge: .36 + Math.random() * .24,
							iceBlue: Math.random() > .45
						});
					}
				}
			}
		}
		if (!i) {
			for (let t = n.drips.length - 1; t >= 0; t--) {
				let r = n.drips[t];
				if (Math.random() > .38 + a * .6) continue;
				let i = e.width * r.relX, c = Wr(e, i);
				c !== null && this.fallingDrops.length < 60 && (this.fallingDrops.push({
					x: e.left + i,
					y: c + r.radius,
					vx: o * .3 + (Math.random() - .5) * 26,
					vy: Math.max(24, s * .2 + 28),
					r: Math.max(1.2, r.radius * .78),
					alpha: .8
				}), u = !0), n.drips.splice(t, 1);
			}
			if ((n.wetness ?? 0) > .2 && a >= .25) {
				let n = Math.min(3, Math.max(1, Math.round(a * 2.5)));
				for (let r = 0; r < n && this.fallingDrops.length < 60; r++) {
					let n = Gr(e, t.focalX), r = Wr(e, n);
					r !== null && (this.fallingDrops.push({
						x: e.left + n,
						y: r + 1,
						vx: o * .25 + (Math.random() - .5) * 32,
						vy: 26 + Math.random() * 24,
						r: 1.15 + Math.random() * .5,
						alpha: .74
					}), u = !0);
				}
			}
			let r = 0, i = Math.max(1, Math.round(a * 3));
			for (let t = n.icicles.length - 1; t >= 0 && r < i; t--) {
				let i = n.icicles[t];
				if (i.length < 3.5) continue;
				let a = Wr(e, i.relX);
				a !== null && this.iceShards.length < 54 && (this.iceShards.push({
					x: e.left + i.relX + i.lean * .5,
					y: a + i.length * .5,
					vx: o * .35 + (Math.random() - .5) * 75,
					vy: -12 + Math.random() * 35 + s * .25,
					rot: 0,
					rotSpeed: (Math.random() - .5) * 11,
					len: i.length * .78,
					width: i.baseWidth * .85,
					alpha: .92
				}), u = !0, r++), n.icicles.splice(t, 1);
			}
			if (n.rimeNeedles && n.rimeNeedles.length > 0 && a >= .25) {
				let t = Math.min(2, n.rimeNeedles.length);
				for (let r = 0; r < t; r++) {
					let t = n.rimeNeedles.pop();
					t && this.puffs.length < 88 && (this.puffs.push({
						x: t.side === -1 ? e.left : e.right,
						y: e.top + e.height * t.relY,
						vx: t.side * (24 + Math.random() * 30) + o * .3,
						vy: -12 - Math.random() * 22,
						r: 1.1,
						age: 0,
						maxAge: .35,
						iceBlue: !0
					}), u = !0);
				}
			}
			let c = 0, l = Math.max(1, Math.round(a * 2));
			for (let t = n.leaves.length - 1; t >= 0 && c < l; t--) {
				let r = n.leaves[t], i = e.left + r.relX, a = (Ur(e, r.relX) ?? e.top) - 2;
				n.leaves.splice(t, 1), this.pendingEjectedLeaves.length < 32 && this.pendingEjectedLeaves.push({
					x: i,
					y: a - 2,
					vx: o * .45 + (Math.random() - .5) * 90,
					vy: -38 - Math.random() * 44,
					r: r.size,
					rot: r.rot,
					rotSpeed: (Math.random() - .5) * 7.5,
					colorIdx: r.colorIdx,
					species: r.species,
					isPetal: r.isPetal
				}), c++, u = !0;
			}
			u && (this.totalAnimationShedEvents++, d && this.totalSloughEvents++);
		}
	}
	onElementInteraction(e, t, n, r) {
		if (typeof Element > "u" || !(e instanceof Element) || Yr(e)) return;
		let i = typeof performance < "u" ? performance.now() : Date.now();
		for (let a = 0; a < this.colliders.length; a++) {
			let o = this.colliders[a];
			if (o.kind === "header" || o.el !== e && !o.el.contains(e)) continue;
			o.state.hotTrackUntil = i + 680;
			let s = n ?? o.cx;
			t === "click" ? (o.state.animImpulseCooldown = 0, this.dislodgeColliderMaterial(o, {
				strength: .65,
				vx: (Math.random() - .5) * 40,
				vy: -36,
				focalX: s
			}), o.state.animImpulseCooldown = .16, n !== void 0 && r !== void 0 && this.triggerBurst(n, r, .85)) : t === "hover" ? (o.state.animImpulseCooldown ?? 0) <= 0 && (this.dislodgeColliderMaterial(o, {
				strength: .32,
				vx: this.pointer.vx * .18,
				vy: -24,
				scaleSign: 1,
				focalX: s
			}), o.state.animImpulseCooldown = .24) : t === "transition" && (o.state.animImpulseCooldown ?? 0) <= 0 && (this.dislodgeColliderMaterial(o, {
				strength: .26,
				vx: 0,
				vy: -18,
				scaleSign: 1,
				focalX: s
			}), o.state.animImpulseCooldown = .24);
			return;
		}
		if (t === "click" || t === "hover") {
			let t = e.parentElement;
			for (let e = 0; e < this.colliders.length; e++) {
				let a = this.colliders[e];
				if (a.kind === "header") continue;
				let o = t !== null && a.el.parentElement === t, s = n !== void 0 && r !== void 0 && n >= a.left - 8 && n <= a.right + 8 && r >= a.top - 8 && r <= a.bottom + 8;
				(o || s) && (a.state.hotTrackUntil = Math.max(a.state.hotTrackUntil ?? 0, i + 6500));
			}
		}
	}
	setElementAngularVelocity(e, t) {
		let n = typeof performance < "u" ? performance.now() : Date.now();
		for (let r = 0; r < this.colliders.length; r++) {
			let i = this.colliders[r];
			if (i.el === e) {
				i.state.angularVelRad = Number.isFinite(t) ? t : 0, i.state.rotSampleAt = n, i.state.hotTrackUntil = n + 2e3;
				return;
			}
		}
	}
	syncBounds(e = !0, t = 0) {
		let n = typeof performance < "u" ? performance.now() : Date.now(), r = !1;
		for (let e = 0; e < this.colliders.length; e++) {
			let t = this.colliders[e];
			if ((t.state.hotTrackUntil ?? 0) > n || t.kind === "triangle" && Math.abs(t.rotRad ?? 0) > .02) {
				r = !0;
				break;
			}
		}
		let i = typeof window < "u" ? window.scrollX : this.lastBoundsScrollX, a = typeof window < "u" ? window.scrollY : this.lastBoundsScrollY, o = i - this.lastBoundsScrollX, s = a - this.lastBoundsScrollY;
		if (this.lastBoundsScrollX = i, this.lastBoundsScrollY = a, !e && !r && t > 0 && n - this.lastBoundsSyncAt < t) {
			if (o !== 0 || s !== 0) for (let e = 0; e < this.colliders.length; e++) {
				let t = this.colliders[e];
				t.fixed || (t.left -= o, t.right -= o, t.top -= s, t.bottom -= s, t.cx !== void 0 && (t.cx -= o), t.cy !== void 0 && (t.cy -= s), t.state.kinPrevLeft !== void 0 && (t.state.kinPrevLeft -= o), t.state.kinPrevTop !== void 0 && (t.state.kinPrevTop -= s));
			}
		} else {
			this.lastBoundsSyncAt = n;
			for (let e = 0; e < this.colliders.length; e++) {
				let t = this.colliders[e], r = t.state, i = t.el.getBoundingClientRect(), a = t.ringOutset, c = i.left - a, l = i.top - a, u = i.width + a * 2, d = i.height + a * 2;
				if (r.kinPrevAt !== void 0 && r.kinPrevLeft !== void 0 && r.kinPrevTop !== void 0 && r.kinPrevWidth !== void 0 && r.kinPrevHeight !== void 0 && i.width >= 8 && i.height >= 6 && r.kinPrevWidth >= 8 && r.kinPrevHeight >= 6) {
					let e = (n - r.kinPrevAt) / 1e3;
					if (e >= .004 && e <= .35) {
						let n = t.fixed ? r.kinPrevLeft : r.kinPrevLeft - o, i = t.fixed ? r.kinPrevTop : r.kinPrevTop - s, a = c + u * .5 - (n + r.kinPrevWidth * .5), f = l + d * .5 - (i + r.kinPrevHeight * .5), p = u - r.kinPrevWidth, m = d - r.kinPrevHeight;
						if (Math.abs(a) >= .4 || Math.abs(f) >= .4 || Math.abs(p) >= .45 || Math.abs(m) >= .45) {
							let n = a / e, i = f / e, o = (Math.abs(p) + Math.abs(m)) / e, s = Math.hypot(n, i) + o * .9;
							r.kinVx = n, r.kinVy = i, s >= 26 && (r.animImpulseCooldown ?? 0) <= 0 && t.kind !== "header" ? (this.dislodgeColliderMaterial(t, {
								strength: Math.min(1, .24 + s / 170),
								vx: n,
								vy: i,
								scaleSign: Math.sign(p + m)
							}), r.animImpulseCooldown = .22) : s >= 6.5 && (r.idlePulseCooldown ?? 0) <= 0 && t.kind !== "header" && (this.dislodgeColliderMaterial(t, {
								strength: .08,
								vx: n,
								vy: i,
								scaleSign: Math.sign(p + m),
								gentleOnly: !0
							}), r.idlePulseCooldown = 1.35);
						}
					}
				}
				if (t.left = c, t.top = l, t.width = u, t.height = d, t.right = i.right + a, t.bottom = i.bottom + a, t.radius = Math.min(t.width, t.height) * .5, t.cx = t.left + t.width * .5, t.cy = t.top + t.height * .5, t.kind === "triangle") {
					let e = fi(t.el, t.kind), i = t.rotRad ?? 0;
					t.rotRad = e, Math.abs(e - i) > .02 && (r.hotTrackUntil = n + 800), Math.abs(e) > .08 && (r.animImpulseCooldown ?? 0) <= 0 && (this.dislodgeColliderMaterial(t, {
						strength: Math.min(.45, Math.abs(e) * .6),
						vx: -Math.sign(e) * 40,
						vy: -12,
						gentleOnly: !0
					}), r.animImpulseCooldown = .28);
				}
				r.kinPrevLeft = c, r.kinPrevTop = l, r.kinPrevWidth = u, r.kinPrevHeight = d, r.kinPrevAt = n;
			}
			ni(this.colliders);
		}
	}
	refreshColliders(e, t, n = !1) {
		let r = performance.now();
		if (!n && r - this.lastScanAt < this.colliderScanMs) return;
		this.lastScanAt = r;
		let i = /* @__PURE__ */ new Map(), a = document.querySelectorAll(this.selector);
		for (let e = 0; e < a.length; e++) {
			let t = a[e];
			i.set(t, {
				explicit: this.customSelector || Xr(t),
				fromCustomSelector: !0
			});
		}
		if (this.autoDiscoverInteractiveAndWordart) {
			let e = document.querySelectorAll(Mr), t = Math.min(e.length, 90);
			for (let n = 0; n < t; n++) {
				let t = e[n];
				i.has(t) || i.set(t, {
					explicit: Xr(t),
					fromCustomSelector: !1
				});
			}
			let n = document.querySelectorAll(Nr), r = Math.min(n.length, 120);
			for (let e = 0; e < r; e++) {
				let t = n[e];
				i.has(t) || i.set(t, {
					explicit: Xr(t),
					fromCustomSelector: !1
				});
			}
		}
		if (this.autoDiscover) {
			let e = document.querySelectorAll(Pr), n = Math.min(e.length, 260);
			for (let t = 0; t < n; t++) {
				let n = e[t];
				i.has(n) || i.set(n, {
					explicit: Xr(n),
					fromCustomSelector: !1
				});
			}
			if (i.size < 260) {
				let e = document.querySelectorAll("main div, section div, .main div, .screen div"), n = Math.min(e.length, 60);
				for (let r = 0; r < n && i.size < 260; r++) {
					let n = e[r];
					if (Yr(n)) continue;
					let a = getComputedStyle(n);
					if (a.display !== "flex" && a.display !== "grid" && a.display !== "inline-flex") continue;
					let o = n.getBoundingClientRect();
					if (o.bottom < -120 || o.top > t + 120) continue;
					let s = n.children;
					for (let e = 0; e < s.length && i.size < 260; e++) {
						let t = s[e];
						i.has(t) || i.set(t, {
							explicit: Xr(t),
							fromCustomSelector: !1
						});
					}
				}
			}
		}
		let o = /* @__PURE__ */ new Map(), s = [];
		for (let [n, r] of i) {
			if (this.excludeAncestor && n.closest(this.excludeAncestor) || n.hasAttribute("data-wfx-ignore") || Yr(n) || !r.explicit && qr.has(n.tagName)) continue;
			let i = n.getBoundingClientRect();
			if (i.width < 22 || i.height < 12 || i.bottom < -360 || i.top > t + 360 || i.right < 0 || i.left > e) continue;
			let a = getComputedStyle(n), c = zr(n), l = !c || c === "triangle" ? Qr(n, i) ?? (c === "triangle" ? {
				topLeftFrac: .04,
				topRightFrac: .96,
				topYFrac: 0,
				tipXFrac: .5,
				tipYFrac: 1
			} : null) : null, u = !l && (c === "wordart" || !c && Cr(n, i, a)), d = Hr(n), f = Zr(n, a), p = Lr(a.borderTopLeftRadius, i.width, i.height), m = Lr(a.borderTopRightRadius, i.width, i.height) || p, h = Lr(a.borderBottomLeftRadius, i.width, i.height) || p, g = Lr(a.borderBottomRightRadius, i.width, i.height) || m, _ = c || (l ? "triangle" : u ? "wordart" : this.customClassify && r.fromCustomSelector ? this.classify(n) : Rr({
				tagName: n.tagName,
				width: i.width,
				height: i.height,
				top: i.top,
				viewportWidth: e,
				fixed: d,
				borderTopLeftRadius: p,
				borderTopRightRadius: m,
				borderBottomLeftRadius: h,
				borderBottomRightRadius: g,
				role: n.getAttribute("role"),
				explicitKind: null
			}));
			if (_ !== "header" && i.width >= e * .92 && i.height >= t * .65 || !(r.explicit || _ === "wordart" || _ === "triangle") && (i.width < 32 || !Ir({
				tagName: n.tagName,
				backgroundColor: a.backgroundColor,
				backgroundImage: a.backgroundImage,
				backgroundClip: a.backgroundClip,
				webkitBackgroundClip: a.webkitBackgroundClip,
				borderTopWidth: a.borderTopWidth,
				borderTopStyle: a.borderTopStyle,
				borderTopColor: a.borderTopColor,
				boxShadow: a.boxShadow,
				backdropFilter: a.backdropFilter,
				webkitBackdropFilter: a.webkitBackdropFilter,
				zIndex: a.zIndex,
				naturalWidth: n instanceof HTMLImageElement ? n.naturalWidth : void 0
			})) || !ei(n, i, e, t, _, o) || _ !== "header" && !ti(n, i, a, e, t, this.occlusionSamples, _ === "wordart" || _ === "triangle")) continue;
			let v = n.getAttribute("data-wfx-ring-outset"), y = 0;
			if (_ === "wordart" || _ === "triangle") y = 0;
			else if (v !== null) y = Number.parseFloat(v) || 0;
			else if (_ === "circle") {
				let e = ci(a.boxShadow), t = typeof HTMLCanvasElement < "u" && n instanceof HTMLCanvasElement ? ui(n, i) : 0;
				y = this.circleRingOutset + e - t;
			}
			let b = Math.max(12, i.width + y * 2), x = Math.max(12, i.height + y * 2), S = Math.min(x * .5, b * .5, p), C = Math.min(x * .5, b * .5, h), w;
			if (_ === "wordart") {
				let e = kr(n, b, x, 4);
				if (!e || e.solidBins.length < 2) continue;
				w = e;
			}
			s.push({
				el: n,
				explicit: r.explicit,
				kind: _,
				fixed: d,
				borderRadius: S,
				borderBottomRadius: C,
				ringOutset: y,
				zOrder: f,
				left: i.left - y,
				top: i.top - y,
				width: b,
				height: x,
				right: i.right + y,
				bottom: i.bottom + y,
				area: b * x,
				triangle: l ?? void 0,
				rotRad: _ === "triangle" ? fi(n, _) : void 0,
				wordart: w
			});
		}
		let c = s.filter((e) => e.kind === "header"), l = s.filter((e) => e.kind === "rect"), u = [];
		for (let e = 0; e < s.length; e++) {
			let t = s[e], n = !1;
			if (!t.explicit && t.kind !== "header") {
				for (let e = 0; e < c.length; e++) if (c[e].el.contains(t.el)) {
					n = !0;
					break;
				}
				if (!n && t.kind !== "wordart") for (let e = 0; e < l.length; e++) {
					let r = l[e];
					if (r.el !== t.el && r.el.contains(t.el) && (t.height < 48 || t.width < r.width * .85)) {
						n = !0;
						break;
					}
				}
			}
			if (!n) {
				for (let r = 0; r < s.length; r++) {
					if (e === r) continue;
					let i = s[r];
					if (i.kind !== "header" && t.kind !== "header" && i.el.contains(t.el) && Math.min(t.right, i.right) - Math.max(t.left, i.left) > Math.min(t.width, i.width) * .72 && Math.abs(t.top - i.top) <= 10 && !(t.explicit && !i.explicit || t.kind === "circle" && i.kind !== "circle" || t.kind === "triangle" || t.kind === "wordart")) {
						n = !0;
						break;
					}
				}
				n || u.push(t);
			}
		}
		u.length > this.maxColliders && (u.sort((e, t) => {
			let n = (e.explicit ? 1e6 : 0) + (e.kind === "header" ? 5e5 : e.kind === "triangle" ? 36e4 : e.kind === "wordart" ? 32e4 : e.kind === "circle" ? 25e4 : 0) + e.area;
			return (t.explicit ? 1e6 : 0) + (t.kind === "header" ? 5e5 : t.kind === "triangle" ? 36e4 : t.kind === "wordart" ? 32e4 : t.kind === "circle" ? 25e4 : 0) + t.area - n;
		}), u.length = this.maxColliders);
		let d = [];
		for (let e = 0; e < u.length; e++) {
			let t = u[e], n = this.states.get(t.el);
			if (!n) n = Vr(t.width, this.nextElId++), this.states.set(t.el, n);
			else if (Math.abs(n.lastWidth - t.width) > 6) {
				let e = Math.max(4, Math.ceil(t.width / 4)), r = new Float32Array(e), i = Math.min(e, n.snowBins.length);
				for (let e = 0; e < i; e++) r[e] = n.snowBins[e];
				n.snowBins = r, n.lastWidth = t.width;
			}
			d.push({
				el: t.el,
				kind: t.kind,
				fixed: t.fixed,
				borderRadius: t.borderRadius,
				borderBottomRadius: t.borderBottomRadius,
				ringOutset: t.ringOutset,
				zOrder: t.zOrder,
				left: t.left,
				top: t.top,
				width: t.width,
				height: t.height,
				right: t.right,
				bottom: t.bottom,
				radius: Math.min(t.width, t.height) * .5,
				cx: t.left + t.width * .5,
				cy: t.top + t.height * .5,
				triangle: t.triangle,
				rotRad: t.rotRad,
				wordart: t.wordart,
				state: n
			});
		}
		ni(d), this.colliders = d;
	}
	onPointerMove(e, t) {
		let n = performance.now(), r = Math.max(.008, Math.min(.08, (n - (this.pointer.lastMoveAt || n)) / 1e3)), i = this.pointer.active ? (e - this.pointer.x) / r : 0, a = this.pointer.active ? (t - this.pointer.y) / r : 0;
		this.pointer.vx = this.pointer.vx * .45 + Math.max(-2400, Math.min(2400, i)) * .55, this.pointer.vy = this.pointer.vy * .45 + Math.max(-2400, Math.min(2400, a)) * .55, this.pointer.speed = Math.hypot(this.pointer.vx, this.pointer.vy), this.pointer.x = e, this.pointer.y = t, this.pointer.active = !0, this.pointer.lastMoveAt = n;
	}
	onPointerLeave() {
		this.pointer.active = !1, this.pointer.vx = 0, this.pointer.vy = 0, this.pointer.speed = 0;
	}
	triggerBurst(e, t, n = 1) {
		this.pointer.bursts.length < 6 && this.pointer.bursts.push({
			x: e,
			y: t,
			age: 0,
			maxAge: .42,
			strength: n
		});
	}
	triggerThermalSlough() {
		this.thermalThawPulse = 3.5;
		for (let e = 0; e < this.colliders.length; e++) {
			let t = this.colliders[e].state;
			t.sloughCooldown = 0, t.lwc = Math.max(t.lwc ?? 0, .075);
		}
	}
	applyAirForce(e, t, n = 1) {
		let r = 0, i = 0, a = this.pointer;
		if (a.active && a.speed > 18) {
			let o = e.x - a.x, s = e.y - a.y, c = o * o + s * s;
			if (c < 15625 && c > 1) {
				let e = Math.sqrt(c), l = (1 - e / 125) * (1 - e / 125), u = Math.min(1.6, a.speed / 520) * l * n;
				r += (a.vx * .52 + o / e * 140) * u * t * 5.2, i += (a.vy * .42 + s / e * 110) * u * t * 5.2;
			}
		}
		for (let o = 0; o < a.bursts.length; o++) {
			let s = a.bursts[o], c = e.x - s.x, l = e.y - s.y, u = Math.hypot(c, l), d = 30 + s.age / s.maxAge * 190;
			if (u < d && u > 1) {
				let e = (1 - s.age / s.maxAge) * (1 - u / d) * 580 * s.strength * n;
				r += c / u * e * t, i += l / u * e * t - 80 * t;
			}
		}
		if (this.hasSpinningCollider) for (let a = 0; a < this.colliders.length; a++) {
			let o = this.colliders[a];
			if (o.kind === "header") continue;
			let s = o.state.angularVelRad ?? 0, c = o.kind === "circle" ? o.radius : Math.min(o.width, o.height) * .5, l = Math.abs(s) * c;
			if (l < 80) continue;
			let u = e.x - o.cx, d = e.y - o.cy, f = Math.hypot(u, d), p = c + 78;
			if (f >= c * .65 && f <= p && f > 1) {
				let e = Math.max(0, 1 - Math.abs(f - c) / 78), a = Math.sign(s), o = -d / f * a, p = u / f * a, m = u / f, h = d / f, g = Math.min(460, l * .45) * e * e * n;
				r += (o * .85 + m * .35) * g * t * 2.2, i += (p * .85 + h * .35) * g * t * 2.2;
			}
		}
		return {
			dvx: r,
			dvy: i
		};
	}
	tryDepositSnowflake(e, t, n, r, i) {
		let a = 9 + r * 4.2;
		for (let o = 0; o < this.colliders.length; o++) {
			let s = this.colliders[o];
			if (s.kind === "header" || e < s.left + 2 || e > s.right - 2) continue;
			let c = e - s.left, l = Ur(s, c);
			if (l === null) continue;
			let u = s.state.angularVelRad ?? 0, d = s.kind === "circle" ? s.radius : Math.min(s.width, s.height) * .5, f = Math.abs(u) * d;
			if (f >= 75) {
				let t = e - s.cx, n = l - s.cy, r = Math.max(12, Math.hypot(t, n)), a = Math.sign(u) || 1, o = -n / r * a, c = t / r * a, d = t / r, p = n / r, m = Math.min(440, 95 + Math.sqrt(f) * 9);
				for (let t = 0; t < 2 && this.puffs.length < 130; t++) this.puffs.push({
					x: e,
					y: l - 1,
					vx: (o * .85 + d * .32) * m * (.75 + Math.random() * .4),
					vy: (c * .85 + p * .32) * m * (.75 + Math.random() * .4) - 18,
					r: 1 + Math.random() * 1.3,
					age: 0,
					maxAge: .36 + Math.random() * .22,
					iceBlue: i
				});
				return Math.random() < .18 && this.sloughChunks.length < 80 && this.sloughChunks.push({
					x: e,
					y: l - 1,
					vx: (o * .82 + d * .35) * m * .72,
					vy: (c * .82 + p * .35) * m * .72 - 14,
					width: 5.5 + Math.random() * 3.5,
					height: 2.6 + Math.random() * 1.4,
					rot: (Math.random() - .5) * .4,
					rotSpeed: a * (4 + Math.random() * 6),
					densityKgM3: s.state.snowDensityKgM3 ?? this.currentSnowDensityKgM3,
					lwc: s.state.lwc ?? 0,
					alpha: .92,
					mode: "dry_spindrift",
					sourceEl: s.el
				}), !0;
			}
			let p = Math.min(s.state.snowBins.length - 1, Math.max(0, Math.floor(c / s.state.binWidth))), m = s.state.snowBins[p] ?? 0, h = l - m;
			if (t >= h - 2.5 && t <= l + 11) {
				let t = Kr(s, p, a), o = (1.1 + n * .55) * (.65 + r * .22), c = Math.min(t, m + o);
				return s.state.snowBins[p] = c, p > 0 && (s.state.snowBins[p - 1] = Math.min(Kr(s, p - 1, a), (s.state.snowBins[p - 1] ?? 0) + o * .45)), p + 1 < s.state.snowBins.length && (s.state.snowBins[p + 1] = Math.min(Kr(s, p + 1, a), (s.state.snowBins[p + 1] ?? 0) + o * .45)), Math.random() < .14 && this.puffs.length < 48 && this.puffs.push({
					x: e,
					y: h,
					vx: (Math.random() - .5) * 18,
					vy: -12 - Math.random() * 14,
					r: .9 + Math.random() * .9,
					age: 0,
					maxAge: .3,
					iceBlue: i
				}), !0;
			}
		}
		return !1;
	}
	tryCollideDrop(e, t, n, r) {
		for (let i = 0; i < this.colliders.length; i++) {
			let a = this.colliders[i];
			if (a.kind === "header" || e < a.left + 4 || e > a.right - 4) continue;
			let o = Ur(a, e - a.left);
			if (o !== null && n <= o + 2 && t >= o - 1 && t <= o + 18) {
				let t = a.state.angularVelRad ?? 0, n = a.kind === "circle" ? a.radius : Math.min(a.width, a.height) * .5, i = Math.abs(t) * n;
				if (i >= 75) {
					let n = e - a.cx, r = o - a.cy, s = Math.max(12, Math.hypot(n, r)), c = Math.sign(t) || 1, l = -r / s * c, u = n / s * c, d = n / s, f = r / s, p = Math.min(400, 90 + Math.sqrt(i) * 8);
					for (let t = 0; t < 2 && this.fallingDrops.length < 72; t++) this.fallingDrops.push({
						x: e,
						y: o,
						vx: (l * .8 + d * .35) * p * (.7 + Math.random() * .45),
						vy: (u * .8 + f * .35) * p * (.7 + Math.random() * .45) - 16,
						r: 1.15 + Math.random() * .55,
						alpha: .82
					});
					return {
						hitY: o,
						col: a
					};
				}
				if (a.state.drips.length < 6 && Math.random() < .22) {
					let t = Gr(a, e);
					a.state.drips.push({
						relX: t / Math.max(1, a.width),
						radius: 1,
						maxRadius: 2.3 + Math.random() * 1.4,
						shimmerPhase: Math.random() * Math.PI * 2
					});
				}
				return r && a.state.icicles.length < Math.min(12, Math.floor(a.width / 26)) && Math.random() < .08 && a.state.icicles.push({
					relX: Gr(a, e),
					length: 2.5,
					targetLength: 10 + Math.random() * 16,
					baseWidth: 2.8 + Math.random() * 2.4,
					glintPhase: Math.random() * Math.PI * 2,
					lean: (Math.random() - .35) * 1.4
				}), {
					hitY: o,
					col: a
				};
			}
		}
		return null;
	}
	trySettleLeaf(e, t, n, r, i) {
		if (Math.random() > .35) return !1;
		for (let a = 0; a < this.colliders.length; a++) {
			let o = this.colliders[a];
			if (o.kind === "header" || o.kind === "circle" || Math.abs(o.state.angularVelRad ?? 0) * Math.min(o.width, o.height) * .5 >= 45 || e < o.left + 8 || e > o.right - 8) continue;
			let s = Ur(o, e - o.left);
			if (s !== null && Math.abs(t - s) < 7 && o.state.leaves.length < 5) return o.state.leaves.push({
				relX: Math.max(6, Math.min(o.width - 8, e - o.left)),
				rot: (Math.random() - .5) * .85,
				colorIdx: r,
				species: or(Math.floor(e * 13 + t * 7 + r), i),
				size: Math.max(3.6, n * 1.15),
				flutterPhase: Math.random() * Math.PI * 2,
				isPetal: i
			}), !0;
		}
		return !1;
	}
	isInPrecipShadow(e, t, n) {
		for (let r = 0; r < this.colliders.length; r++) {
			let i = this.colliders[r];
			if (i.kind === "header" || i.kind === "circle" || t <= i.bottom || t > i.bottom + 92) continue;
			let a = e - (t - i.bottom) * n;
			if (a >= i.left + 8 && a <= i.right - 8) {
				if (i.kind === "wordart" && Ur(i, a - i.left) === null) continue;
				return !0;
			}
		}
		return !1;
	}
	step(e, t, n, r, i, a, o = {}) {
		let s = performance.now();
		for (this.hasSpinningCollider = !1; this.pendingEjectedLeaves.length > 0 && a.length < 24;) {
			let e = this.pendingEjectedLeaves.shift();
			e && a.push(e);
		}
		this.pendingEjectedLeaves.length = 0, this.pointer.active && s - this.pointer.lastMoveAt > 65 && (this.pointer.vx *= .82, this.pointer.vy *= .82, this.pointer.speed = Math.hypot(this.pointer.vx, this.pointer.vy));
		for (let t = this.pointer.bursts.length - 1; t >= 0; t--) {
			let n = this.pointer.bursts[t];
			n.age += e, n.age >= n.maxAge && this.pointer.bursts.splice(t, 1);
		}
		let c = o.tempF ?? (t === "frost" ? 24 : t === "snow" ? 27 : t === "freezing_rain" ? 29 : 48), l = Yn(this.motion), u = l.gx, d = l.gy, f = l.ix, p = l.iy, m = D(c), h = o.humidity ?? 70, g = Math.max(.05, Math.min(1, o.intensity ?? n * .25)), _ = t === "snow" || t === "sleet", v = t === "freezing_rain" || t === "sleet" || t === "frost" && n >= 3, y = t === "rain" || t === "freezing_rain" || t === "storm", b = t === "rain" || t === "storm" || t === "freezing_rain", x = 4 + g * 20, S = o.shortwaveWm2 ?? (o.isDay ? 220 * (1 - (o.cloudCoverPct ?? 30) / 140) : 0), C = o.precipMmH ?? (b ? 2.5 + g * 10 : 0), w = (o.windDirectionDeg ?? 285) * Math.PI / 180, T = Math.sin(w) >= 0 ? 1 : -1, E = t === "freezing_fog" || t === "frost" && m <= -2 && i >= 8;
		this.thermalThawPulse > 0 && (this.thermalThawPulse = Math.max(0, this.thermalThawPulse - e));
		let O = ne(m), ee = N(m, b, o.isDay ? .45 : 0), k = B(m, i, b ? 2.5 + g * 6 : .8), A = he(m, h, i, S, .24);
		this.currentSnowDensityKgM3 = O;
		let j = typeof window < "u" ? Math.max(1, window.innerWidth) : 1280, M = typeof window < "u" ? window.innerHeight : 720, te = 0, re = 0;
		for (let b = 0; b < this.colliders.length; b++) {
			let w = this.colliders[b], D = w.state, j = D.snowBins;
			if ((D.sloughCooldown ?? 0) > 0 && (D.sloughCooldown = Math.max(0, (D.sloughCooldown ?? 0) - e)), (D.animImpulseCooldown ?? 0) > 0 && (D.animImpulseCooldown = Math.max(0, (D.animImpulseCooldown ?? 0) - e)), (D.idlePulseCooldown ?? 0) > 0 && (D.idlePulseCooldown = Math.max(0, (D.idlePulseCooldown ?? 0) - e)), (D.spinFlingCooldown ?? 0) > 0 && (D.spinFlingCooldown = Math.max(0, (D.spinFlingCooldown ?? 0) - e)), w.kind !== "header") {
				let t = this.sampleColliderAngularVelocity(w, s), n = w.kind === "circle" ? w.radius : Math.max(24, Math.min(w.width, w.height) * .5), r = Math.abs(t) * n;
				r >= 40 && (this.hasSpinningCollider = !0, this.applyCentrifugalFling(w, e, t, n, r, a));
			}
			let M = D.wetness ?? 0;
			y ? M = Math.min(1, M + e * (.14 + g * .22)) : h >= 90 && c > 36 ? M = Math.min(.65, M + e * .03) : M > 0 && (M = Math.max(0, M - A.dryingRatePerSec * e * 1.4)), D.wetness = M, te += M, re++;
			let ne = D.pollenDust ?? 0;
			o.aerosolRegime === "pollen" ? ne = Math.min(1, ne + e * (.04 + g * .06)) : y ? ne = Math.max(0, ne - e * .35) : ne > 0 && (ne = Math.max(0, ne - e * (.02 + i * .004))), D.pollenDust = ne;
			let N = D.snowDensityKgM3 ?? O, ie = _ ? Math.min(.06, e * Math.max(.05, g) * .08) : 0;
			D.snowDensityKgM3 = ie > 0 ? N * (1 - ie) + O * ie : N;
			let P = Math.min(.14, ee + (this.thermalThawPulse > 0 ? .065 : 0));
			D.lwc = (D.lwc ?? 0) * .92 + P * .08, D.sinterAgeSec = _ ? Math.min(45, (D.sinterAgeSec ?? 2) + e * .6) : (D.sinterAgeSec ?? 2) + e;
			let F = 0;
			for (let e = 0; e < j.length; e++) F += j[e] ?? 0;
			let I = j.length > 0 ? F / j.length : 0, L = ge({
				depthPx: I,
				lwc: D.lwc ?? 0,
				densityKgM3: D.snowDensityKgM3 ?? O,
				crustStrength: D.crustStrength ?? 0,
				albedo: D.albedo ?? .84,
				tempC: m,
				rhPct: h,
				windMph: i,
				shortwaveWm2: S,
				rainMmH: C,
				isSnowing: _,
				dt: e
			});
			D.snowDensityKgM3 = L.nextDensityKgM3, D.crustStrength = L.nextCrustStrength, D.albedo = L.nextAlbedo, _ || (D.lwc = L.nextLwc);
			let ae = w.kind === "circle" ? w.radius : Math.min(w.width, w.height) * .5, oe = Math.abs(D.angularVelRad ?? 0) * ae >= 45;
			if (!oe && L.compactionSettlementPx > .001 && I > .8) {
				let e = Math.max(.92, 1 - L.compactionSettlementPx / Math.max(1.5, I));
				for (let t = 0; t < j.length; t++) (j[t] ?? 0) > 0 && (j[t] = j[t] * e);
			}
			if (_ && w.kind !== "header" && !oe) {
				let n = e * (t === "snow" ? .18 + g * 2.1 : .1 + g * .95);
				for (let e = 0; e < j.length; e++) {
					let t = Kr(w, e, x);
					t <= 0 ? j[e] = 0 : (j[e] ?? 0) < t * .92 && (j[e] = Math.min(t, (j[e] ?? 0) + n * (.7 + Math.sin(e * .9 + s * .002) * .3)));
				}
			} else {
				let n = t === "heat" ? Math.max(L.meltPx, e * 4.5) : L.meltPx + L.sublimationPx;
				if (n > 0) for (let e = 0; e < j.length; e++) (j[e] ?? 0) > 0 && (j[e] = Math.max(0, (j[e] ?? 0) - n));
			}
			if (D.rimeNeedles ||= [], E && w.kind !== "header" && w.kind !== "circle") {
				let t = Math.min(10, Math.floor(w.height / 14));
				D.rimeNeedles.length < t && Math.random() < e * (.8 + g * 1.4) && D.rimeNeedles.push({
					relY: .12 + Math.random() * .76,
					length: 1.5,
					targetLength: 5 + Math.random() * (6 + n * 2.8),
					width: 1.4 + Math.random() * 1.3,
					side: T
				});
				for (let t = 0; t < D.rimeNeedles.length; t++) {
					let n = D.rimeNeedles[t];
					n.length < n.targetLength && (n.length = Math.min(n.targetLength, n.length + e * (1.8 + g * 2.4)));
				}
			} else if (D.rimeNeedles.length > 0) {
				let t = m > 0 ? e * 3.2 : e * .35;
				for (let e = D.rimeNeedles.length - 1; e >= 0; e--) D.rimeNeedles[e].length -= t, D.rimeNeedles[e].length <= .4 && D.rimeNeedles.splice(e, 1);
			}
			for (let t = 0; t < j.length - 1; t++) {
				if (w.kind === "wordart" && w.wordart) {
					let e = w.wordart.topProfile[t] ?? -1, n = w.wordart.topProfile[t + 1] ?? -1;
					if (e < 0 || n < 0 || Math.abs(e - n) > 7) continue;
				}
				let n = (j[t] ?? 0) - (j[t + 1] ?? 0);
				if (Math.abs(n) > 1.25) {
					let r = n * Math.min(.32, e * 6.5);
					j[t] = (j[t] ?? 0) - r, j[t + 1] = (j[t + 1] ?? 0) + r;
				}
			}
			let se = ke({
				material: "snow",
				tempC: m,
				rhPct: h,
				lwc: D.lwc ?? 0,
				densityKgM3: D.snowDensityKgM3 ?? O,
				crustStrength: D.crustStrength ?? 0,
				wetness: D.wetness ?? 0
			}), ce = l.active ? Ae(u, d, f * .9, se, Math.sign(D.snowSlideVel ?? 0)) : 0;
			if (ce === 0 && Math.abs(D.snowSlideVel ?? 0) < 6) D.snowSlideVel = 0;
			else {
				let t = ((D.snowSlideVel ?? 0) + ce * 115 * e) * Math.exp(-e * (2.2 + se.muKinetic * 2.4));
				(D.snowSlideVel ?? 0) !== 0 && t * (D.snowSlideVel ?? 0) < 0 && ce === 0 && (t = 0), D.snowSlideVel = Math.max(-480, Math.min(480, t));
			}
			let le = D.snowSlideVel ?? 0;
			if (w.kind !== "header" && Math.abs(le) > 1 && j.length >= 2) {
				let t = le > 0 ? 1 : -1, n = Math.abs(le) * e / Math.max(1, D.binWidth), r = Math.max(1, Math.min(6, Math.ceil(n / .42))), i = Math.min(.44, n / r), a = t > 0 ? j.length - 1 : 0, o = t > 0 ? -1 : j.length, s = t > 0 ? w.width - 2 : 2, c = w.left + s, l = (Ur(w, s) ?? w.top) - 2, f = 0, p = (e, n, r, i) => {
					if (!(e <= 0)) {
						for (D.edgeSpillAccum = (D.edgeSpillAccum ?? 0) + e; (D.edgeSpillAccum ?? 0) >= .95 && f < 3 && this.sloughChunks.length < 88;) D.edgeSpillAccum = (D.edgeSpillAccum ?? 0) - .95, f++, this.sloughChunks.push({
							x: n,
							y: r,
							vx: le * .65 + u * 65,
							vy: d * 65,
							width: i,
							height: Math.min(7.5, Math.max(3.6, 3.2 + Math.min(e, 3.5))),
							rot: (Math.random() - .5) * .4,
							rotSpeed: t * 3.1,
							densityKgM3: D.snowDensityKgM3 ?? O,
							lwc: D.lwc ?? 0,
							alpha: .94,
							mode: "slab_fracture",
							sourceEl: w.el
						});
						(D.edgeSpillAccum ?? 0) > 4 && (D.edgeSpillAccum = 4);
					}
				};
				for (let e = 0; e < r; e++) for (let e = a; e !== o; e -= t) {
					let n = j[e] ?? 0;
					if (n <= .15) continue;
					if (w.kind === "wordart" && w.wordart && e + t >= 0 && e + t < j.length) {
						let r = w.wordart.topProfile[e] ?? -1, a = w.wordart.topProfile[e + t] ?? -1;
						if (r < 0 || a < 0 || Math.abs(r - a) > 9) {
							let t = n * i;
							j[e] = n - t, p(t, w.left + (e + .5) * D.binWidth, (Ur(w, (e + .5) * D.binWidth) ?? w.top) - 2, 6);
							continue;
						}
					}
					let r = e + t, a = n * i;
					if (j[e] = n - a, r >= 0 && r < j.length) {
						let e = Kr(w, r, x), t = Math.max(0, e - (j[r] ?? 0)), n = Math.min(a, t);
						j[r] = (j[r] ?? 0) + n;
						let i = a - n;
						i > 0 && p(i, c, l, 6);
					} else p(a, c, l, 7);
				}
			}
			if (w.kind !== "header" && l.active && d < -.15 && ((D.crustStrength ?? 0) < .35 || d < -.55)) {
				let t = Math.min(.65, e * (Math.abs(d) * 2.8 + l.shakeG * .9));
				for (let e = 0; e < j.length; e += 2) {
					let n = j[e] ?? 0;
					if (n <= .8) continue;
					let r = n * t;
					if (j[e] = Math.max(0, n - r), r > .35 && this.sloughChunks.length < 88 && Math.random() < .45) {
						let t = (e + .5) * D.binWidth, i = Ur(w, t) ?? w.top;
						this.sloughChunks.push({
							x: w.left + t,
							y: i - n * .5,
							vx: u * 65 + (Math.random() - .5) * 30,
							vy: d * 65,
							width: Math.max(5, D.binWidth * 1.4),
							height: Math.min(7, 2.5 + r),
							rot: (Math.random() - .5) * .5,
							rotSpeed: (Math.random() - .5) * 4,
							densityKgM3: D.snowDensityKgM3 ?? O,
							lwc: D.lwc ?? 0,
							alpha: .92,
							mode: "slab_fracture",
							sourceEl: w.el
						});
					}
				}
			}
			let z = l.active ? Math.min(Math.PI * .45, Math.abs(l.gAngle) * .85) : 0, ue = i + (l.active ? l.shakeG * 18 : 0), de = w.kind === "wordart" ? 4 : 6, fe = w.kind === "wordart" ? 2.4 : 3.2;
			if (w.kind !== "header" && j.length >= de && (D.sloughCooldown ?? 0) <= 0 && this.sloughChunks.length < 44) {
				let e = 0, t = 0, n = 0;
				for (let r = 1; r < j.length - 1; r++) {
					let i = j[r] ?? 0;
					if (i <= 2) continue;
					let a = j[r - 1] ?? 0, o = j[r + 1] ?? 0, s = (r + .5) * D.binWidth, c = .14;
					if (w.kind === "wordart" && w.wordart) {
						if ((w.wordart.topProfile[r] ?? -1) < 0) continue;
						c = Math.atan(Math.min(1.8, Math.abs(w.wordart.slopeProfile[r] ?? .35))) * .85;
					} else w.kind === "circle" ? c = Math.asin(Math.min(.95, Math.abs(s - w.radius) / Math.max(1, w.radius))) : (s < 18 || s > w.width - 18) && (c = .48);
					let l = Math.atan2(Math.max(Math.abs(i - a), Math.abs(i - o)), D.binWidth * .72), u = Math.min(Math.PI * .47, l * .62 + c + z);
					i * u > t * n && (t = i, e = r, n = u);
				}
				if (t >= fe) {
					let r = t > x * .72 || n > .58, a = R({
						depthPx: t,
						slopeRad: n,
						densityKgM3: D.snowDensityKgM3 ?? O,
						lwc: D.lwc ?? 0,
						sinterAgeSec: D.sinterAgeSec ?? 4,
						windMph: ue,
						isOverhang: r,
						crustStrength: D.crustStrength ?? 0
					});
					if (a.shouldSlough) {
						let n = a.mode === "dry_spindrift" ? 1 : a.mode === "slab_fracture" ? 2 : 3, r = Math.max(0, e - n), o = Math.min(j.length - 1, e + n), s = 0;
						for (let e = r; e <= o; e++) {
							let t = j[e] ?? 0, n = t * a.releaseFraction;
							j[e] = Math.max(0, t - n), s += n * D.binWidth;
						}
						let c = w.left + (e + .5) * D.binWidth, l = Ur(w, (e + .5) * D.binWidth) ?? w.top;
						if (a.mode === "dry_spindrift") for (let e = 0; e < 4 && this.puffs.length < 76; e++) this.puffs.push({
							x: c + (Math.random() - .5) * 8,
							y: l - t * .75,
							vx: Math.max(28, i * 4.5) + (Math.random() - .3) * 35,
							vy: -12 - Math.random() * 24,
							r: 1 + Math.random() * 1.4,
							age: 0,
							maxAge: .45 + Math.random() * .3,
							iceBlue: Math.random() > .4
						});
						else if (s > 6) {
							let n = (e + .5) * D.binWidth >= w.width * .5 ? 1 : -1;
							this.sloughChunks.push({
								x: c,
								y: l - t * .4,
								vx: n * (18 + Math.random() * 24) + i * 1.1,
								vy: -8 + Math.random() * 14,
								width: Math.max(6, Math.min(18, (o - r + 1) * D.binWidth * .85)),
								height: Math.max(3.2, Math.min(9.5, t * a.releaseFraction * .78)),
								rot: (Math.random() - .5) * .35,
								rotSpeed: n * (1.8 + Math.random() * 2.8),
								densityKgM3: D.snowDensityKgM3 ?? O,
								lwc: D.lwc ?? 0,
								alpha: .94,
								mode: a.mode,
								sourceEl: w.el
							}), this.totalSloughEvents++, a.mode === "wet_slush" && this.fallingDrops.length < 52 && this.fallingDrops.push({
								x: c,
								y: l,
								vx: n * 12,
								vy: 24,
								r: 1.4,
								alpha: .78
							});
						}
						D.sloughCooldown = a.mode === "dry_spindrift" ? .35 : .95;
					}
				}
			}
			if (this.pointer.active && this.pointer.speed > 24 && w.kind !== "header") {
				let e = this.pointer.x, t = this.pointer.y;
				if (e >= w.left - 24 && e <= w.right + 24 && t >= w.top - 26 && t <= w.bottom + 14) {
					let n = e - w.left, r = 26 + Math.min(22, this.pointer.speed * .025), i = Math.max(0, Math.floor((n - r) / D.binWidth)), a = Math.min(j.length - 1, Math.ceil((n + r) / D.binWidth));
					for (let n = i; n <= a; n++) {
						let i = w.left + (n + .5) * D.binWidth, a = Ur(w, i - w.left);
						if (a === null) continue;
						let o = j[n] ?? 0;
						if (o <= .2) continue;
						let s = Math.hypot(i - e, a - o * .5 - t);
						if (s < r) {
							let e = (1 - s / r) * o * .72;
							j[n] = Math.max(0, o - e), e > .7 && this.puffs.length < 72 && Math.random() < .45 && this.puffs.push({
								x: i,
								y: a - o * .6,
								vx: this.pointer.vx * .35 + (Math.random() - .5) * 90,
								vy: Math.min(-25, this.pointer.vy * .25 - 40 - Math.random() * 55),
								r: 1.1 + Math.random() * 1.4,
								age: 0,
								maxAge: .48 + Math.random() * .25,
								iceBlue: Math.random() > .5
							});
						}
					}
				}
			}
			for (let e = 0; e < this.pointer.bursts.length; e++) {
				let t = this.pointer.bursts[e];
				if (t.age < .08 && w.kind !== "header" && t.x >= w.left - 90 && t.x <= w.right + 90 && Math.abs(t.y - w.top) < 90) for (let e = 0; e < j.length; e++) {
					let n = w.left + (e + .5) * D.binWidth, r = Math.hypot(n - t.x, w.top - t.y);
					r < 85 && (j[e] ?? 0) > .4 && (j[e] = Math.max(0, (j[e] ?? 0) * (.35 + r / 85 * .65)));
				}
			}
			let B = I > 1.6 && (m > .2 || this.thermalThawPulse > 0 || w.kind === "wordart");
			if ((y || B && I > 2.2) && D.drips.length < 4 && Math.random() < e * ((y ? .55 : .22) + n * .35)) {
				let e = Gr(w);
				D.drips.push({
					relX: e / Math.max(1, w.width),
					radius: .9,
					maxRadius: 2.2 + Math.random() * 1.4,
					shimmerPhase: Math.random() * Math.PI * 2
				});
			}
			let pe = ke({
				material: "water",
				tempC: m,
				rhPct: h,
				wetness: D.wetness ?? (y ? .6 : .2),
				isSurfaceFilm: !0
			}), me = l.active ? Ae(u, d, f, pe, 0) : 0;
			for (let t = D.drips.length - 1; t >= 0; t--) {
				let r = D.drips[t];
				r.shimmerPhase += e * 4, l.active && me !== 0 && (r.relX = Math.max(.03, Math.min(.97, r.relX + me * 8.5 * e / Math.max(24, w.width))));
				let i = w.width * r.relX, a = w.left + i, o = Wr(w, i);
				if (o === null) {
					D.drips.splice(t, 1);
					continue;
				}
				let s = o + r.radius, c = this.pointer.active && this.pointer.speed > 45 && Math.hypot(a - this.pointer.x, s - this.pointer.y) < 34, m = 9.80665 * Math.hypot(u + f, d + p), h = l.active && Ce(r.radius * 1.5, m), g = l.active && d < -.15;
				r.radius += e * (y ? .55 + n * .28 : -.8), r.radius >= r.maxRadius || c || h || g ? (this.fallingDrops.length < 48 && this.fallingDrops.push({
					x: a,
					y: s,
					vx: c ? this.pointer.vx * .18 : u * 38 + f * 120,
					vy: c ? Math.max(40, this.pointer.vy * .15) : d * 38 + p * 120,
					r: Math.max(1.2, r.radius * .72),
					alpha: .75
				}), D.drips.splice(t, 1)) : r.radius < .35 && D.drips.splice(t, 1);
			}
			if (v) {
				let t = w.kind === "header" ? Math.min(20, Math.floor(w.width / 52)) : Math.min(10, Math.floor(w.width / 24));
				D.icicles.length < t && Math.random() < e * (.45 + n * .55) && D.icicles.push({
					relX: Gr(w),
					length: 3,
					targetLength: (w.kind === "header" ? 12 : 9) + Math.random() * (6 + n * 3.5),
					baseWidth: 2.6 + Math.random() * 2.2,
					glintPhase: Math.random() * Math.PI * 2,
					lean: Math.min(2.6, i * .035) + (Math.random() - .5) * .8
				});
			}
			for (let t = D.icicles.length - 1; t >= 0; t--) {
				let r = D.icicles[t], i = Wr(w, r.relX);
				if (i === null) {
					D.icicles.splice(t, 1);
					continue;
				}
				let a = w.left + r.relX, o = i + r.length * .5, s = this.pointer.active && this.pointer.speed > 140 && Math.hypot(a - this.pointer.x, o - this.pointer.y) < 32, c = this.pointer.bursts.some((e) => e.age < .08 && Math.hypot(a - e.x, o - e.y) < 75), m = l.active ? Math.abs(u * 9.80665 + f * 9.80665) : 0, h = m > .5 && r.length >= 4 && Te(r.length, Math.max(1.3, r.baseWidth * .5), m);
				if (s || c || h) r.length >= 4 && this.iceShards.length < 48 && this.iceShards.push({
					x: a + r.lean * .5,
					y: o,
					vx: s ? this.pointer.vx * .28 + (Math.random() - .5) * 80 : h ? u * 70 + f * 160 + (Math.random() - .5) * 40 : (Math.random() - .5) * 140,
					vy: s ? Math.max(25, this.pointer.vy * .2) : h ? d * 55 + p * 140 : -40 + Math.random() * 60,
					rot: 0,
					rotSpeed: (Math.random() - .5) * 12,
					len: r.length * .72,
					width: r.baseWidth * .85,
					alpha: .92
				}), D.icicles.splice(t, 1);
				else if (v) {
					if (r.glintPhase += e * 1.8, r.length < r.targetLength) r.length = Math.min(r.targetLength, r.length + e * (1.2 + n * .75 * k.icicleGrowthRate));
					else if (r.length >= 9 && (k.basalDetachmentRisk > .38 || this.thermalThawPulse > 0) && Math.random() < e * (.16 * k.basalDetachmentRisk + (this.thermalThawPulse > 0 ? .35 : 0)) && this.iceShards.length < 48) {
						this.iceShards.push({
							x: a + r.lean * .4,
							y: o,
							vx: (Math.random() - .5) * 18,
							vy: 20,
							rot: r.lean * .05,
							rotSpeed: (Math.random() - .5) * 5.5,
							len: r.length * .85,
							width: r.baseWidth * .9,
							alpha: .92
						}), D.icicles.splice(t, 1);
						continue;
					} else r.length >= 10 && Math.random() < e * .14 * k.dripFraction && this.fallingDrops.length < 48 && this.fallingDrops.push({
						x: a + r.lean,
						y: i + r.length,
						vx: 0,
						vy: 28,
						r: 1.25,
						alpha: .8
					});
				} else r.length -= e * 3.8, r.length <= .6 && D.icicles.splice(t, 1);
			}
			let he = ke({
				material: "leaves",
				tempC: m,
				rhPct: h,
				wetness: D.wetness ?? (h >= 80 ? .65 : .12)
			}), _e = l.active ? Ae(u, d, f, he, 0) : 0;
			for (let o = D.leaves.length - 1; o >= 0; o--) {
				let s = D.leaves[o];
				s.flutterPhase += e * (2.5 + i * .12), l.active && _e !== 0 && (s.relX += _e * 14 * e);
				let c = w.left + s.relX, m = (Ur(w, s.relX) ?? w.top) + .9, h = this.pointer.active && this.pointer.speed > 32 && Math.hypot(c - this.pointer.x, m - this.pointer.y) < 42, g = (i > 26 || t === "wind" && n >= 3) && Math.random() < e * .32, _ = l.active && (l.shakeG > .75 || Math.abs(_e) > 1.2 || d < -.15 || s.relX < -4 || s.relX > w.width + 4) && (Math.random() < e * Math.max(1.4, Math.abs(_e) * .8) || d < -.15 || s.relX < -4 || s.relX > w.width + 4), v = this.pointer.bursts.some((e) => e.age < .1 && Math.hypot(c - e.x, m - e.y) < 120);
				(h || g || _ || v || t !== "wind" && r !== "fall" && r !== "spring") && (D.leaves.splice(o, 1), (h || g || _ || v) && a.length < 24 && a.push({
					x: c,
					y: m - 3,
					vx: h ? this.pointer.vx * .35 + (Math.random() - .3) * 80 : _ ? u * 180 + f * 260 + (Math.random() - .5) * 60 : 120 + i * 4,
					vy: h ? Math.min(-45, this.pointer.vy * .25 - 45) : _ ? d * 140 + p * 180 - 25 : -35 - Math.random() * 40,
					r: s.size,
					rot: s.rot,
					rotSpeed: (Math.random() - .5) * 6.5,
					colorIdx: s.colorIdx,
					species: s.species,
					isPetal: s.isPetal
				}));
			}
		}
		this._averageWetness = re > 0 ? Number((te / re).toFixed(3)) : 0;
		let ie = (u + f) * 880, P = (d + p) * 880;
		for (let t = this.fallingDrops.length - 1; t >= 0; t--) {
			let n = this.fallingDrops[t], r = n.y;
			n.vx += ie * e, n.vy += P * e, n.x += n.vx * e, n.y += n.vy * e, n.alpha -= e * .45, n.vy > 60 && d > .15 && this.tryCollideDrop(n.x, n.y, r, !1) ? (this.puffs.length < 64 && this.puffs.push({
				x: n.x,
				y: n.y - 1,
				vx: (Math.random() - .5) * 45,
				vy: -28 - Math.random() * 20,
				r: 1,
				age: 0,
				maxAge: .25,
				iceBlue: !0
			}), this.fallingDrops.splice(t, 1)) : n.y > M + 12 ? (o.onBasinDeposit?.({
				kind: "rain",
				xNorm: Math.max(.01, Math.min(.99, n.x / j)),
				mass: .35,
				velocityY: n.vy,
				radius: n.r
			}), this.fallingDrops.splice(t, 1)) : (n.alpha <= .05 || n.y < -36 || n.x < -36 || n.x > j + 36) && this.fallingDrops.splice(t, 1);
		}
		let F = (u + f) * 920, I = (d + p) * 920;
		for (let t = this.iceShards.length - 1; t >= 0; t--) {
			let n = this.iceShards[t], r = n.y;
			n.vx += F * e, n.vy += I * e, n.x += n.vx * e, n.y += n.vy * e, n.rot += n.rotSpeed * e, n.alpha -= e * .35, n.vy > 80 && d > .15 && this.tryCollideDrop(n.x, n.y, r, !1) && (n.vy = -Math.abs(n.vy) * .28, n.vx += (Math.random() - .5) * 90, n.len *= .65, n.len < 2.5) ? this.iceShards.splice(t, 1) : n.y > M + 24 ? (o.onBasinDeposit?.({
				kind: "shard",
				xNorm: Math.max(.01, Math.min(.99, n.x / j)),
				mass: .85,
				velocityY: n.vy,
				radius: Math.max(1.8, n.width * .75)
			}), this.iceShards.splice(t, 1)) : (n.alpha <= .05 || n.y < -36 || n.x < -36 || n.x > j + 36) && this.iceShards.splice(t, 1);
		}
		for (let t = this.puffs.length - 1; t >= 0; t--) {
			let n = this.puffs[t];
			n.age += e, n.age >= n.maxAge ? this.puffs.splice(t, 1) : (n.vx += (u + f) * 190 * e, n.vy += (d + p) * 190 * e, n.vx *= .96, n.x += n.vx * e, n.y += n.vy * e);
		}
		let L = (u + f) * 680, ae = (d + p) * 680;
		for (let t = this.sloughChunks.length - 1; t >= 0; t--) {
			let n = this.sloughChunks[t], r = n.y;
			n.vx += L * e, n.vy += ae * e, n.vx *= .992, n.x += n.vx * e, n.y += n.vy * e, n.rot += n.rotSpeed * e;
			let i = !1;
			for (let e = 0; e < this.colliders.length; e++) {
				let t = this.colliders[e];
				if (t.el === n.sourceEl || t.kind === "header" || n.x < t.left + 4 || n.x > t.right - 4) continue;
				let a = Ur(t, n.x - t.left);
				if (a !== null && r <= a + 2 && n.y >= a - 2 && n.y <= a + 20) {
					let e = Math.min(t.state.snowBins.length - 1, Math.max(0, Math.floor((n.x - t.left) / t.state.binWidth))), r = n.height * .45;
					for (let n = Math.max(0, e - 1); n <= Math.min(t.state.snowBins.length - 1, e + 1); n++) {
						let i = Kr(t, n, x);
						t.state.snowBins[n] = Math.min(i, (t.state.snowBins[n] ?? 0) + r * (n === e ? 1 : .6));
					}
					for (let e = 0; e < 5 && this.puffs.length < 80; e++) this.puffs.push({
						x: n.x + (Math.random() - .5) * 12,
						y: a - 1,
						vx: n.vx * .25 + (Math.random() - .5) * 85,
						vy: -25 - Math.random() * 45,
						r: 1.2 + Math.random() * 1.5,
						age: 0,
						maxAge: .35 + Math.random() * .22,
						iceBlue: n.lwc > .02
					});
					i = !0;
					break;
				}
			}
			!i && n.y > M + 24 ? (o.onBasinDeposit?.({
				kind: "slough",
				xNorm: Math.max(.01, Math.min(.99, n.x / j)),
				mass: Math.max(.8, n.width * n.height / 40),
				velocityY: n.vy,
				radius: Math.max(2, n.height * .4)
			}), this.sloughChunks.splice(t, 1)) : (i || n.y < -36 || n.x < -48 || n.x > j + 48) && this.sloughChunks.splice(t, 1);
		}
	}
	render(e, t, n = 0, r = 0, i = "all") {
		e.save(), e.translate(-n, -r);
		for (let n = 0; n < this.colliders.length; n++) {
			let r = this.colliders[n];
			if (i === "document" && r.fixed || i === "fixed" && !r.fixed) continue;
			let a = r.state;
			if (r.kind !== "header") {
				let n = a.snowBins, i = -1, o = null;
				for (let s = 0; s <= n.length; s++) {
					let c = s < n.length ? n[s] ?? 0 : 0, l = s < n.length ? Math.min(r.width, (s + .5) * a.binWidth) : 0, u = s < n.length ? Ur(r, l) : null, d = r.kind === "wordart" ? .2 : .35, f = s < n.length && c > d && u !== null;
					f && r.kind === "wordart" && u !== null && o !== null && Math.abs(u - o) > 7.5 && i !== -1 ? (this.drawSnowSegment(e, r, i, s - 1, t), i = s) : f && i === -1 ? i = s : !f && i !== -1 && (this.drawSnowSegment(e, r, i, s - 1, t), i = -1), o = f ? u : null;
				}
			}
			if (a.icicles.length > 0) {
				let n = Yn(this.motion), i = n.active ? Math.max(-1.15, Math.min(1.15, n.gAngle)) : 0;
				for (let n = 0; n < a.icicles.length; n++) {
					let o = a.icicles[n], s = Wr(r, o.relX);
					if (s === null) continue;
					let c = s - (r.kind === "circle" ? 1.5 : 1), l = r.left + o.relX, u = o.lean + Math.sin(i) * o.length * .72, d = Math.cos(i * .7) * o.length, f = l + u, p = c + d, m = o.baseWidth * .5;
					e.beginPath(), e.ellipse(l, c + .5, m * 1.18, 1.4, 0, 0, Math.PI * 2), e.fillStyle = t ? "rgba(224,242,254,0.62)" : "rgba(255,255,255,0.72)", e.fill();
					let h = e.createLinearGradient(l, c, f, p);
					if (h.addColorStop(0, t ? "rgba(224,242,254,0.92)" : "rgba(240,249,255,0.95)"), h.addColorStop(.42, "rgba(186,230,253,0.76)"), h.addColorStop(.75, "rgba(147,197,253,0.52)"), h.addColorStop(1, "rgba(125,211,252,0.20)"), e.fillStyle = h, e.beginPath(), e.moveTo(l - m, c), e.quadraticCurveTo(l - m * .32 + u * .45, c + d * .55, f, p), e.quadraticCurveTo(l + m * .32 + u * .45, c + d * .55, l + m, c), e.closePath(), e.fill(), o.length > 8) {
						e.strokeStyle = "rgba(255,255,255,0.34)", e.lineWidth = .6;
						for (let t of [.28, .56]) {
							let n = m * (1 - t * .62), r = l + u * t, i = c + d * t;
							e.beginPath(), e.moveTo(r - n, i), e.lineTo(r + n, i), e.stroke();
						}
					}
					e.strokeStyle = `rgba(255,255,255,${(.42 + .48 * Math.sin(o.glintPhase)).toFixed(3)})`, e.lineWidth = .75, e.beginPath(), e.moveTo(l - m * .34, c + 1), e.lineTo(l + u * .85, c + d * .85), e.stroke(), o.length >= 10 && (e.beginPath(), e.arc(f, p, .85, 0, Math.PI * 2), e.fillStyle = "rgba(224,242,254,0.88)", e.fill());
				}
			}
			if (a.drips.length > 0) for (let n = 0; n < a.drips.length; n++) {
				let i = a.drips[n], o = r.width * i.relX, s = Wr(r, o);
				if (s === null) continue;
				let c = s - (r.kind === "circle" ? 1.2 : .8), l = r.left + o;
				e.beginPath(), e.ellipse(l, c + .3, i.radius * .9, 1, 0, 0, Math.PI * 2), e.fillStyle = t ? "rgba(186,230,253,0.48)" : "rgba(14,165,233,0.40)", e.fill(), e.beginPath(), e.arc(l, c + i.radius * .55, i.radius, 0, Math.PI * 2), e.fillStyle = t ? "rgba(186,230,253,0.72)" : "rgba(14,165,233,0.56)", e.fill(), e.beginPath(), e.arc(l - i.radius * .28, c + i.radius * .3, Math.max(.5, i.radius * .3), 0, Math.PI * 2), e.fillStyle = "rgba(255,255,255,0.88)", e.fill();
			}
			if (a.leaves.length > 0) for (let n = 0; n < a.leaves.length; n++) {
				let i = a.leaves[n], o = r.left + i.relX, s = Ur(r, i.relX);
				if (s === null) continue;
				let c = Math.sin(i.flutterPhase) * .1;
				dr(e, o, s + .9, {
					species: i.species ?? or(i.colorIdx + n, i.isPetal),
					paletteIdx: i.colorIdx,
					size: Math.max(3.8, i.size * 1.15),
					rot: i.rot + c,
					pitch: .35 + Math.sin(i.flutterPhase * .7) * .25,
					alpha: .92,
					isDark: t,
					shadow: !0
				});
			}
			if (a.rimeNeedles && a.rimeNeedles.length > 0) for (let n = 0; n < a.rimeNeedles.length; n++) {
				let i = a.rimeNeedles[n], o = r.top + r.height * i.relY, s = 0;
				if (r.kind === "circle") {
					let e = o - r.cy, t = Math.sqrt(Math.max(0, r.radius * r.radius - e * e));
					s = Math.max(0, r.radius - t);
				} else if (r.borderRadius > 1.5) {
					let e = r.borderRadius - (o - r.top), t = r.borderRadius - (r.bottom - o), n = Math.max(0, e, t);
					if (n > 0) {
						let e = r.borderRadius;
						s = Math.max(0, e - Math.sqrt(Math.max(0, e * e - n * n)));
					}
				}
				let c = i.side === -1 ? r.left + s + 1.2 : r.right - s - 1.2, l = c + i.side * i.length;
				e.beginPath(), e.moveTo(c, o - i.width * .55), e.lineTo(l, o - .5), e.lineTo(c, o + i.width * .55), e.closePath(), e.fillStyle = t ? "rgba(240, 249, 255, 0.78)" : "rgba(255, 255, 255, 0.88)", e.fill();
			}
			(a.pollenDust ?? 0) > .04 && r.kind !== "header" && r.kind !== "circle" && (e.fillStyle = `rgba(250, 204, 21, ${Math.min(.42, (a.pollenDust ?? 0) * .36).toFixed(3)})`, e.fillRect(r.left + Math.max(4, r.borderRadius), r.top, Math.max(8, r.width - Math.max(8, r.borderRadius * 2)), 1.6));
		}
		if (i === "fixed" || i === "all") {
			if (this.fallingDrops.length > 0) for (let t = 0; t < this.fallingDrops.length; t++) {
				let n = this.fallingDrops[t];
				e.beginPath(), e.ellipse(n.x, n.y, n.r * .8, n.r * 1.6, 0, 0, Math.PI * 2), e.fillStyle = `rgba(186,230,253,${n.alpha.toFixed(3)})`, e.fill();
			}
			if (this.sloughChunks.length > 0) for (let t = 0; t < this.sloughChunks.length; t++) {
				let n = this.sloughChunks[t];
				Math.hypot(n.vx, n.vy) > 110 && (e.beginPath(), e.moveTo(n.x, n.y), e.lineTo(n.x - n.vx * .032, n.y - n.vy * .032), e.strokeStyle = `rgba(224,242,254,${(n.alpha * .42).toFixed(3)})`, e.lineWidth = Math.max(1.2, n.height * .55), e.lineCap = "round", e.stroke()), e.save(), e.translate(n.x, n.y), e.rotate(n.rot);
				let r = n.width * .5, i = n.height * .5, a = n.mode === "wet_slush";
				e.fillStyle = a ? `rgba(203,225,244,${(n.alpha * .9).toFixed(3)})` : `rgba(248,250,252,${n.alpha.toFixed(3)})`, e.strokeStyle = a ? "rgba(148,197,238,0.65)" : "rgba(186,230,253,0.72)", e.lineWidth = .85, e.beginPath(), e.roundRect(-r, -i, n.width, n.height, Math.min(i, 3)), e.fill(), e.stroke(), e.restore();
			}
			if (this.iceShards.length > 0) for (let t = 0; t < this.iceShards.length; t++) {
				let n = this.iceShards[t];
				e.save(), e.translate(n.x, n.y), e.rotate(n.rot), e.fillStyle = `rgba(224,242,254,${n.alpha.toFixed(3)})`, e.beginPath(), e.moveTo(-n.width * .5, -n.len * .5), e.lineTo(n.width * .5, -n.len * .4), e.lineTo(0, n.len * .55), e.closePath(), e.fill(), e.restore();
			}
			if (this.puffs.length > 0) for (let t = 0; t < this.puffs.length; t++) {
				let n = this.puffs[t], r = (1 - n.age / n.maxAge) * .85;
				Math.hypot(n.vx, n.vy) > 130 && (e.beginPath(), e.moveTo(n.x, n.y), e.lineTo(n.x - n.vx * .026, n.y - n.vy * .026), e.strokeStyle = n.iceBlue ? `rgba(224,242,254,${(r * .65).toFixed(3)})` : `rgba(255,255,255,${(r * .68).toFixed(3)})`, e.lineWidth = Math.max(1.1, n.r * 1.15), e.lineCap = "round", e.stroke()), e.beginPath(), e.arc(n.x, n.y, n.r, 0, Math.PI * 2), e.fillStyle = n.iceBlue ? `rgba(224,242,254,${r.toFixed(3)})` : `rgba(255,255,255,${r.toFixed(3)})`, e.fill();
			}
		}
		e.restore();
	}
	computeSeatingOffsetY(e, t, n) {
		if (e.kind === "triangle") return 1.5;
		if (e.kind === "circle") {
			let n = t - e.radius, r = Math.max(.36, Math.sqrt(Math.max(0, e.radius * e.radius - n * n)) / Math.max(1, e.radius));
			return Math.min(e.radius * .3, 2.3 / r);
		}
		if (e.kind === "wordart" && e.wordart) {
			let n = Math.max(0, Math.min(e.wordart.numBins - 1, Math.floor(t / e.wordart.binWidth))), r = e.wordart.topProfile[n] ?? 0, i = e.wordart.bottomProfile[n] ?? e.height;
			return Math.min(1.6, Math.max(.6, (i - r) * .35));
		}
		let r = e.borderRadius;
		if (r > 1.5 && (t < r || t > e.width - r)) {
			let n = t < r ? r - t : t - (e.width - r), i = Math.max(.38, Math.sqrt(Math.max(0, r * r - n * n)) / Math.max(1, r));
			return Math.min(e.height * .34, 1.9 / i);
		}
		return 1.9 + Math.min(.2, n * 0);
	}
	sampleColliderAngularVelocity(e, t) {
		let n = e.state, r = n.angularVelRad ?? 0, i = (n.hotTrackUntil ?? 0) > t || Math.abs(r) > .05, a = r;
		if (typeof HTMLCanvasElement < "u" && e.el instanceof HTMLCanvasElement && e.kind === "circle") {
			let o = i ? 20 : 280, s = n.rotSampleAt;
			if (s === void 0 || t - s >= o) {
				let i = oi(96);
				if (i && e.el.width >= 16 && e.el.height >= 16) try {
					i.clearRect(0, 0, 96, 96), i.drawImage(e.el, 0, 0, 96, 96);
					let o = _i(i.getImageData(0, 0, 96, 96).data, 96);
					if (o && n.canvasRingSig && s !== void 0) {
						let e = (t - s) / 1e3;
						if (e >= .008 && e <= .45) {
							let t = yi(n.canvasRingSig, o, r * e);
							if (t.changed) {
								let n = t.deltaRad / e;
								a = Math.abs(r) > .05 ? r * .35 + n * .65 : n;
							} else t.pixelDiff > .015 ? a = Math.abs(r) >= 6 ? r * .97 : (Math.sign(r) || 1) * 14 : (a = r * Math.exp(-e * 10), Math.abs(a) < .03 && (a = 0));
						}
					}
					o && (n.canvasRingSig = o);
				} catch {}
				n.rotSampleAt = t;
			}
		}
		if (typeof getComputedStyle == "function" && typeof Element < "u" && e.el instanceof Element) {
			let o = i ? 20 : 110, s = n.cssRotSampleAt;
			if (s === void 0 || t - s >= o) {
				let i = fi(e.el, e.kind);
				if (i !== null && n.prevCssAngleRad !== void 0 && s !== void 0) {
					let o = (t - s) / 1e3;
					if (o >= .008 && o <= .45) {
						let t = bi(n.prevCssAngleRad, i);
						if (Math.abs(t) >= .008) {
							let e = t / o;
							Math.abs(e) > Math.abs(a) && (a = Math.abs(r) > .05 ? r * .35 + e * .65 : e);
						} else e.el instanceof HTMLCanvasElement || (a = r * Math.exp(-o * 10), Math.abs(a) < .03 && (a = 0));
					}
				}
				i !== null && (n.prevCssAngleRad = i), n.cssRotSampleAt = t;
			}
		}
		return n.angularVelRad = a, a;
	}
	applyCentrifugalFling(e, t, n, r, i, a) {
		let o = e.state, s = o.snowBins, c = Math.sign(n) || 1, l = o.snowDensityKgM3 ?? this.currentSnowDensityKgM3, u = o.lwc ?? 0;
		if (s.length >= 3) {
			let a = Math.max(-220, Math.min(220, n * r * .45)) * t, d = (o.spinAdvectCarry ?? 0) + a, f = d >= 0 ? Math.floor(d / o.binWidth) : Math.ceil(d / o.binWidth);
			if (o.spinAdvectCarry = d - f * o.binWidth, f !== 0) {
				let t = new Float32Array(s.length);
				for (let n = 0; n < s.length; n++) {
					let r = s[n] ?? 0;
					if (r <= .05) continue;
					let a = n + f, d = (a + .5) * o.binWidth;
					if ((a >= 0 && a < s.length ? Ur(e, d) : null) !== null) t[a] = Math.min(32, (t[a] ?? 0) + r * .94);
					else if (r > .7 && this.sloughChunks.length < 84) {
						let t = e.left + (Math.max(0, Math.min(s.length - 1, a)) + .5) * o.binWidth, n = Ur(e, Math.max(2, Math.min(e.width - 2, t - e.left))) ?? e.cy, d = t - e.cx, f = n - e.cy, p = Math.max(12, Math.hypot(d, f)), m = Math.min(480, 105 + Math.sqrt(i) * 10);
						this.sloughChunks.push({
							x: t,
							y: n,
							vx: (-f / p * c * .8 + d / p * .35) * m,
							vy: (d / p * c * .8 + f / p * .35) * m - 12,
							width: Math.max(5.5, Math.min(12, o.binWidth * 1.8)),
							height: Math.max(2.6, Math.min(6.5, r * .68)),
							rot: (Math.random() - .5) * .5,
							rotSpeed: c * (5 + Math.random() * 8),
							densityKgM3: l,
							lwc: u,
							alpha: .95,
							mode: u > .03 ? "wet_slush" : "slab_fracture",
							sourceEl: e.el
						}), this.totalSloughEvents++;
					}
				}
				s.set(t);
			}
		}
		let d = [], f = 0;
		for (let e = 0; e < s.length; e++) {
			let t = s[e] ?? 0;
			t > .45 && (d.push(e), f += t);
		}
		f > 2 && (o.residualFlingMass = Math.min(28, (o.residualFlingMass ?? 0) + f * .065));
		let p = Math.max(f, o.residualFlingMass ?? 0), m = Math.min(16, 2.2 + i / 90 * 3);
		if (p > .45 && (o.spinFlingCooldown ?? 0) <= 0) {
			let t = Math.min(1, .4 + i / 380), n = Math.min(.75, .28 + t * .45), a = Math.min(7, Math.max(2, Math.round(2.5 + t * 4.5))), f = Math.min(580, 145 + Math.sqrt(i) * 12);
			for (let n = 0; n < a && this.sloughChunks.length < 96; n++) {
				let i, p, m = 4.2;
				if (d.length > 0 && n < Math.ceil(a * .65)) {
					let t = d[Math.floor(n / a * d.length)];
					m = Math.max(2.6, s[t] ?? 3.5);
					let r = (t + .5) * o.binWidth;
					p = Ur(e, r) ?? e.top, i = e.left + r;
				} else {
					let t = -Math.PI * .5 + (Math.random() - .5) * Math.PI * 1.55;
					i = e.cx + Math.cos(t) * r, p = e.cy + Math.sin(t) * r;
				}
				let h = i - e.cx, g = p - e.cy, _ = Math.max(12, Math.hypot(h, g)), v = -g / _ * c, y = h / _ * c, b = h / _, x = g / _, S = f * (.76 + Math.random() * .46);
				this.sloughChunks.push({
					x: i,
					y: p,
					vx: (v * .82 + b * .38) * S + (Math.random() - .5) * 26,
					vy: (y * .82 + x * .38) * S - 14,
					width: Math.max(5.5, Math.min(15, 6.5 + t * 7.5)),
					height: Math.max(2.8, Math.min(7.5, m * .68)),
					rot: (Math.random() - .5) * .6,
					rotSpeed: c * (6 + Math.random() * 10),
					densityKgM3: l,
					lwc: u,
					alpha: .96,
					mode: u > .03 ? "wet_slush" : "dry_spindrift",
					sourceEl: e.el
				}), this.totalSloughEvents++;
			}
			let p = Math.min(16, Math.max(6, Math.round(7 + t * 9)));
			for (let t = 0; t < p && this.puffs.length < 165; t++) {
				let n, i;
				if (d.length > 0 && t % 2 == 0) {
					let t = (d[Math.floor(Math.random() * d.length)] + .5) * o.binWidth;
					i = Ur(e, t) ?? e.top, n = e.left + t;
				} else {
					let t = -Math.PI * .5 + (Math.random() - .5) * Math.PI * 1.75;
					n = e.cx + Math.cos(t) * r, i = e.cy + Math.sin(t) * r;
				}
				let a = n - e.cx, s = i - e.cy, l = Math.max(12, Math.hypot(a, s)), u = -s / l * c, p = a / l * c, m = a / l, h = s / l, g = f * (.85 + Math.random() * .52);
				this.puffs.push({
					x: n + (Math.random() - .5) * 6,
					y: i,
					vx: (u * .86 + m * .34) * g + (Math.random() - .5) * 32,
					vy: (p * .86 + h * .34) * g - 14,
					r: 1.3 + Math.random() * 1.9,
					age: 0,
					maxAge: .4 + Math.random() * .28,
					iceBlue: Math.random() > .4
				});
			}
			for (let e = 0; e < d.length; e++) {
				let t = d[e];
				s[t] = Math.max(0, (s[t] ?? 0) * (1 - n));
			}
			o.residualFlingMass = Math.max(0, (o.residualFlingMass ?? 0) * .86 - .35), o.spinFlingCooldown = .032, this.totalAnimationShedEvents++;
		} else if (d.length > 0) {
			let e = Math.max(0, 1 - m * t);
			for (let t = 0; t < d.length; t++) {
				let n = d[t];
				s[n] = (s[n] ?? 0) * e;
			}
		} else (o.residualFlingMass ?? 0) > 0 && (o.residualFlingMass = Math.max(0, (o.residualFlingMass ?? 0) - t * 6));
		if (o.drips.length > 0) for (let t = o.drips.length - 1; t >= 0; t--) {
			let n = o.drips[t], r = e.width * n.relX, a = Wr(e, r) ?? e.bottom, s = e.left + r, l = s - e.cx, u = a - e.cy, d = Math.max(12, Math.hypot(l, u)), f = Math.min(420, 95 + Math.sqrt(i) * 9);
			this.fallingDrops.length < 72 && this.fallingDrops.push({
				x: s,
				y: a,
				vx: (-u / d * c * .8 + l / d * .35) * f,
				vy: (l / d * c * .8 + u / d * .35) * f,
				r: Math.max(1.2, n.radius * .8),
				alpha: .84
			}), o.drips.splice(t, 1);
		}
		if ((o.wetness ?? 0) > .12 && i >= 95 && this.fallingDrops.length < 68 && Math.random() < t * 8) {
			let t = Math.random() * Math.PI * 2, n = e.cx + Math.cos(t) * r, a = e.cy + Math.sin(t) * r, o = Math.min(440, 110 + Math.sqrt(i) * 10);
			this.fallingDrops.push({
				x: n,
				y: a,
				vx: (-Math.sin(t) * c * .82 + Math.cos(t) * .35) * o,
				vy: (Math.cos(t) * c * .82 + Math.sin(t) * .35) * o,
				r: 1.15 + Math.random() * .5,
				alpha: .78
			});
		}
		if (o.icicles.length > 0) for (let t = o.icicles.length - 1; t >= 0; t--) {
			let n = o.icicles[t], r = Wr(e, n.relX) ?? e.bottom, a = e.left + n.relX, s = a - e.cx, l = r - e.cy, u = Math.max(12, Math.hypot(s, l)), d = Math.min(420, 95 + Math.sqrt(i) * 9);
			this.iceShards.length < 60 && this.iceShards.push({
				x: a,
				y: r + n.length * .4,
				vx: (-l / u * c * .8 + s / u * .35) * d,
				vy: (s / u * c * .8 + l / u * .35) * d,
				rot: 0,
				rotSpeed: c * (6 + Math.random() * 8),
				len: Math.max(4, n.length * .8),
				width: n.baseWidth * .85,
				alpha: .92
			}), o.icicles.splice(t, 1);
		}
		if (o.rimeNeedles && o.rimeNeedles.length > 0 && (o.rimeNeedles.length = 0), o.leaves.length > 0) for (let t = o.leaves.length - 1; t >= 0; t--) {
			let n = o.leaves[t], r = e.left + n.relX, s = (Ur(e, n.relX) ?? e.top) + .9, l = r - e.cx, u = s - e.cy, d = Math.max(12, Math.hypot(l, u)), f = Math.min(420, 95 + Math.sqrt(i) * 9);
			a.length < 24 && a.push({
				x: r,
				y: s,
				vx: (-u / d * c * .8 + l / d * .35) * f,
				vy: (l / d * c * .8 + u / d * .35) * f - 20,
				r: n.size,
				rot: n.rot,
				rotSpeed: c * (4 + Math.random() * 6),
				colorIdx: n.colorIdx,
				species: n.species,
				isPetal: n.isPetal
			}), o.leaves.splice(t, 1);
		}
	}
	drawSnowSegment(e, t, n, r, i) {
		let a = t.state.snowBins, o = t.state.binWidth, s = [], c = Math.max(.5, n * o - o * .35), l = Ur(t, c);
		if (l !== null && t.kind !== "wordart") {
			let e = l + this.computeSeatingOffsetY(t, c, o) * .75;
			s.push({
				x: t.left + c,
				baseY: e,
				topY: e
			});
		}
		for (let e = n; e <= r; e++) {
			let n = Math.min(t.width, (e + .5) * o), r = Ur(t, n);
			if (r === null) continue;
			let i = a[e] ?? 0, c = this.computeSeatingOffsetY(t, n, o);
			s.push({
				x: t.left + n,
				baseY: r + c,
				topY: r - i
			});
		}
		if (s.length === 1 && t.kind === "wordart") {
			let e = s[0], t = Math.max(1.8, o * .48);
			s[0] = {
				x: e.x - t,
				baseY: e.baseY,
				topY: e.baseY - Math.max(.4, (e.baseY - e.topY) * .55)
			}, s.push({
				x: e.x,
				baseY: e.baseY,
				topY: e.topY
			}), s.push({
				x: e.x + t,
				baseY: e.baseY,
				topY: e.baseY - Math.max(.4, (e.baseY - e.topY) * .55)
			});
		}
		let u = Math.min(t.width - .5, (r + 1) * o + o * .35), d = Ur(t, u);
		if (d !== null && t.kind !== "wordart") {
			let e = d + this.computeSeatingOffsetY(t, u, o) * .75;
			s.push({
				x: t.left + u,
				baseY: e,
				topY: e
			});
		}
		if (s.length < 2) return;
		let f = s[0], p = s[s.length - 1], m = f.topY, h = f.baseY;
		for (let e = 1; e < s.length; e++) s[e].topY < m && (m = s[e].topY), s[e].baseY > h && (h = s[e].baseY);
		let g = (t) => {
			e.beginPath(), e.moveTo(f.x, f.baseY + t), e.lineTo(f.x, f.topY + t);
			for (let n = 0; n < s.length - 1; n++) {
				let r = s[n], i = s[n + 1], a = (r.x + i.x) * .5, o = (r.topY + i.topY) * .5 + t;
				e.quadraticCurveTo(r.x, r.topY + t, a, o);
			}
			e.lineTo(p.x, p.topY + t), e.lineTo(p.x, p.baseY + t);
			for (let n = s.length - 1; n > 0; n--) {
				let r = s[n], i = s[n - 1], a = (r.x + i.x) * .5, o = (r.baseY + i.baseY) * .5 + t;
				e.quadraticCurveTo(r.x, r.baseY + t, a, o);
			}
			e.lineTo(f.x, f.baseY + t), e.closePath();
		}, _ = t.occluders?.filter((e) => !!e.triangle) ?? [], v = t.kind === "triangle" && Math.abs(t.rotRad ?? 0) > .005;
		if (_.length > 0 || v) {
			if (e.save(), _.length > 0) {
				e.beginPath(), e.rect(t.left - 48, t.top - 72, t.width + 96, t.height + 144);
				for (let t = 0; t < _.length; t++) {
					let n = pi(_[t], 1.2);
					n && (e.moveTo(n[0][0], n[0][1]), e.lineTo(n[1][0], n[1][1]), e.lineTo(n[2][0], n[2][1]), e.closePath());
				}
				e.clip("evenodd");
			}
			if (v) {
				let n = t.cx, r = t.top + (t.triangle?.topYFrac ?? 0) * t.height;
				e.translate(n, r), e.rotate(t.rotRad ?? 0), e.translate(-n, -r);
			}
		}
		g(1.4), e.fillStyle = i ? "rgba(2,6,23,0.34)" : "rgba(15,23,42,0.18)", e.fill(), g(0);
		let y = e.createLinearGradient(0, m, 0, h);
		y.addColorStop(0, "#ffffff"), y.addColorStop(.58, "#eef7ff"), y.addColorStop(1, i ? "#cbdcf0" : "#dbeafe"), e.fillStyle = y, e.fill(), e.beginPath(), e.moveTo(f.x, f.topY);
		for (let t = 0; t < s.length - 1; t++) {
			let n = s[t], r = s[t + 1];
			e.quadraticCurveTo(n.x, n.topY, (n.x + r.x) * .5, (n.topY + r.topY) * .5);
		}
		e.lineTo(p.x, p.topY), e.strokeStyle = "rgba(255,255,255,0.92)", e.lineWidth = 1.1, e.stroke(), (_.length > 0 || v) && e.restore();
	}
}, Si = [
	{
		id: "snow_mack_granite_plow",
		mode: "snow",
		name: "Mack Granite 6x4 Plow",
		shortLabel: "Mack Granite",
		modelName: "Mack Granite 6x4 Municipal Plow",
		category: "vehicle",
		buttonLabel: "Dispatch Mack Plow",
		durationSec: 4.8,
		stages: [
			"Reversing Alarm On",
			"Plow Blade Engaged",
			"Salt & Brine Trailing"
		]
	},
	{
		id: "snow_oshkosh_h_blower",
		mode: "snow",
		name: "Oshkosh H-Series Blower",
		shortLabel: "Oshkosh Blower",
		modelName: "Oshkosh H-Series Rotary Blower",
		category: "vehicle",
		buttonLabel: "Launch Rotary Blower",
		durationSec: 5,
		stages: [
			"Dual Augers Spinning",
			"Chute Rooster Plume",
			"Apron Swept Clear"
		]
	},
	{
		id: "snow_cat_950_loader",
		mode: "snow",
		name: "Caterpillar 950M Pusher",
		shortLabel: "CAT 950M",
		modelName: "Caterpillar 950M Wheel Loader",
		category: "vehicle",
		buttonLabel: "Deploy CAT Pusher",
		durationSec: 4.9,
		stages: [
			"Box Pusher Lowered",
			"Stacking Snowbank",
			"Curb Back-Dragged"
		]
	},
	{
		id: "snow_unimog_u530",
		mode: "snow",
		name: "Mercedes Unimog U530",
		shortLabel: "Unimog U530",
		modelName: "Mercedes-Benz Unimog U530 V-Plow",
		category: "vehicle",
		buttonLabel: "Dispatch Unimog V-Plow",
		durationSec: 4.6,
		stages: [
			"V-Blade Locked",
			"Splitting Deep Drift",
			"Runoff Channel Open"
		]
	},
	{
		id: "snow_pistenbully_600",
		mode: "snow",
		name: "PistenBully 600 Snowcat",
		shortLabel: "PistenBully 600",
		modelName: "Kassbohrer PistenBully 600 Tracked",
		category: "vehicle",
		buttonLabel: "Deploy Tracked Snowcat",
		durationSec: 5.1,
		stages: [
			"Track Cleats Gripping",
			"12-Way Blade Shoving",
			"Tiller Groomed Dry"
		]
	},
	{
		id: "snow_ford_f550_plow",
		mode: "snow",
		name: "Ford F-550 Super Duty",
		shortLabel: "Ford F-550",
		modelName: "Ford F-550 Super Duty 4x4 V-Plow",
		category: "vehicle",
		buttonLabel: "Dispatch F-550 Plow",
		durationSec: 4.3,
		stages: [
			"Boss V-XT Dropping",
			"Curb Pass At Speed",
			"Hopper Rock Salt"
		]
	},
	{
		id: "snow_trecan_melter",
		mode: "snow",
		name: "Trecan 135-PD Snow Melter",
		shortLabel: "Trecan Melter",
		modelName: "Trecan 135-PD Portable Melter",
		category: "machinery",
		buttonLabel: "Fire Snow Melter",
		durationSec: 4.7,
		stages: [
			"Burner Jet Ignited",
			"135T/Hr Thermal Melt",
			"Warm Drain Overflow"
		]
	},
	{
		id: "snow_hydronic_melt",
		mode: "snow",
		name: "Hydronic Heated Slab",
		shortLabel: "Hydronic Coils",
		modelName: "Sub-Surface Glycol Hydronic Loops",
		category: "infrastructure",
		buttonLabel: "Heat Slab Coils",
		durationSec: 4.4,
		stages: [
			"Glycol Boiler Active",
			"Under-Snow Thaw Melt",
			"Dry Vapor Sheen"
		]
	},
	{
		id: "snow_chinook_foehn",
		mode: "snow",
		name: "Chinook Warm Gust",
		shortLabel: "Chinook Wind",
		modelName: "Downslope Foehn Adiabatic Gale",
		category: "natural",
		buttonLabel: "Summon Chinook",
		durationSec: 4.2,
		stages: [
			"Warm Front Arriving",
			"Rapid Sublimation",
			"Dry Pavement"
		]
	},
	{
		id: "snow_solar_thaw",
		mode: "snow",
		name: "High-UV Solar Thaw",
		shortLabel: "Solar Thaw",
		modelName: "Direct Spring Insolation Melt",
		category: "natural",
		buttonLabel: "Trigger Solar Thaw",
		durationSec: 4.5,
		stages: [
			"Clouds Parting",
			"Direct Solar Radiance",
			"Basin Sun-Dried"
		]
	},
	{
		id: "water_vortex_drains",
		mode: "water",
		name: "Cast-Iron Storm Drains",
		shortLabel: "Storm Drains",
		modelName: "Municipal Cast-Iron Grate Trio",
		category: "infrastructure",
		buttonLabel: "Open Storm Drains",
		durationSec: 4.3,
		stages: [
			"Actuating Storm Gates",
			"Vortex Drains Open",
			"Catch Basins Clear"
		]
	},
	{
		id: "water_vactor_2100i",
		mode: "water",
		name: "Vactor 2100i Vac Tanker",
		shortLabel: "Vactor 2100i",
		modelName: "Vactor 2100i Freightliner 114SD",
		category: "vehicle",
		buttonLabel: "Deploy Vactor Tanker",
		durationSec: 4.8,
		stages: [
			"Boom Arm Extended",
			"PD Blower Vacuuming",
			"Debris Tank Sealed"
		]
	},
	{
		id: "water_freightliner_vaccon",
		mode: "water",
		name: "Freightliner Vac-Con",
		shortLabel: "Vac-Con M2",
		modelName: "Freightliner M2 Vac-Con Hydro-Jet",
		category: "vehicle",
		buttonLabel: "Dispatch Vac-Con",
		durationSec: 4.7,
		stages: [
			"High-PSI Jetting Line",
			"Culvert Vacuum Suction",
			"Curbline Dewatered"
		]
	},
	{
		id: "water_gorman_rupp_pump",
		mode: "water",
		name: "Gorman-Rupp Trash Pump",
		shortLabel: "Trash Pump",
		modelName: "Gorman-Rupp Super T6 Diesel Pump",
		category: "machinery",
		buttonLabel: "Start Trash Pump",
		durationSec: 4.5,
		stages: [
			"Diesel Priming Suction",
			"6-Inch Discharge Arc",
			"Sump Pumped Dry"
		]
	},
	{
		id: "water_floodgate_sluice",
		mode: "water",
		name: "Spillway Sluice Gate",
		shortLabel: "Sluice Gate",
		modelName: "Hydraulic Steel Tidal Sluice",
		category: "infrastructure",
		buttonLabel: "Raise Floodgate",
		durationSec: 4.2,
		stages: [
			"Cylinders Unlocking",
			"Spillway Bore Discharge",
			"Gate Re-Seated"
		]
	},
	{
		id: "water_french_drain",
		mode: "water",
		name: "Permeable French Drain",
		shortLabel: "French Drain",
		modelName: "Sub-Base Aggregate Percolation Grid",
		category: "infrastructure",
		buttonLabel: "Open Percolation",
		durationSec: 4.1,
		stages: [
			"Check Valves Open",
			"Full-Width Percolation",
			"Dry Sub-Base"
		]
	},
	{
		id: "water_squeegee_tractor",
		mode: "water",
		name: "Deere Utility Squeegee",
		shortLabel: "Deere Squeegee",
		modelName: "John Deere Gator Foam Squeegee Rig",
		category: "vehicle",
		buttonLabel: "Run Squeegee Rig",
		durationSec: 4.4,
		stages: [
			"Wide Foam Blade Down",
			"Pushing Sheet Runoff",
			"Curb Wiped Dry"
		]
	},
	{
		id: "water_aqua_dam",
		mode: "water",
		name: "Dewatering Dam Roller",
		shortLabel: "Aqua-Dam",
		modelName: "Pressurized Dewatering Tube Barrier",
		category: "machinery",
		buttonLabel: "Roll Aqua-Dam",
		durationSec: 4.6,
		stages: [
			"Tube Anchored",
			"Sweeping Standing Water",
			"Deck Clear"
		]
	},
	{
		id: "water_thermal_evap",
		mode: "water",
		name: "Heatwave Flash Evap",
		shortLabel: "Flash Evap",
		modelName: "Dry Adiabatic Vapor Plume",
		category: "natural",
		buttonLabel: "Trigger Flash Evap",
		durationSec: 4.2,
		stages: [
			"Dry Air Inflow",
			"Vapor Rising Fast",
			"Basin Bone Dry"
		]
	},
	{
		id: "water_whirlpool_sink",
		mode: "water",
		name: "Dual Culvert Whirlpools",
		shortLabel: "Whirlpools",
		modelName: "Deep Twin-Shaft Siphon Vortices",
		category: "natural",
		buttonLabel: "Open Whirlpools",
		durationSec: 4.3,
		stages: [
			"Siphons Uncorked",
			"Twin Tornado Vortices",
			"Sump Empty"
		]
	},
	{
		id: "ice_international_hv_brine",
		mode: "ice",
		name: "International HV607 Brine",
		shortLabel: "Intl HV607",
		modelName: "International HV607 Anti-Ice Tanker",
		category: "vehicle",
		buttonLabel: "Deploy Brine Tanker",
		durationSec: 4.7,
		stages: [
			"23% NaCl Brine Boom",
			"Fracturing Glaze Crust",
			"Surface Passivated"
		]
	},
	{
		id: "ice_peterbilt_salt",
		mode: "ice",
		name: "Peterbilt 348 Salter",
		shortLabel: "Peterbilt 348",
		modelName: "Peterbilt 348 Tandem Salt & Gritter",
		category: "vehicle",
		buttonLabel: "Dispatch Salt Truck",
		durationSec: 4.8,
		stages: [
			"Spinner Auger Active",
			"Broadcasting Rock Salt",
			"Slush Cleared"
		]
	},
	{
		id: "ice_cat_140m_grader",
		mode: "ice",
		name: "CAT 140M Ice Scarifier",
		shortLabel: "CAT 140M Grader",
		modelName: "Caterpillar 140M Motor Grader",
		category: "vehicle",
		buttonLabel: "Deploy Ice Grader",
		durationSec: 5,
		stages: [
			"Serrated Moldboard Down",
			"Shearing Black Ice",
			"Bare Asphalt"
		]
	},
	{
		id: "ice_zamboni_552",
		mode: "ice",
		name: "Zamboni 552AC Resurfacer",
		shortLabel: "Zamboni 552AC",
		modelName: "Frank J. Zamboni 552AC Electric",
		category: "vehicle",
		buttonLabel: "Run Zamboni 552AC",
		durationSec: 4.6,
		stages: [
			"Auger & Towel Bar On",
			"Shaving Surface Ice",
			"Steam Squeegee Finish"
		]
	},
	{
		id: "ice_jet_dryer",
		mode: "ice",
		name: "F-650 Jet Thermal De-Icer",
		shortLabel: "Jet De-Icer",
		modelName: "Ford F-650 Turbine Thermal Blower",
		category: "vehicle",
		buttonLabel: "Fire Jet De-Icer",
		durationSec: 4.5,
		stages: [
			"Turbine Spooling Up",
			"900°F ExhaustBlast",
			"Steam Stripped Dry"
		]
	},
	{
		id: "ice_steam_boiler_truck",
		mode: "ice",
		name: "Kenworth T370 Steam Rig",
		shortLabel: "Kenworth T370",
		modelName: "Kenworth T370 Culvert Thaw Truck",
		category: "vehicle",
		buttonLabel: "Deploy Steam Truck",
		durationSec: 4.7,
		stages: [
			"Boiler Pressurized",
			"Superheated Steam Lance",
			"Drain & Glaze Open"
		]
	},
	{
		id: "ice_radiant_infrared",
		mode: "ice",
		name: "Quartz IR Melt Gantry",
		shortLabel: "Infrared Gantry",
		modelName: "Overhead Short-Wave IR Bridge Array",
		category: "machinery",
		buttonLabel: "Engage IR Gantry",
		durationSec: 4.4,
		stages: [
			"Halogen Tubes Hot",
			"Sub-Crust Delamination",
			"Deck Dry"
		]
	},
	{
		id: "ice_acoustic_shatter",
		mode: "ice",
		name: "Ultrasonic Ice-Breaker",
		shortLabel: "Ultrasonic Shatter",
		modelName: "High-Frequency Piezo Resonance Rig",
		category: "machinery",
		buttonLabel: "Pulse Ultrasonic",
		durationSec: 4.3,
		stages: [
			"Harmonic Lock Acquired",
			"Glaze Shattered",
			"Shards Cleared"
		]
	},
	{
		id: "ice_brine_sprinklers",
		mode: "ice",
		name: "Bridge FAST Nozzles",
		shortLabel: "FAST Nozzles",
		modelName: "Automated Fixed Anti-Icing Flush",
		category: "infrastructure",
		buttonLabel: "Trigger FAST Spray",
		durationSec: 4.2,
		stages: [
			"Pop-Up Nozzles Armed",
			"Potassium Acetate Mist",
			"Black Ice Gone"
		]
	},
	{
		id: "ice_solar_melt",
		mode: "ice",
		name: "Zenith Glaze Thaw",
		shortLabel: "Solar Glaze Melt",
		modelName: "High-Altitude UV Absorption Thaw",
		category: "natural",
		buttonLabel: "Trigger Solar Melt",
		durationSec: 4.5,
		stages: [
			"UV Index Rising",
			"Meltwater Fracturing",
			"Evaporated Clean"
		]
	},
	{
		id: "leaves_elgin_pelican",
		mode: "leaves",
		name: "Elgin Pelican Sweeper",
		shortLabel: "Elgin Pelican",
		modelName: "Elgin Pelican 3-Wheel Mechanical Sweeper",
		category: "vehicle",
		buttonLabel: "Dispatch Elgin Sweeper",
		durationSec: 4.6,
		stages: [
			"Gutter Brooms Spinning",
			"Main Hopper Conveyor",
			"Curbline Spotless"
		]
	},
	{
		id: "leaves_freightliner_vac",
		mode: "leaves",
		name: "Freightliner ODB Leaf Vac",
		shortLabel: "ODB Leaf Vac",
		modelName: "Freightliner M2 ODB Extreme Vac",
		category: "vehicle",
		buttonLabel: "Deploy Leaf Vacuum",
		durationSec: 4.8,
		stages: [
			"24-Inch Hose Snorkel",
			"Impeller Suction Full",
			"Box Truck Loaded"
		]
	},
	{
		id: "leaves_john_deere_tractor",
		mode: "leaves",
		name: "John Deere 5075E Vac",
		shortLabel: "Deere 5075E",
		modelName: "John Deere 5075E + Mulch Wagon",
		category: "vehicle",
		buttonLabel: "Deploy Deere Tractor",
		durationSec: 4.9,
		stages: [
			"PTO Impeller Engaged",
			"Mulching Into Wagon",
			"Turf Swept Clean"
		]
	},
	{
		id: "leaves_bobcat_sweeper",
		mode: "leaves",
		name: "Bobcat S650 Angle Broom",
		shortLabel: "Bobcat S650",
		modelName: "Bobcat S650 Skid-Steer Sweeper",
		category: "vehicle",
		buttonLabel: "Run Bobcat Broom",
		durationSec: 4.5,
		stages: [
			"Hydraulic Broom Angled",
			"Windrowing Leaf Bank",
			"Curb Clear"
		]
	},
	{
		id: "leaves_billy_goat_blower",
		mode: "leaves",
		name: "Billy Goat Hurricane",
		shortLabel: "Hurricane Blower",
		modelName: "Billy Goat Force F18 Wheeled Blower",
		category: "machinery",
		buttonLabel: "Fire Hurricane Blower",
		durationSec: 4.3,
		stages: [
			"165MPH Jet Nozzles",
			"Lofting Saturated Pile",
			"Basin Blown Clear"
		]
	},
	{
		id: "leaves_chipper_mulcher",
		mode: "leaves",
		name: "Ford F-450 + Vermeer Rig",
		shortLabel: "Vermeer Mulcher",
		modelName: "Ford F-450 Arborist + Vermeer BC1500",
		category: "vehicle",
		buttonLabel: "Deploy Chipper Rig",
		durationSec: 4.9,
		stages: [
			"Feed Rollers Spinning",
			"Shredding Leaf & Twig",
			"Mulch Chute Clear"
		]
	},
	{
		id: "leaves_wooden_rakes",
		mode: "leaves",
		name: "Synchronized Rake Tines",
		shortLabel: "Rake Sweep",
		modelName: "Ganged Curved Bamboo Fan Rakes",
		category: "machinery",
		buttonLabel: "Sweep Leaf Rakes",
		durationSec: 4.2,
		stages: [
			"Tines Combing Pile",
			"Gathering Clean Windrow",
			"Pavement Clear"
		]
	},
	{
		id: "leaves_dust_devil",
		mode: "leaves",
		name: "Autumn Whirlwind Vortex",
		shortLabel: "Leaf Vortex",
		modelName: "Convective Shear Dust-Devil Funnel",
		category: "natural",
		buttonLabel: "Unleash Leaf Vortex",
		durationSec: 4.4,
		stages: [
			"Spinning Updraft Core",
			"Leaves Spiraling Skyward",
			"Calm Clear Ground"
		]
	},
	{
		id: "leaves_crosswind_gust",
		mode: "leaves",
		name: "Cold-Front Crosswind",
		shortLabel: "Crosswind Gale",
		modelName: "45MPH Downslope Gust Front",
		category: "natural",
		buttonLabel: "Send Gust Front",
		durationSec: 4,
		stages: [
			"Barometer Dropping",
			"Foliage Vaulting Offscreen",
			"Quiet Basin"
		]
	},
	{
		id: "leaves_compost_hearth",
		mode: "leaves",
		name: "Controlled Ember Sweep",
		shortLabel: "Ember Sweep",
		modelName: "Contained Agricultural Burn Line",
		category: "thermal",
		buttonLabel: "Ignite Burn Line",
		durationSec: 4.5,
		stages: [
			"Spark Arrestor Set",
			"Slow Amber Ash Sweep",
			"Char Cooled Clear"
		]
	},
	{
		id: "mist_freightliner_fan",
		mode: "mist",
		name: "Freightliner Tempest Fan",
		shortLabel: "Tempest Fan Truck",
		modelName: "Freightliner M2 Turbine Air-Knife",
		category: "vehicle",
		buttonLabel: "Deploy Fan Truck",
		durationSec: 4.5,
		stages: [
			"Air-Knife Louvers Open",
			"Shearing Marine Fog",
			"Visibility Restored"
		]
	},
	{
		id: "mist_heli_downwash",
		mode: "mist",
		name: "Bell 412 Rotor Downwash",
		shortLabel: "Bell 412 Heli",
		modelName: "Bell 412EP Utility Helicopter",
		category: "vehicle",
		buttonLabel: "Fly Helicopter Pass",
		durationSec: 4.7,
		stages: [
			"Low Hover Ingress",
			"Downwash Vortex Mixing",
			"Fog Bank Punched Open"
		]
	},
	{
		id: "mist_airport_fido",
		mode: "mist",
		name: "FIDO Runway Burners",
		shortLabel: "FIDO Burners",
		modelName: "Thermal Fog Investigation Dispersal",
		category: "infrastructure",
		buttonLabel: "Ignite FIDO Burners",
		durationSec: 4.4,
		stages: [
			"Manifolds Pressurized",
			"Linear Flame Buoyancy",
			"Dewpoint Exceeded"
		]
	},
	{
		id: "mist_wind_turbines",
		mode: "mist",
		name: "Micro-Turbine Curtain",
		shortLabel: "Air Turbines",
		modelName: "Inline Cross-Curb Axial Blowers",
		category: "machinery",
		buttonLabel: "Spin Micro-Turbines",
		durationSec: 4.2,
		stages: [
			"Axial Fans Ramping",
			"Dry Upper Air Mixing",
			"Basin Clear"
		]
	},
	{
		id: "mist_electrostatic_precip",
		mode: "mist",
		name: "Corona Fog Harvester",
		shortLabel: "Corona Mesh",
		modelName: "High-Voltage Electrostatic Precipitator",
		category: "infrastructure",
		buttonLabel: "Charge Corona Grid",
		durationSec: 4.4,
		stages: [
			"24kV Corona Charged",
			"Droplets Coalescing",
			"Clean Clear Air"
		]
	},
	{
		id: "mist_acoustic_horn",
		mode: "mist",
		name: "Acoustic Coagulation",
		shortLabel: "Acoustic Horn",
		modelName: "Infrasonic Fog-Drop Coagulator",
		category: "machinery",
		buttonLabel: "Sound Acoustic Horn",
		durationSec: 4.3,
		stages: [
			"Resonator Pulsing",
			"Droplets Settling Fast",
			"Air Transparent"
		]
	},
	{
		id: "mist_hygroscopic_flare",
		mode: "mist",
		name: "Hygroscopic Salt Flares",
		shortLabel: "Salt Flares",
		modelName: "Potassium Chloride Cloud-Seeding",
		category: "machinery",
		buttonLabel: "Fire Seeding Flares",
		durationSec: 4.5,
		stages: [
			"Flares Launched",
			"Hygroscopic Nucleation",
			"Mist Condensed Out"
		]
	},
	{
		id: "mist_solar_burnoff",
		mode: "mist",
		name: "Golden Morning Burn-Off",
		shortLabel: "Sun Burn-Off",
		modelName: "Crepuscular Solar Boundary Warming",
		category: "natural",
		buttonLabel: "Start Sun Burn-Off",
		durationSec: 4.3,
		stages: [
			"Golden Rays Piercing",
			"Inversion Lifting",
			"Crisp Clear View"
		]
	},
	{
		id: "mist_katabatic_breeze",
		mode: "mist",
		name: "Offshore Katabatic",
		shortLabel: "Katabatic Breeze",
		modelName: "Dry Canyon Drainage Wind",
		category: "natural",
		buttonLabel: "Send Dry Breeze",
		durationSec: 4.1,
		stages: [
			"Cool Dry Inflow",
			"Advecting Marine Bank",
			"Horizon Crisp"
		]
	},
	{
		id: "mist_vortex_intake",
		mode: "mist",
		name: "Sub-Curb Air Scrubbers",
		shortLabel: "Scrubber Vents",
		modelName: "High-CFM Dehumidifying Floor Intakes",
		category: "infrastructure",
		buttonLabel: "Engage Air Scrubbers",
		durationSec: 4.2,
		stages: [
			"Intake Louvers Open",
			"Dehumidifying Mist",
			"Air Dry & Clear"
		]
	}
], Ci = new Map(Si.map((e) => [e.id, e])), wi = {
	snow: Si.filter((e) => e.mode === "snow"),
	water: Si.filter((e) => e.mode === "water"),
	ice: Si.filter((e) => e.mode === "ice"),
	leaves: Si.filter((e) => e.mode === "leaves"),
	mist: Si.filter((e) => e.mode === "mist")
};
function Ti(e) {
	return wi[e === "dry" ? "snow" : e];
}
function Ei(e) {
	if (e) return Ci.get(e);
}
function Di(e) {
	return typeof e == "string" && Ci.has(e);
}
// src/core/clearingVehicles.ts
function Oi(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function ki(e, t, n, r, i = 8) {
	let a = (t + n) * .5, o = Math.max(16, (n - t) * .54), s = e.createRadialGradient(a, r + 1, o * .15, a, r + 1, o);
	s.addColorStop(0, "rgba(2, 6, 12, 0.62)"), s.addColorStop(.65, "rgba(2, 6, 12, 0.32)"), s.addColorStop(1, "rgba(2, 6, 12, 0)"), e.fillStyle = s, e.beginPath(), e.ellipse(a, r + 1, o, i, 0, 0, Math.PI * 2), e.fill();
}
function Ai(e, t, n, r, i = "rgba(254, 249, 195, 0.42)") {
	let a = e.createLinearGradient(t, n, t + r, n + 14);
	a.addColorStop(0, i), a.addColorStop(.55, "rgba(254, 240, 138, 0.14)"), a.addColorStop(1, "rgba(254, 240, 138, 0)"), e.fillStyle = a, e.beginPath(), e.moveTo(t, n - 3), e.lineTo(t + r, n - 34), e.lineTo(t + r, n + 24), e.lineTo(t, n + 4), e.closePath(), e.fill();
}
function ji(e, t, n, r, i, a = "amber") {
	let o = Math.sin(i * 22) > 0, s = !o;
	if (e.fillStyle = "#0f172a", e.fillRect(t, n + 3, r, 2), e.fillStyle = "rgba(248, 250, 252, 0.28)", e.strokeStyle = "rgba(148, 163, 184, 0.55)", e.lineWidth = .8, e.beginPath(), e.roundRect(t - 1, n - 2, r + 2, 5.5, 2), e.fill(), e.stroke(), a === "beacon-rotary") {
		let a = .45 + .55 * Math.abs(Math.sin(i * 16)), o = t + r * .5, s = n + .5, c = e.createRadialGradient(o, s, 1, o, s, 32);
		c.addColorStop(0, `rgba(251, 191, 36, ${(.55 * a).toFixed(2)})`), c.addColorStop(1, "rgba(251, 191, 36, 0)"), e.fillStyle = c, e.beginPath(), e.arc(o, s, 32, 0, Math.PI * 2), e.fill(), e.fillStyle = "#f59e0b", e.beginPath(), e.roundRect(o - 4.5, n - 4, 9, 7, 3), e.fill(), e.fillStyle = `rgba(254, 243, 199, ${a.toFixed(2)})`, e.beginPath(), e.arc(o, s - 1, 2.3, 0, Math.PI * 2), e.fill();
		return;
	}
	let c = o ? a === "amber-blue" ? "#38bdf8" : "#fbbf24" : "rgba(251, 191, 36, 0.2)", l = s ? "#f59e0b" : "rgba(245, 158, 11, 0.2)";
	e.fillStyle = c, e.fillRect(t + 1.5, n - .8, r * .44, 3.2), e.fillStyle = l, e.fillRect(t + r * .54, n - .8, r * .44, 3.2);
	let u = o ? t + r * .25 : t + r * .78, d = o && a === "amber-blue" ? "56, 189, 248" : "251, 191, 36", f = e.createRadialGradient(u, n + .5, 1, u, n + .5, 28);
	f.addColorStop(0, `rgba(${d}, 0.52)`), f.addColorStop(1, `rgba(${d}, 0)`), e.fillStyle = f, e.beginPath(), e.arc(u, n + .5, 28, 0, Math.PI * 2), e.fill();
}
function W(e, t, n, r, i, a, o = "#cbd5e1") {
	e.fillStyle = "rgba(2, 6, 12, 0.65)", e.beginPath(), e.arc(t, n, r + 2.5, Math.PI, 0), e.fill();
	let s = e.createRadialGradient(t - r * .22, n - r * .22, r * .25, t, n, r);
	s.addColorStop(0, "#334155"), s.addColorStop(.58, "#1e293b"), s.addColorStop(.88, "#0f172a"), s.addColorStop(1, "#020617"), e.fillStyle = s, e.beginPath(), e.arc(t, n, r, 0, Math.PI * 2), e.fill();
	let c = i === "offroad" || i === "tractor" ? 12 : 16;
	e.strokeStyle = "rgba(2, 6, 12, 0.82)", e.lineWidth = i === "offroad" || i === "tractor" ? 1.8 : 1.05;
	for (let i = 0; i < c; i++) {
		let o = a + i / c * Math.PI * 2;
		e.beginPath(), e.moveTo(t + r * .78 * Math.cos(o), n + r * .78 * Math.sin(o)), e.lineTo(t + r * .99 * Math.cos(o), n + r * .99 * Math.sin(o)), e.stroke();
	}
	e.strokeStyle = "rgba(148, 163, 184, 0.2)", e.lineWidth = .8, e.beginPath(), e.arc(t, n, r * .72, 0, Math.PI * 2), e.stroke();
	let l = i === "tractor" ? r * .46 : r * .54, u = e.createLinearGradient(t - l, n - l, t + l, n + l);
	u.addColorStop(0, "#f8fafc"), u.addColorStop(.45, o), u.addColorStop(1, "#475569"), e.fillStyle = u, e.beginPath(), e.arc(t, n, l, 0, Math.PI * 2), e.fill(), e.fillStyle = "#1e293b", e.beginPath(), e.arc(t, n, l * .68, 0, Math.PI * 2), e.fill();
	let d = i === "caster" ? 4 : 6;
	for (let r = 0; r < d; r++) {
		let i = a + r / d * Math.PI * 2;
		e.fillStyle = o, e.beginPath(), e.arc(t + l * .52 * Math.cos(i), n + l * .52 * Math.sin(i), Math.max(1.1, l * .14), 0, Math.PI * 2), e.fill();
	}
	e.fillStyle = i === "dual" ? "#94a3b8" : o, e.beginPath(), e.arc(t, n, l * .34, 0, Math.PI * 2), e.fill(), e.fillStyle = "#0f172a", e.beginPath(), e.arc(t, n, Math.max(1.4, l * .14), 0, Math.PI * 2), e.fill();
}
function Mi(e, t, n, r, i, a) {
	let o = i * .48;
	e.fillStyle = "#0f172a", e.strokeStyle = "#334155", e.lineWidth = 1.6, e.beginPath(), e.roundRect(t, n - i, r, i, o), e.fill(), e.stroke();
	let s = a * 70 % 10;
	e.strokeStyle = "#64748b", e.lineWidth = 1.4;
	for (let a = t + 6 + s; a < t + r - 4; a += 10) e.beginPath(), e.moveTo(a, n - i - 1), e.lineTo(a, n - i + 3), e.moveTo(a, n - 3), e.lineTo(a, n + 1), e.stroke();
	let c = n - i * .5;
	for (let n = 0; n < 5; n++) W(e, t + o + (r - o * 2) * n / 4, c, n === 0 || n === 4 ? o * .78 : o * .62, "offroad", a * 7.5, "#f59e0b");
}
function G(e, t, n, r, i, a, o = 4) {
	e.fillStyle = a, e.beginPath(), e.roundRect(t, n, r, i, o), e.fill();
	let s = e.createLinearGradient(t, n, t, n + i);
	s.addColorStop(0, "rgba(255, 255, 255, 0.30)"), s.addColorStop(.28, "rgba(255, 255, 255, 0.08)"), s.addColorStop(.65, "rgba(0, 0, 0, 0.04)"), s.addColorStop(1, "rgba(0, 0, 0, 0.36)"), e.fillStyle = s, e.beginPath(), e.roundRect(t, n, r, i, o), e.fill(), e.strokeStyle = "rgba(255, 255, 255, 0.14)", e.lineWidth = .8, e.stroke();
}
function Ni(e, t, n, r) {
	let i = e.createLinearGradient(t - 2, n, t + 3, n);
	i.addColorStop(0, "#64748b"), i.addColorStop(.45, "#f8fafc"), i.addColorStop(1, "#475569"), e.fillStyle = i, e.fillRect(t, n - r, 4.2, r), e.fillStyle = "#94a3b8", e.fillRect(t - .8, n - r * .72, 5.8, r * .56), e.strokeStyle = "#e2e8f0", e.lineWidth = 3.2, e.lineCap = "round", e.beginPath(), e.moveTo(t + 2.1, n - r), e.quadraticCurveTo(t + 1, n - r - 5, t - 3, n - r - 5), e.stroke();
}
function Pi(e, t) {
	e.save(), e.beginPath(), t.forEach(([t, n], r) => {
		r === 0 ? e.moveTo(t, n) : e.lineTo(t, n);
	}), e.closePath();
	let n = Math.min(...t.map((e) => e[1])), r = Math.max(...t.map((e) => e[1])), i = Math.min(...t.map((e) => e[0])), a = Math.max(...t.map((e) => e[0])), o = e.createLinearGradient(i, n, a, r);
	o.addColorStop(0, "#0f172a"), o.addColorStop(.45, "#1e3a5f"), o.addColorStop(1, "#334155"), e.fillStyle = o, e.fill(), e.clip(), e.fillStyle = "rgba(2, 6, 12, 0.55)", e.fillRect(i + 2, n + (r - n) * .42, (a - i) * .36, (r - n) * .6), e.strokeStyle = "rgba(148, 163, 184, 0.35)", e.lineWidth = 1.4, e.beginPath(), e.moveTo(a - 4, r - 2), e.lineTo(a - 9, n + (r - n) * .52), e.stroke(), e.fillStyle = "rgba(224, 242, 254, 0.26)", e.beginPath(), e.moveTo(i + (a - i) * .25, n - 2), e.lineTo(i + (a - i) * .58, n - 2), e.lineTo(i + (a - i) * .2, r + 2), e.lineTo(i - 2, r + 2), e.closePath(), e.fill(), e.restore(), e.strokeStyle = "#020617", e.lineWidth = 1.3, e.beginPath(), t.forEach(([t, n], r) => {
		r === 0 ? e.moveTo(t, n) : e.lineTo(t, n);
	}), e.closePath(), e.stroke();
}
function Fi(e, t, n, r, i, a, o) {
	for (let i = 0; i < r - 4; i += 8) e.fillStyle = i / 8 % 2 == 0 ? "#ef4444" : "#f8fafc", e.fillRect(t + i, n + 10, Math.min(6, r - i), 2.2);
	e.fillStyle = i, e.fillRect(t, n, r, 2.2), a && (e.fillStyle = "#fde68a", e.font = "bold 6.5px ui-monospace, monospace", e.fillText(a.slice(0, 18), t + 2, n + 8)), e.fillStyle = "rgba(226, 232, 240, 0.85)", e.font = "bold 5.5px sans-serif", e.fillText(o, t + 2, n - 3);
}
function Ii(e, t, n, r, i, a, o = !1) {
	e.strokeStyle = "#1e293b", e.lineWidth = 3, e.beginPath(), e.moveTo(t - 16, n - 12), e.lineTo(t + 4, n - 10), e.moveTo(t - 12, n - 22), e.lineTo(t + 6, n - r * .72), e.stroke(), e.strokeStyle = "#e2e8f0", e.lineWidth = 1.6, e.beginPath(), e.moveTo(t - 6, n - 19), e.lineTo(t + 5, n - r * .62), e.stroke();
	let s = e.createLinearGradient(t, n - r, t + i, n);
	s.addColorStop(0, a), s.addColorStop(.65, "#b45309"), s.addColorStop(1, "#475569"), e.fillStyle = s, e.beginPath(), e.moveTo(t, n - r), o ? (e.lineTo(t + i * 1.05, n - r * .45), e.lineTo(t + i * .85, n)) : e.quadraticCurveTo(t + i * 1.18, n - r * .46, t + i, n), e.lineTo(t - 2, n), e.closePath(), e.fill(), e.fillStyle = "#cbd5e1", e.fillRect(t - 2, n - 3, i + 2, 3), e.strokeStyle = "#f8fafc", e.lineWidth = 1, e.strokeRect(t - 2, n - 3, i + 2, 3), e.strokeStyle = "#f97316", e.lineWidth = 1.8, e.beginPath(), e.moveTo(t + 3, n - r), e.lineTo(t + 4, n - r - 14), e.stroke(), e.fillStyle = "#fef08a", e.beginPath(), e.arc(t + 4, n - r - 14, 1.8, 0, Math.PI * 2), e.fill();
}
function Li(e, t, n) {
	e.strokeStyle = "#cbd5e1", e.lineWidth = 1, e.beginPath(), e.moveTo(t, n), e.lineTo(t + 4, n), e.moveTo(t, n + 11), e.lineTo(t + 4, n + 11), e.stroke(), e.fillStyle = "#94a3b8", e.fillRect(t + 3, n - 1, 2.5, 13);
}
function Ri(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3 + Math.sin(n * 24) * .6, u = n * 14;
	t.save(), t.translate(i + 75, l), t.scale(a, a), t.rotate(Math.sin(n * 14) * .012), t.translate(-(i + 75), -l), ki(t, i - 30, i + 152, l, 8), Ai(t, i + 118, l - 24, 175), G(t, i - 24, l - 40, 74, 24, "#334155", 3), t.fillStyle = "#cbd5e1", t.beginPath(), t.moveTo(i - 20, l - 40), t.lineTo(i + 8, l - 47), t.lineTo(i + 46, l - 40), t.closePath(), t.fill();
	for (let e = 0; e < 5; e++) t.fillStyle = "rgba(15, 23, 42, 0.45)", t.fillRect(i - 16 + e * 14, l - 39, 2.5, 22);
	t.fillStyle = "#0f172a", t.fillRect(i - 28, l - 22, 6, 12), t.fillStyle = "#f59e0b", t.fillRect(i - 31, l - 12, 8, 3), t.fillStyle = "#0f172a", t.fillRect(i - 24, l - 16, 146, 5), Ni(t, i + 49, l - 20, 34), G(t, i + 52, l - 48, 38, 32, o, 4), G(t, i + 88, l - 33, 30, 17, o, 3), t.fillStyle = "#e2e8f0", t.fillRect(i + 115, l - 32, 4, 15), t.fillStyle = "#334155";
	for (let e = 0; e < 4; e++) t.fillRect(i + 116, l - 30 + e * 3.4, 2.5, 1.5);
	t.fillStyle = "#fef08a", t.beginPath(), t.arc(i + 116, l - 34, 1.4, 0, Math.PI * 2), t.fill(), t.fillStyle = "#cbd5e1", t.fillRect(i + 115, l - 17, 7, 6), t.fillStyle = "#fef9c3", t.fillRect(i + 117, l - 25, 2.5, 5), Pi(t, [
		[i + 68, l - 44],
		[i + 86, l - 44],
		[i + 90, l - 33],
		[i + 68, l - 33]
	]), Li(t, i + 82, l - 43), Fi(t, i - 16, l - 30, 102, s, c, "MACK GRANITE 6x4"), ji(t, i + 61, l - 51, 20, n, "amber-blue"), Ii(t, i + 120, l, 30, 26, s, !1), W(t, i - 8, l - 10, 10.5, "dual", u), W(t, i + 16, l - 10, 10.5, "dual", u), W(t, i + 98, l - 10.5, 10.5, "highway", u), t.restore();
}
function zi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3 + Math.sin(n * 26) * .5, u = n * 13;
	t.save(), t.translate(i + 75, l), t.scale(a, a), t.translate(-(i + 75), -l), ki(t, i - 24, i + 148, l, 8), Ai(t, i + 98, l - 42, 165), G(t, i - 18, l - 46, 78, 30, s, 4);
	for (let e = 0; e < 5; e++) t.fillStyle = "rgba(15, 23, 42, 0.45)", t.fillRect(i - 8 + e * 12, l - 40, 6, 16);
	Ni(t, i + 4, l - 46, 18), G(t, i + 58, l - 52, 42, 36, s, 4), t.fillStyle = o, t.fillRect(i + 58, l - 24, 42, 8), Pi(t, [
		[i + 76, l - 48],
		[i + 98, l - 48],
		[i + 98, l - 29],
		[i + 76, l - 29]
	]), ji(t, i + 64, l - 55, 28, n, "amber"), t.strokeStyle = "#334155", t.lineWidth = 7, t.beginPath(), t.moveTo(i + 114, l - 28), t.quadraticCurveTo(i + 112, l - 64, i + 132, l - 66), t.stroke(), t.strokeStyle = s, t.lineWidth = 4, t.stroke(), t.fillStyle = "#1e293b", t.fillRect(i + 102, l - 34, 34, 32), t.strokeStyle = "#cbd5e1", t.lineWidth = 2.2;
	for (let e = 0; e < 4; e++) {
		let r = n * 24 + e * 1.57, a = l - 18 + Math.sin(r) * 11;
		t.beginPath(), t.moveTo(i + 106, l - 18), t.lineTo(i + 134, a), t.stroke();
	}
	Fi(t, i - 10, l - 28, 102, "#0f172a", c, "OSHKOSH H-SERIES"), W(t, i + 6, l - 12, 12, "offroad", u, s), W(t, i + 80, l - 12, 12, "offroad", u, s), t.restore();
}
function Bi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, fleetLabel: o } = e, s = r - 3, c = n * 12;
	t.save(), t.translate(i + 70, s), t.scale(a, a), t.translate(-(i + 70), -s), ki(t, i - 18, i + 145, s, 8), Ai(t, i + 82, s - 48, 155), G(t, i - 12, s - 40, 56, 24, "#eab308", 4), t.fillStyle = "#0f172a", t.fillRect(i - 14, s - 32, 14, 16), Ni(t, i + 14, s - 40, 14), G(t, i + 42, s - 54, 36, 38, "#1e293b", 3), Pi(t, [
		[i + 48, s - 50],
		[i + 74, s - 50],
		[i + 75, s - 26],
		[i + 47, s - 26]
	]), ji(t, i + 52, s - 57, 16, n, "beacon-rotary"), t.strokeStyle = "#ca8a04", t.lineWidth = 5, t.beginPath(), t.moveTo(i + 70, s - 32), t.lineTo(i + 114, s - 18), t.stroke(), t.strokeStyle = "#e2e8f0", t.lineWidth = 2, t.beginPath(), t.moveTo(i + 68, s - 40), t.lineTo(i + 112, s - 24), t.stroke(), G(t, i + 108, s - 34, 34, 32, "#eab308", 2), t.fillStyle = "#0f172a", t.fillRect(i + 108, s - 4, 34, 4), Fi(t, i - 4, s - 28, 72, "#0f172a", o, "CAT 950M PUSHER"), W(t, i + 12, s - 13, 13, "offroad", c, "#eab308"), W(t, i + 86, s - 13, 13, "offroad", c, "#eab308"), t.restore();
}
function Vi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3 + Math.sin(n * 22) * .5, u = n * 14;
	t.save(), t.translate(i + 65, l), t.scale(a, a), t.translate(-(i + 65), -l), ki(t, i - 18, i + 132, l, 7), Ai(t, i + 94, l - 26, 150), G(t, i - 10, l - 34, 58, 16, "#475569", 2), G(t, i + 46, l - 48, 48, 32, "#ea580c", 3), Pi(t, [
		[i + 62, l - 44],
		[i + 88, l - 44],
		[i + 92, l - 29],
		[i + 62, l - 29]
	]), ji(t, i + 54, l - 51, 20, n, "amber"), Ii(t, i + 96, l, 26, 22, s || "#f59e0b", !0), Fi(t, i + 2, l - 28, 74, o, c, "UNIMOG U530 V-PLOW"), W(t, i + 10, l - 12, 12, "offroad", u, "#ea580c"), W(t, i + 76, l - 12, 12, "offroad", u, "#ea580c"), t.restore();
}
function Hi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, fleetLabel: o } = e, s = r - 3;
	t.save(), t.translate(i + 68, s), t.scale(a, a), t.translate(-(i + 68), -s), ki(t, i - 16, i + 138, s, 7), Ai(t, i + 88, s - 42, 175, "rgba(224, 242, 254, 0.45)"), Mi(t, i + 6, s - 2, 92, 18, n), G(t, i - 6, s - 34, 54, 18, "#dc2626", 3), G(t, i + 46, s - 48, 44, 32, "#b91c1c", 4), Pi(t, [
		[i + 56, s - 45],
		[i + 86, s - 45],
		[i + 89, s - 24],
		[i + 52, s - 24]
	]), ji(t, i + 55, s - 51, 22, n, "amber"), Ii(t, i + 96, s, 28, 28, "#dc2626", !1), t.fillStyle = "#991b1b", t.fillRect(i - 24, s - 9, 20, 7), Fi(t, i + 2, s - 28, 72, "#f8fafc", o, "PISTENBULLY 600"), t.restore();
}
function Ui(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3 + Math.sin(n * 26) * .5, u = n * 16;
	t.save(), t.translate(i + 68, l), t.scale(a, a), t.translate(-(i + 68), -l), ki(t, i - 14, i + 130, l, 7), Ai(t, i + 104, l - 20, 155), G(t, i - 8, l - 30, 56, 16, o, 2), t.fillStyle = "#facc15", t.beginPath(), t.moveTo(i - 4, l - 30), t.lineTo(i + 18, l - 39), t.lineTo(i + 42, l - 30), t.closePath(), t.fill(), G(t, i + 48, l - 41, 38, 27, o, 4), G(t, i + 84, l - 29, 22, 15, o, 3), Pi(t, [
		[i + 56, l - 38],
		[i + 82, l - 38],
		[i + 85, l - 28],
		[i + 56, l - 28]
	]), ji(t, i + 54, l - 44, 22, n, "amber-blue"), Ii(t, i + 108, l, 22, 18, "#dc2626", !0), Fi(t, i + 6, l - 24, 82, s, c, "FORD F-550 V-XT"), W(t, i + 10, l - 8.5, 8.5, "dual", u), W(t, i + 90, l - 8.5, 8.5, "highway", u), t.restore();
}
function Wi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, accentColor: o, fleetLabel: s } = e, c = r - 3, l = n * 13;
	t.save(), t.translate(i + 75, c), t.scale(a, a), t.translate(-(i + 75), -c), ki(t, i - 24, i + 145, c, 8), Ai(t, i + 114, c - 22, 150);
	let u = t.createLinearGradient(i - 20, c - 50, i - 20, c - 14);
	u.addColorStop(0, "#bae6fd"), u.addColorStop(.35, "#0284c7"), u.addColorStop(1, "#0c4a6e"), t.fillStyle = u, t.beginPath(), t.roundRect(i - 22, c - 48, 86, 32, 14), t.fill(), G(t, i + 66, c - 44, 34, 28, "#e2e8f0", 4), G(t, i + 98, c - 31, 22, 15, "#cbd5e1", 3), Pi(t, [
		[i + 76, c - 41],
		[i + 96, c - 41],
		[i + 99, c - 30],
		[i + 76, c - 30]
	]), ji(t, i + 70, c - 47, 20, n, "amber-blue");
	let d = Math.sin(n * 8) * 3;
	t.strokeStyle = "#f59e0b", t.lineWidth = 4.5, t.beginPath(), t.moveTo(i + 100, c - 46), t.lineTo(i + 132, c - 56 + d), t.lineTo(i + 138, c - 6), t.stroke(), t.strokeStyle = "#38bdf8", t.lineWidth = 2, t.beginPath(), t.arc(i + 138, c - 4, 8 + Math.sin(n * 20) * 2, Math.PI, 0), t.stroke(), Fi(t, i - 10, c - 28, 96, o, s, "VACTOR 2100i"), W(t, i - 6, c - 10, 10, "dual", l), W(t, i + 18, c - 10, 10, "dual", l), W(t, i + 104, c - 10, 10, "highway", l), t.restore();
}
function Gi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3, u = n * 13;
	t.save(), t.translate(i + 72, l), t.scale(a, a), t.translate(-(i + 72), -l), ki(t, i - 22, i + 140, l, 7), G(t, i - 18, l - 44, 78, 28, "#0f766e", 10), G(t, i + 62, l - 42, 34, 26, "#f8fafc", 4), G(t, i + 94, l - 30, 20, 14, "#e2e8f0", 3), Pi(t, [
		[i + 72, l - 39],
		[i + 91, l - 39],
		[i + 94, l - 29],
		[i + 72, l - 29]
	]), ji(t, i + 66, l - 45, 20, n, "amber"), t.strokeStyle = "#38bdf8", t.lineWidth = 3.5, t.beginPath(), t.moveTo(i + 114, l - 20), t.quadraticCurveTo(i + 134, l - 16, i + 132, l - 2), t.stroke(), Fi(t, i - 6, l - 26, 92, s || o, c, "VAC-CON M2-106"), W(t, i - 2, l - 9.5, 9.5, "dual", u), W(t, i + 22, l - 9.5, 9.5, "dual", u), W(t, i + 100, l - 9.5, 9.5, "highway", u), t.restore();
}
function Ki(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, fleetLabel: o } = e, s = r - 3, c = n * 17;
	t.save(), t.translate(i + 52, s), t.scale(a, a), t.translate(-(i + 52), -s), ki(t, i - 10, i + 102, s, 6), G(t, i - 4, s - 25, 40, 14, "#15803d", 2), G(t, i + 34, s - 38, 34, 27, "#166534", 3), G(t, i + 66, s - 24, 16, 12, "#15803d", 2), Pi(t, [
		[i + 42, s - 35],
		[i + 64, s - 35],
		[i + 67, s - 23],
		[i + 42, s - 23]
	]), ji(t, i + 44, s - 41, 14, n, "amber"), t.fillStyle = "#0f172a", t.fillRect(i + 86, s - 14, 7, 14), t.fillStyle = "#38bdf8", t.fillRect(i + 91, s - 10, 4, 10), Fi(t, i + 2, s - 20, 62, "#facc15", o, "DEERE GATOR"), W(t, i + 10, s - 7.5, 7.5, "offroad", c, "#facc15"), W(t, i + 68, s - 7.5, 7.5, "offroad", c, "#facc15"), t.restore();
}
function qi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3, u = n * 13;
	t.save(), t.translate(i + 70, l), t.scale(a, a), t.translate(-(i + 70), -l), ki(t, i - 24, i + 132, l, 7), Ai(t, i + 108, l - 22, 150);
	let d = t.createLinearGradient(i - 20, l - 44, i - 20, l - 16);
	d.addColorStop(0, "#e0f2fe"), d.addColorStop(.5, "#38bdf8"), d.addColorStop(1, "#0284c7"), t.fillStyle = d, t.beginPath(), t.roundRect(i - 20, l - 44, 76, 26, 8), t.fill(), t.strokeStyle = "#0f172a", t.lineWidth = 2;
	for (let e of [
		i - 4,
		i + 20,
		i + 42
	]) t.beginPath(), t.moveTo(e, l - 44), t.lineTo(e, l - 18), t.stroke();
	G(t, i + 58, l - 44, 34, 28, o, 4), G(t, i + 90, l - 32, 22, 16, o, 3), Pi(t, [
		[i + 70, l - 40],
		[i + 89, l - 40],
		[i + 92, l - 30],
		[i + 70, l - 30]
	]), ji(t, i + 62, l - 47, 20, n, "amber-blue"), t.save(), t.translate(i + 120, l - 9), t.rotate(n * 20), t.fillStyle = "#cbd5e1", t.beginPath(), t.arc(0, 0, 9.5, 0, Math.PI * 2), t.fill(), t.strokeStyle = "#f97316", t.lineWidth = 2, t.beginPath(), t.moveTo(-8, 0), t.lineTo(8, 0), t.moveTo(0, -8), t.lineTo(0, 8), t.stroke(), t.restore(), Fi(t, i - 10, l - 26, 94, s || "#f97316", c, "INTL HV607 BRINE"), W(t, i - 2, l - 9.5, 9.5, "dual", u), W(t, i + 22, l - 9.5, 9.5, "dual", u), W(t, i + 98, l - 9.5, 9.5, "highway", u), t.restore();
}
function Ji(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3, u = n * 13;
	t.save(), t.translate(i + 72, l), t.scale(a, a), t.translate(-(i + 72), -l), ki(t, i - 22, i + 136, l, 7), Ai(t, i + 110, l - 22, 155), G(t, i - 18, l - 40, 74, 24, "#475569", 3), Ni(t, i + 54, l - 18, 36), G(t, i + 56, l - 45, 32, 29, o, 3), G(t, i + 86, l - 34, 28, 18, o, 2), t.fillStyle = "#f8fafc", t.fillRect(i + 111, l - 34, 4, 17), Pi(t, [
		[i + 64, l - 41],
		[i + 85, l - 41],
		[i + 86, l - 32],
		[i + 64, l - 32]
	]), ji(t, i + 60, l - 48, 18, n, "amber"), Fi(t, i - 10, l - 26, 94, s, c, "PETERBILT 348"), W(t, i - 2, l - 9.5, 9.5, "dual", u), W(t, i + 20, l - 9.5, 9.5, "dual", u), W(t, i + 100, l - 9.5, 9.5, "highway", u), t.restore();
}
function Yi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, fleetLabel: o } = e, s = r - 3, c = n * 12;
	t.save(), t.translate(i + 75, s), t.scale(a, a), t.translate(-(i + 75), -s), ki(t, i - 20, i + 152, s, 7), Ai(t, i + 94, s - 36, 150), G(t, i - 16, s - 36, 48, 20, "#eab308", 3), Ni(t, i + 6, s - 36, 14), G(t, i + 30, s - 54, 34, 38, "#eab308", 3), Pi(t, [
		[i + 34, s - 50],
		[i + 60, s - 50],
		[i + 62, s - 24],
		[i + 34, s - 24]
	]), t.strokeStyle = "#ca8a04", t.lineWidth = 6.5, t.beginPath(), t.moveTo(i + 60, s - 36), t.lineTo(i + 128, s - 24), t.lineTo(i + 132, s - 11), t.stroke(), t.fillStyle = "#1e293b", t.beginPath(), t.moveTo(i + 74, s - 18), t.lineTo(i + 100, s - 16), t.lineTo(i + 94, s), t.lineTo(i + 70, s), t.closePath(), t.fill(), ji(t, i + 36, s - 57, 18, n, "beacon-rotary"), Fi(t, i - 8, s - 25, 62, "#0f172a", o, "CAT 140M GRADER"), W(t, i - 4, s - 11, 11, "offroad", c, "#eab308"), W(t, i + 20, s - 11, 11, "offroad", c, "#eab308"), W(t, i + 130, s - 10, 10, "offroad", c, "#eab308"), t.restore();
}
function Xi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, fleetLabel: o } = e, s = r - 3, c = n * 14;
	t.save(), t.translate(i + 60, s), t.scale(a, a), t.translate(-(i + 60), -s), ki(t, i - 10, i + 110, s, 6), G(t, i - 4, s - 40, 80, 26, "#1d4ed8", 4), t.fillStyle = "#f8fafc", t.fillRect(i, s - 34, 72, 4), G(t, i + 8, s - 52, 22, 12, "#0f172a", 2), ji(t, i + 68, s - 43, 12, n, "amber"), t.fillStyle = "#cbd5e1", t.fillRect(i - 10, s - 7, 18, 6), Fi(t, i + 4, s - 24, 68, "#f8fafc", o, "ZAMBONI 552AC"), W(t, i + 14, s - 9, 9, "highway", c, "#e2e8f0"), W(t, i + 64, s - 9, 9, "highway", c, "#e2e8f0"), t.restore();
}
function Zi(e, t) {
	let { ctx: n, elapsed: r, height: i, rigX: a, rigScale: o, primaryColor: s, accentColor: c, fleetLabel: l } = e, u = i - 3, d = r * 14;
	if (n.save(), n.translate(a + 70, u), n.scale(o, o), n.translate(-(a + 70), -u), ki(n, a - 20, a + 136, u, 7), Ai(n, a + 102, u - 22, 145), t) {
		G(n, a - 12, u - 38, 62, 22, "#dc2626", 6);
		let e = n.createLinearGradient(a + 104, u - 14, a + 170, u);
		e.addColorStop(0, "rgba(251, 146, 60, 0.85)"), e.addColorStop(.45, "rgba(245, 158, 11, 0.35)"), e.addColorStop(1, "rgba(249, 115, 22, 0)"), n.fillStyle = e, n.beginPath(), n.moveTo(a + 104, u - 18), n.lineTo(a + 174, u - 2), n.lineTo(a + 104, u - 4), n.closePath(), n.fill();
	} else G(n, a - 16, u - 42, 68, 26, "#475569", 8), Ni(n, a + 6, u - 42, 14);
	G(n, a + 52, u - 42, 34, 26, s, 4), G(n, a + 84, u - 30, 22, 14, s, 3), Pi(n, [
		[a + 62, u - 39],
		[a + 82, u - 39],
		[a + 85, u - 29],
		[a + 62, u - 29]
	]), ji(n, a + 56, u - 45, 20, r, "amber"), Fi(n, a - 4, u - 24, 86, c, l, t ? "F-650 JET DRYER" : "KENWORTH T370"), W(n, a + 4, u - 9, 9, "dual", d), W(n, a + 92, u - 9, 9, "highway", d), n.restore();
}
function Qi(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3, u = n * 14;
	t.save(), t.translate(i + 64, l), t.scale(a, a), t.translate(-(i + 64), -l), ki(t, i - 12, i + 114, l, 6), G(t, i - 4, l - 42, 50, 26, s || "#f59e0b", 6), G(t, i + 44, l - 46, 36, 32, o || "#1e293b", 4), G(t, i + 76, l - 36, 26, 22, s || "#f59e0b", 5), Pi(t, [
		[i + 52, l - 43],
		[i + 77, l - 43],
		[i + 79, l - 24],
		[i + 52, l - 24]
	]), ji(t, i + 50, l - 49, 18, n, "amber"), t.fillStyle = "#0f172a", t.beginPath(), t.ellipse(i + 66, l - 2, 18, 4, 0, 0, Math.PI * 2), t.fill(), t.strokeStyle = "#eab308", t.lineWidth = 1.6;
	for (let e = -14; e <= 14; e += 4) {
		let r = Math.sin(n * 26 + e) * 3;
		t.beginPath(), t.moveTo(i + 66 + e, l - 10), t.lineTo(i + 66 + e + r, l), t.stroke();
	}
	Fi(t, i + 2, l - 28, 72, "#0f172a", c, "ELGIN PELICAN"), W(t, i + 6, l - 6, 6, "caster", u), W(t, i + 38, l - 11.5, 11.5, "offroad", u), W(t, i + 86, l - 10, 10, "offroad", u), t.restore();
}
function $i(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, accentColor: o, fleetLabel: s } = e, c = r - 3, l = n * 13;
	t.save(), t.translate(i + 72, c), t.scale(a, a), t.translate(-(i + 72), -c), ki(t, i - 20, i + 142, c, 7), G(t, i - 18, c - 48, 76, 32, "#15803d", 3), t.fillStyle = "rgba(15, 23, 42, 0.28)", t.fillRect(i - 12, c - 44, 64, 10), G(t, i + 60, c - 42, 34, 26, "#f8fafc", 4), G(t, i + 92, c - 30, 20, 14, "#e2e8f0", 3), Pi(t, [
		[i + 70, c - 39],
		[i + 89, c - 39],
		[i + 92, c - 29],
		[i + 70, c - 29]
	]), ji(t, i + 64, c - 45, 18, n, "amber"), t.strokeStyle = "#0f172a", t.lineWidth = 6.5, t.beginPath(), t.moveTo(i + 104, c - 34), t.quadraticCurveTo(i + 132, c - 28, i + 134, c - 4), t.stroke(), t.fillStyle = "#f59e0b", t.beginPath(), t.ellipse(i + 134, c - 3, 9, 4, 0, 0, Math.PI * 2), t.fill(), Fi(t, i - 8, c - 26, 94, o || "#f59e0b", s, "ODB LEAF VAC M2"), W(t, i - 2, c - 9.5, 9.5, "dual", l), W(t, i + 20, c - 9.5, 9.5, "dual", l), W(t, i + 98, c - 9.5, 9.5, "highway", l), t.restore();
}
function ea(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, fleetLabel: o } = e, s = r - 3, c = n * 12;
	t.save(), t.translate(i + 64, s), t.scale(a, a), t.translate(-(i + 64), -s), ki(t, i - 26, i + 124, s, 7), G(t, i - 24, s - 38, 52, 22, "#1e293b", 3), t.strokeStyle = "#334155", t.lineWidth = 3, t.beginPath(), t.moveTo(i + 28, s - 16), t.lineTo(i + 42, s - 14), t.stroke(), G(t, i + 40, s - 46, 32, 30, "#16a34a", 3), G(t, i + 70, s - 32, 30, 16, "#16a34a", 3), t.fillStyle = "#facc15", t.fillRect(i + 70, s - 24, 30, 3), Pi(t, [
		[i + 45, s - 43],
		[i + 68, s - 43],
		[i + 69, s - 24],
		[i + 45, s - 24]
	]), ji(t, i + 48, s - 49, 14, n, "beacon-rotary"), Fi(t, i - 18, s - 28, 72, "#facc15", o, "JOHN DEERE 5075E"), W(t, i + 2, s - 8, 8, "highway", c), W(t, i + 52, s - 13, 13, "tractor", c, "#facc15"), W(t, i + 94, s - 8.5, 8.5, "offroad", c, "#facc15"), t.restore();
}
function ta(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, fleetLabel: o } = e, s = r - 3, c = n * 16;
	t.save(), t.translate(i + 52, s), t.scale(a, a), t.translate(-(i + 52), -s), ki(t, i - 8, i + 96, s, 6), G(t, i + 8, s - 34, 46, 22, "#f8fafc", 4), G(t, i + 18, s - 46, 28, 16, "#1e293b", 3), Pi(t, [
		[i + 26, s - 43],
		[i + 44, s - 43],
		[i + 45, s - 28],
		[i + 26, s - 28]
	]), t.strokeStyle = "#f97316", t.lineWidth = 4, t.beginPath(), t.moveTo(i + 14, s - 26), t.lineTo(i + 64, s - 12), t.stroke(), t.fillStyle = "#facc15", t.beginPath(), t.arc(i + 74, s - 9, 9.5, 0, Math.PI * 2), t.fill(), Fi(t, i + 10, s - 24, 42, "#f97316", o, "BOBCAT S650"), W(t, i + 18, s - 9, 9, "offroad", c, "#f97316"), W(t, i + 46, s - 9, 9, "offroad", c, "#f97316"), t.restore();
}
function na(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3, u = n * 13;
	t.save(), t.translate(i + 70, l), t.scale(a, a), t.translate(-(i + 70), -l), ki(t, i - 24, i + 128, l, 7), G(t, i - 22, l - 28, 36, 16, "#eab308", 3), t.fillStyle = "#0f172a", t.fillRect(i - 32, l - 22, 12, 10), G(t, i + 20, l - 42, 42, 26, o, 3), G(t, i + 62, l - 40, 32, 24, "#f8fafc", 3), G(t, i + 92, l - 29, 18, 13, "#f8fafc", 3), Pi(t, [
		[i + 70, l - 37],
		[i + 89, l - 37],
		[i + 91, l - 28],
		[i + 70, l - 28]
	]), ji(t, i + 66, l - 43, 18, n, "amber"), Fi(t, i + 24, l - 26, 68, s, c, "F-450 + VERMEER"), W(t, i - 4, l - 8, 8, "offroad", u, "#eab308"), W(t, i + 36, l - 9, 9, "dual", u), W(t, i + 98, l - 9, 9, "highway", u), t.restore();
}
function ra(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = r - 3, u = n * 14;
	t.save(), t.translate(i + 68, l), t.scale(a, a), t.translate(-(i + 68), -l), ki(t, i - 18, i + 128, l, 7), G(t, i - 10, l - 22, 58, 8, "#334155", 2), G(t, i - 4, l - 46, 42, 24, "#0284c7", 12), t.fillStyle = "#0f172a", t.fillRect(i + 34, l - 45, 5, 22), t.strokeStyle = "rgba(186, 230, 253, 0.62)", t.lineWidth = 1.6;
	for (let e = 0; e < 5; e++) {
		let r = l - 42 + e * 5;
		t.beginPath(), t.moveTo(i + 42, r), t.quadraticCurveTo(i + 125, r + Math.sin(n * 18 + e) * 6, i + 220, r - 8), t.stroke();
	}
	G(t, i + 48, l - 42, 34, 26, o, 4), G(t, i + 80, l - 30, 20, 14, o, 3), Pi(t, [
		[i + 58, l - 39],
		[i + 78, l - 39],
		[i + 80, l - 29],
		[i + 58, l - 29]
	]), ji(t, i + 52, l - 45, 18, n, "amber-blue"), Fi(t, i, l - 20, 84, s, c, "TEMPEST FAN M2"), W(t, i + 8, l - 9, 9, "dual", u), W(t, i + 86, l - 9, 9, "highway", u), t.restore();
}
function ia(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, primaryColor: o, accentColor: s, fleetLabel: c } = e, l = Math.min(r - 70, Math.max(58, r * .42)) + Math.sin(n * 5.5) * 6, u = i + 60;
	t.save(), t.translate(u, l), t.scale(a, a), t.rotate(.08), t.translate(-u, -l), G(t, u - 34, l - 26, 64, 24, o, 11), t.fillStyle = s, t.fillRect(u - 86, l - 20, 56, 6), t.fillRect(u - 88, l - 32, 8, 18), Pi(t, [
		[u + 6, l - 24],
		[u + 28, l - 12],
		[u + 26, l - 4],
		[u + 4, l - 4]
	]), t.strokeStyle = "#cbd5e1", t.lineWidth = 2.4, t.beginPath(), t.moveTo(u - 24, l + 6), t.lineTo(u + 28, l + 6), t.moveTo(u - 14, l - 2), t.lineTo(u - 16, l + 6), t.moveTo(u + 14, l - 2), t.lineTo(u + 16, l + 6), t.stroke(), t.fillStyle = "rgba(226, 232, 240, 0.35)", t.beginPath(), t.ellipse(u - 2, l - 32, 72, 4, 0, 0, Math.PI * 2), t.fill(), t.fillStyle = "#0f172a", t.fillRect(u - 4, l - 34, 4, 8), c && (t.fillStyle = "#fde68a", t.font = "bold 6px monospace", t.fillText("BELL 412EP", u - 26, l - 8)), t.restore();
	let d = 26 + n * 95 % 90;
	t.strokeStyle = `rgba(186, 230, 253, ${(.55 * (1 - d / 116)).toFixed(2)})`, t.lineWidth = 2, t.beginPath(), t.ellipse(u + 10, r - 10, d, 9, 0, 0, Math.PI * 2), t.stroke();
}
function aa(e) {
	let { ctx: t, elapsed: n, height: r, rigX: i, rigScale: a, fleetLabel: o } = e, s = r - 3, c = i + 36, l = n * 10;
	t.save(), t.translate(c + 48, s), t.scale(a, a), t.translate(-(c + 48), -s), ki(t, c - 10, c + 106, s, 7), G(t, c, s - 48, 88, 34, "#b91c1c", 4), G(t, c + 66, s - 44, 26, 28, "#f59e0b", 3), Ni(t, c + 76, s - 44, 16);
	let u = t.createRadialGradient(c + 34, s - 8, 4, c + 34, s - 8, 44);
	u.addColorStop(0, "rgba(251, 146, 60, 0.72)"), u.addColorStop(1, "rgba(251, 146, 60, 0)"), t.fillStyle = u, t.fillRect(c - 10, s - 34, 96, 34), Fi(t, c + 6, s - 28, 76, "#fde047", o, "TRECAN 135-PD"), W(t, c + 18, s - 8.5, 8.5, "highway", l), W(t, c + 64, s - 8.5, 8.5, "highway", l), t.restore();
}
function oa(e) {
	let { ctx: t, elapsed: n, height: r, width: i } = e, a = Math.min(i - 130, Math.max(48, i * .12)), o = r - 3, s = Math.sin(n * 20) * 1.4;
	ki(t, a - 8, a + 82, o, 6), G(t, a, o - 34, 62, 22, "#0284c7", 4), G(t, a + 46, o - 28, 22, 16, "#eab308", 3), W(t, a + 16, o - 7, 7, "highway", 0), W(t, a + 48, o - 7, 7, "highway", 0), t.strokeStyle = "#334155", t.lineWidth = 4, t.beginPath(), t.moveTo(a + 64, o - 20), t.quadraticCurveTo(a + 95, o - 22, a + 102, o - 2), t.stroke(), t.strokeStyle = "rgba(125, 211, 252, 0.78)", t.lineWidth = 5, t.beginPath(), t.moveTo(a + 28, o - 34), t.quadraticCurveTo(a - 20, o - 82 + s, a - 80, o - 6), t.stroke();
}
function sa(e) {
	let { ctx: t, elapsed: n, duration: r, width: i, height: a } = e, o = i - 38, s = Math.min(1, Math.max(0, n / (r * .45))) * (n > r * .78 ? Math.max(0, 1 - (n - r * .78) / (r * .22)) : 1), c = s * Math.min(160, Math.max(48, a * .45));
	if (t.fillStyle = "#334155", t.fillRect(o - 8, Math.max(20, a - 180), 16, Math.min(180, a - 20)), t.fillStyle = "#64748b", t.fillRect(o - 5, a - c - 54, 10, 50), s > .1) {
		let e = t.createLinearGradient(o - 30, a - 40, i, a);
		e.addColorStop(0, "rgba(186, 230, 253, 0.72)"), e.addColorStop(1, "rgba(56, 189, 248, 0.12)"), t.fillStyle = e, t.beginPath(), t.moveTo(o - 22, a - Math.min(34, c * .4)), t.lineTo(i, a - 4), t.lineTo(i, a), t.lineTo(o - 22, a), t.closePath(), t.fill();
	}
}
function ca(e, t) {
	let { ctx: n, elapsed: r, height: i, rigX: a, rigScale: o } = e, s = i - 3;
	if (n.save(), n.translate(a + 45, s), n.scale(o, o), n.translate(-(a + 45), -s), t) for (let e = 0; e < 3; e++) {
		let t = a + 28 + e * 36, i = Math.sin(r * 10 + e * .9) * .14;
		n.save(), n.translate(t, s - 42), n.rotate(i), n.strokeStyle = "#d97706", n.lineWidth = 3, n.beginPath(), n.moveTo(-12, -46), n.lineTo(2, 28), n.stroke(), n.strokeStyle = "#f59e0b", n.lineWidth = 1.6;
		for (let e = -4; e <= 4; e++) n.beginPath(), n.moveTo(2, 26), n.lineTo(2 + e * 3.8, 42), n.stroke();
		n.restore();
	}
	else {
		ki(n, a + 10, a + 76, s, 5), G(n, a + 20, s - 34, 42, 24, "#f97316", 10), n.strokeStyle = "#0f172a", n.lineWidth = 2.5, n.beginPath(), n.moveTo(a + 24, s - 28), n.lineTo(a + 4, s - 48), n.stroke(), n.fillStyle = "#1e293b", n.fillRect(a + 60, s - 16, 16, 10), W(n, a + 24, s - 8, 8, "offroad", r * 14), W(n, a + 54, s - 6, 6, "caster", r * 16), n.strokeStyle = "rgba(167, 243, 208, 0.68)", n.lineWidth = 1.6;
		for (let e = 0; e < 4; e++) {
			let t = s - 8 - e * 5;
			n.beginPath(), n.moveTo(a + 76, t), n.quadraticCurveTo(a + 150, t - 6 + Math.sin(r * 18 + e) * 5, a + 240, t - 14), n.stroke();
		}
	}
	n.restore();
}
function la(e) {
	let { ctx: t, methodId: n, width: r, height: i, elapsed: a, duration: o, rigX: s } = e, c = Oi(a / Math.max(.5, o), 0, 1), l = c < .15 ? c / .15 : c > .85 ? (1 - c) / .15 : 1;
	if (n === "snow_hydronic_melt") {
		t.strokeStyle = `rgba(251, 146, 60, ${(l * (.45 + (.5 + .5 * Math.sin(a * 7)) * .35)).toFixed(2)})`, t.lineWidth = 3, t.beginPath();
		for (let e = 20; e < r - 20; e += 28) t.moveTo(e, i - 3), t.arc(e + 14, i - 3, 14, Math.PI, 0);
		t.stroke();
	} else if (n === "snow_solar_thaw" || n === "ice_solar_melt" || n === "mist_solar_burnoff") for (let e = 0; e < 6; e++) {
		let n = r * (.12 + e * .15) + Math.sin(a * .9 + e) * 18, o = t.createLinearGradient(n - 40, 0, n + 90, i);
		o.addColorStop(0, `rgba(254, 240, 138, ${(l * .24).toFixed(2)})`), o.addColorStop(.6, `rgba(251, 191, 36, ${(l * .14).toFixed(2)})`), o.addColorStop(1, "rgba(251, 191, 36, 0)"), t.fillStyle = o, t.beginPath(), t.moveTo(n - 18, 0), t.lineTo(n + 24, 0), t.lineTo(n + 125, i), t.lineTo(n + 25, i), t.closePath(), t.fill();
	}
	else if (n === "snow_chinook_foehn" || n === "leaves_crosswind_gust" || n === "mist_katabatic_breeze") {
		let e = n === "snow_chinook_foehn" ? "253, 186, 116" : "167, 243, 208";
		t.lineCap = "round";
		for (let n = 0; n < 9; n++) {
			let o = i - 16 - n * Math.min(28, i * .08), s = (a * (520 + n * 35) + n * 160) % (r + 260) - 120, c = t.createLinearGradient(s - 180, o, s, o);
			c.addColorStop(0, `rgba(${e}, 0)`), c.addColorStop(.65, `rgba(${e}, ${(l * .52).toFixed(2)})`), c.addColorStop(1, `rgba(${e}, 0)`), t.strokeStyle = c, t.lineWidth = 2.4, t.beginPath(), t.moveTo(s - 180, o), t.quadraticCurveTo(s - 90, o + Math.sin(a * 8 + n) * 10, s, o - 6), t.stroke();
		}
	} else if (n === "leaves_dust_devil" || n === "water_whirlpool_sink") {
		let e = n === "leaves_dust_devil", o = e ? [Oi(s + 75, 40, r - 40)] : [r * .3, r * .72];
		for (let n of o) for (let r = 0; r < 10; r++) {
			let o = i - 8 - r * Math.min(22, i * .075), s = 10 + r * (e ? 4.8 : 2.6), c = a * (11 - r * .4) + r;
			t.strokeStyle = e ? `rgba(251, 191, 36, ${(l * (.55 - r * .04)).toFixed(2)})` : `rgba(125, 211, 252, ${(l * (.6 - r * .04)).toFixed(2)})`, t.lineWidth = 2, t.beginPath(), t.ellipse(n + Math.sin(a * 8 + r) * 5, o, s, s * .28, 0, c, c + Math.PI * 1.35), t.stroke();
		}
	} else if (n === "ice_radiant_infrared" || n === "mist_airport_fido") {
		let e = n === "mist_airport_fido", o = Oi(s + 60, 40, r - 40);
		if (e) for (let e = 40; e < r - 40; e += 54) {
			let n = Math.sin(a * 26 + e) * 5, r = t.createRadialGradient(e, i - 4, 2, e, i - 14, 26 + n);
			r.addColorStop(0, `rgba(254, 240, 138, ${(l * .85).toFixed(2)})`), r.addColorStop(.45, `rgba(249, 115, 22, ${(l * .45).toFixed(2)})`), r.addColorStop(1, "rgba(249, 115, 22, 0)"), t.fillStyle = r, t.beginPath(), t.arc(e, i - 10, 26 + n, 0, Math.PI * 2), t.fill();
		}
		else {
			t.fillStyle = "#334155", t.fillRect(o - 42, Math.max(12, i - 150), 84, 8), t.fillStyle = `rgba(239, 68, 68, ${(l * .85).toFixed(2)})`, t.fillRect(o - 36, Math.max(18, i - 144), 72, 4);
			let e = t.createLinearGradient(o, Math.max(20, i - 140), o, i);
			e.addColorStop(0, `rgba(239, 68, 68, ${(l * .38).toFixed(2)})`), e.addColorStop(1, "rgba(249, 115, 22, 0)"), t.fillStyle = e, t.beginPath(), t.moveTo(o - 36, Math.max(20, i - 140)), t.lineTo(o + 36, Math.max(20, i - 140)), t.lineTo(o + 76, i), t.lineTo(o - 76, i), t.closePath(), t.fill();
		}
	} else if (n === "ice_acoustic_shatter" || n === "mist_acoustic_horn") {
		let e = Oi(s + 75, 40, r - 40);
		for (let n = 0; n < 3; n++) {
			let r = (a * 160 + n * 45) % 135;
			t.strokeStyle = `rgba(125, 211, 252, ${((1 - r / 135) * l * .72).toFixed(2)})`, t.lineWidth = 2.2, t.beginPath(), t.arc(e, i - 24, r, Math.PI, 0), t.stroke();
		}
	} else if (n === "ice_brine_sprinklers" || n === "water_french_drain" || n === "mist_vortex_intake" || n === "mist_wind_turbines" || n === "mist_electrostatic_precip") for (let e = 56; e < r - 40; e += 92) if (n === "ice_brine_sprinklers") t.fillStyle = "#0f172a", t.fillRect(e - 3, i - 10, 6, 10), t.strokeStyle = `rgba(186, 230, 253, ${(l * .68).toFixed(2)})`, t.lineWidth = 1.6, t.beginPath(), t.moveTo(e, i - 10), t.quadraticCurveTo(e - 24, i - 38, e - 40, i - 4), t.moveTo(e, i - 10), t.quadraticCurveTo(e + 24, i - 38, e + 40, i - 4), t.stroke();
	else if (n === "mist_wind_turbines") {
		t.fillStyle = "#334155", t.beginPath(), t.arc(e, i - 20, 14, 0, Math.PI * 2), t.fill(), t.strokeStyle = "#38bdf8", t.lineWidth = 2.4;
		for (let n = 0; n < 3; n++) {
			let r = a * 24 + n * Math.PI * 2 / 3;
			t.beginPath(), t.moveTo(e, i - 20), t.lineTo(e + Math.cos(r) * 11, i - 20 + Math.sin(r) * 11), t.stroke();
		}
	} else n === "mist_electrostatic_precip" ? (t.strokeStyle = "#64748b", t.lineWidth = 2, t.beginPath(), t.moveTo(e, i - 58), t.lineTo(e, i - 2), t.stroke(), t.strokeStyle = `rgba(56, 189, 248, ${(l * .85).toFixed(2)})`, t.lineWidth = 1.5, t.beginPath(), t.moveTo(e, i - 54), t.lineTo(e + Math.sin(a * 42 + e) * 10, i - 36), t.lineTo(e + Math.cos(a * 37 + e) * 9, i - 18), t.stroke()) : (t.fillStyle = `rgba(52, 211, 153, ${(l * .55).toFixed(2)})`, t.fillRect(e - 16, i - 5, 32, 4));
	else if (n === "water_aqua_dam") {
		let e = Oi(s + 75, 20, r - 20);
		t.save(), t.translate(e, i - 16), t.rotate(a * 8), t.fillStyle = "#0284c7", t.beginPath(), t.arc(0, 0, 16, 0, Math.PI * 2), t.fill(), t.strokeStyle = "#e0f2fe", t.lineWidth = 2.5, t.beginPath(), t.moveTo(-13, 0), t.lineTo(13, 0), t.stroke(), t.restore();
	} else if (n === "water_thermal_evap" || n === "leaves_compost_hearth" || n === "mist_hygroscopic_flare") {
		let e = Oi(s + 75, 40, r - 40), a = n === "leaves_compost_hearth" ? "251, 146, 60" : "253, 224, 71";
		for (let n = 0; n < 5; n++) {
			let o = (e - 40 + n * 24) % r, s = t.createRadialGradient(o, i - 10, 2, o, i - 14, 34);
			s.addColorStop(0, `rgba(${a}, ${(l * .55).toFixed(2)})`), s.addColorStop(1, `rgba(${a}, 0)`), t.fillStyle = s, t.beginPath(), t.arc(o, i - 12, 34, 0, Math.PI * 2), t.fill();
		}
	}
}
function ua(e) {
	switch (e.methodId) {
		case "snow_mack_granite_plow":
			Ri(e);
			break;
		case "snow_oshkosh_h_blower":
			zi(e);
			break;
		case "snow_cat_950_loader":
			Bi(e);
			break;
		case "snow_unimog_u530":
			Vi(e);
			break;
		case "snow_pistenbully_600":
			Hi(e);
			break;
		case "snow_ford_f550_plow":
			Ui(e);
			break;
		case "snow_trecan_melter":
			aa(e);
			break;
		case "water_vactor_2100i":
			Wi(e);
			break;
		case "water_freightliner_vaccon":
			Gi(e);
			break;
		case "water_gorman_rupp_pump":
			oa(e);
			break;
		case "water_floodgate_sluice":
			sa(e);
			break;
		case "water_squeegee_tractor":
			Ki(e);
			break;
		case "water_vortex_drains": break;
		case "ice_international_hv_brine":
			qi(e);
			break;
		case "ice_peterbilt_salt":
			Ji(e);
			break;
		case "ice_cat_140m_grader":
			Yi(e);
			break;
		case "ice_zamboni_552":
			Xi(e);
			break;
		case "ice_jet_dryer":
			Zi(e, !0);
			break;
		case "ice_steam_boiler_truck":
			Zi(e, !1);
			break;
		case "leaves_elgin_pelican":
			Qi(e);
			break;
		case "leaves_freightliner_vac":
			$i(e);
			break;
		case "leaves_john_deere_tractor":
			ea(e);
			break;
		case "leaves_bobcat_sweeper":
			ta(e);
			break;
		case "leaves_billy_goat_blower":
			ca(e, !1);
			break;
		case "leaves_chipper_mulcher":
			na(e);
			break;
		case "leaves_wooden_rakes":
			ca(e, !0);
			break;
		case "mist_freightliner_fan":
			ra(e);
			break;
		case "mist_heli_downwash":
			ia(e);
			break;
		default: la(e);
	}
}
// src/core/footerBasinEngine.ts
var da = [
	{
		id: "low",
		label: "Curb (Low)",
		shortLabel: "Low",
		maxDepthPx: 150,
		canvasHeightPx: 220
	},
	{
		id: "mid",
		label: "Banner (Mid)",
		shortLabel: "Mid",
		maxDepthPx: 360,
		canvasHeightPx: 430
	},
	{
		id: "high",
		label: "Map (High)",
		shortLabel: "High",
		maxDepthPx: 600,
		canvasHeightPx: 680
	}
];
function fa(e) {
	return e === "low" || e === "mid" || e === "high";
}
function pa(e) {
	return da.find((t) => t.id === e) ?? da[0];
}
var K = 6, ma = {
	fleetLabel: "LAB RIG #01",
	primaryColor: "#1e293b",
	accentColor: "#38bdf8",
	dryLabel: "Basin Dry"
};
function ha(e) {
	switch (e) {
		case "snow":
		case "sleet": return "snow";
		case "rain":
		case "storm": return "water";
		case "freezing_rain":
		case "hail": return "ice";
		case "wind": return "leaves";
		case "fog":
		case "freezing_fog": return "mist";
		default: return "dry";
	}
}
var ga = class {
	width = 1200;
	height = 156;
	binsCount = 200;
	snowBins = /* @__PURE__ */ new Float32Array(200);
	snowU = /* @__PURE__ */ new Float32Array(200);
	waterH = /* @__PURE__ */ new Float32Array(200);
	waterU = /* @__PURE__ */ new Float32Array(200);
	waterV = /* @__PURE__ */ new Float32Array(200);
	iceBins = /* @__PURE__ */ new Float32Array(200);
	iceStones = [];
	iceCracks = [];
	leaves = [];
	leafBins = /* @__PURE__ */ new Float32Array(200);
	leafU = /* @__PURE__ */ new Float32Array(200);
	mistDensity = /* @__PURE__ */ new Float32Array(200);
	particles = [];
	splashes = [];
	condition = "clear";
	power = 2;
	season = "winter";
	windMph = 8;
	tempF = 55;
	humidityPct = 65;
	enabled = !0;
	manualOverrideMode = null;
	brand;
	clearing = !1;
	clearMode = "snow";
	activeMethodId = "snow_mack_granite_plow";
	preferredMethods = {};
	methodCycleIndex = {
		snow: 0,
		water: 0,
		ice: 0,
		leaves: 0,
		mist: 0
	};
	clearElapsed = 0;
	clearDuration = 4.8;
	clearStartMaxDepth = 0;
	clearedGlowTimer = 0;
	drainLedsGreen = 0;
	lastIsDark = !0;
	fillLevel = "low";
	customMaxDepthPx = null;
	showLevelGuide = !1;
	guideHighlightTimer = 0;
	motion = null;
	controlCutouts = [];
	snowDensityKgM3 = 105;
	iceThicknessMm = 4;
	snowLwc = 0;
	autoClear = {
		enabled: !0,
		fullThresholdPct: 96,
		scrollBottomThresholdPct: 95,
		cooldownSec: 12,
		fullDwellSec: 2.2
	};
	autoClearCooldown = 0;
	fullDwellElapsed = 0;
	reducedMotion = !1;
	pointer = {
		active: !1,
		x: -9999,
		y: -9999,
		vx: 0,
		vy: 0,
		speed: 0,
		lastAt: 0
	};
	hudCallback = null;
	lastHudKey = "";
	constructor(e = {}) {
		this.brand = {
			fleetLabel: e.fleetLabel ?? ma.fleetLabel,
			primaryColor: e.primaryColor ?? ma.primaryColor,
			accentColor: e.accentColor ?? ma.accentColor,
			dryLabel: e.dryLabel ?? ma.dryLabel,
			clearButtonLabels: e.clearButtonLabels ?? {}
		};
	}
	setBrand(e) {
		this.brand = {
			fleetLabel: e.fleetLabel ?? this.brand.fleetLabel,
			primaryColor: e.primaryColor ?? this.brand.primaryColor,
			accentColor: e.accentColor ?? this.brand.accentColor,
			dryLabel: e.dryLabel ?? this.brand.dryLabel,
			clearButtonLabels: e.clearButtonLabels ?? this.brand.clearButtonLabels
		}, this.emitHud(!0);
	}
	onHudChange(e) {
		this.hudCallback = e, this.emitHud(!0);
	}
	setAutoClear(e) {
		this.autoClear = typeof e == "boolean" ? {
			...this.autoClear,
			enabled: e
		} : {
			enabled: e.enabled ?? this.autoClear.enabled,
			fullThresholdPct: e.fullThresholdPct ?? this.autoClear.fullThresholdPct,
			scrollBottomThresholdPct: e.scrollBottomThresholdPct ?? this.autoClear.scrollBottomThresholdPct,
			cooldownSec: e.cooldownSec ?? this.autoClear.cooldownSec,
			fullDwellSec: e.fullDwellSec ?? this.autoClear.fullDwellSec
		}, this.autoClear.enabled || (this.fullDwellElapsed = 0);
	}
	setReducedMotion(e) {
		this.reducedMotion = !!e;
	}
	setDeviceMotion(e) {
		this.motion = e;
	}
	setFillLevel(e, t) {
		let n = fa(e) ? e : "low", r = typeof t == "number" && Number.isFinite(t) && t >= 60 ? t : t === null ? null : void 0, i = n !== this.fillLevel || r !== void 0 && r !== this.customMaxDepthPx;
		this.fillLevel = n, r !== void 0 && (this.customMaxDepthPx = r), i && (this.guideHighlightTimer = 3.5, this.fullDwellElapsed = 0), this.emitHud(!0);
	}
	getFillLevel() {
		return this.fillLevel;
	}
	getTargetDepthPx() {
		let e = this.customMaxDepthPx ?? pa(this.fillLevel).maxDepthPx;
		return Math.max(60, Math.min(Math.max(80, this.height - 28), e));
	}
	setShowLevelGuide(e) {
		this.showLevelGuide = !!e;
	}
	getSnowProfile() {
		return this.snowBins;
	}
	getWaterProfile() {
		return this.waterH;
	}
	getModeTargetPx(e) {
		let t = this.getTargetDepthPx();
		switch (e) {
			case "snow":
			case "water":
			case "mist": return t;
			case "ice": return Math.max(48, t * .78);
			case "leaves": return Math.max(54, t * .84);
			default: return t;
		}
	}
	getMaxActiveDepthPx() {
		let e = 0;
		for (let t = 0; t < this.binsCount; t++) e = Math.max(e, this.snowBins[t] ?? 0, this.waterH[t] ?? 0, this.iceBins[t] ?? 0, this.leafBins[t] ?? 0);
		return e;
	}
	getCapacityFillPct() {
		let e = this.effectiveMode();
		if (e === "dry") return 0;
		if (e === "snow") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.snowBins[t] ?? 0;
			let t = e / Math.max(1, this.binsCount);
			return Math.min(100, Math.round(t / Math.max(1, this.getModeTargetPx("snow")) * 100));
		}
		if (e === "water") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.waterH[t] ?? 0;
			let t = e / Math.max(1, this.binsCount);
			return Math.min(100, Math.round(t / Math.max(1, this.getModeTargetPx("water")) * 100));
		}
		if (e === "ice") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.iceBins[t] ?? 0;
			let t = e / Math.max(1, this.binsCount);
			return Math.min(100, Math.round(t / Math.max(1, this.getModeTargetPx("ice")) * 100));
		}
		if (e === "leaves") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.leafBins[t] ?? 0;
			let t = e / Math.max(1, this.binsCount), n = Math.min(100, Math.round(t / Math.max(1, this.getModeTargetPx("leaves")) * 100)), r = Math.round(90 + this.getModeTargetPx("leaves") / 150 * 110), i = Math.min(100, Math.round(this.leaves.length / Math.max(1, r) * 100));
			return Math.max(n, Math.round(i * .5));
		}
		if (e === "mist") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.mistDensity[t] ?? 0;
			let t = e / Math.max(1, this.binsCount);
			return Math.min(100, Math.round(t / .88 * 100));
		}
		return 0;
	}
	notifyScrollAtBottom(e = this.reducedMotion) {
		return !this.enabled || !this.autoClear.enabled || this.clearing || this.autoClearCooldown > 0 || !this.hasAccumulatedContent() ? !1 : this.getCapacityFillPct() >= this.autoClear.scrollBottomThresholdPct && (this.fullDwellElapsed = 0, e ? this.clearInstantReducedMotion() : this.triggerClear(), !0);
	}
	resize(e, t) {
		let n = Math.max(120, e), r = Math.max(100, t), i = Math.max(24, Math.ceil(n / K));
		if (i !== this.binsCount) {
			let e = (e) => {
				let t = new Float32Array(i);
				for (let n = 0; n < i; n++) {
					let r = Math.min(e.length - 1, Math.floor(n / i * e.length));
					t[n] = e[r] ?? 0;
				}
				return t;
			};
			this.snowBins = e(this.snowBins), this.snowU = new Float32Array(i), this.waterH = e(this.waterH), this.waterU = new Float32Array(i), this.waterV = new Float32Array(i), this.iceBins = e(this.iceBins), this.leafBins = e(this.leafBins), this.leafU = new Float32Array(i), this.mistDensity = e(this.mistDensity), this.binsCount = i;
		}
		this.width = n, this.height = r;
	}
	setWeather(e, t, n, r, i, a = 55, o = 65) {
		let s = ha(this.condition), c = ha(t);
		this.enabled = e, this.condition = t, this.power = n, this.season = r, this.windMph = i, this.tempF = a, this.humidityPct = o, s === c ? e && c !== "dry" && !this.clearing && !this.hasAccumulatedContent() && this.seedInitialFill(c, n) : (this.manualOverrideMode = null, e && c !== "dry" && !this.clearing && this.seedInitialFill(c, n)), this.emitHud(!0);
	}
	receiveDeposit(e) {
		if (!this.enabled || this.clearing) return;
		let t = Math.max(4, Math.min(this.width - 4, e.xNorm * this.width)), n = Math.min(this.binsCount - 1, Math.max(0, Math.floor(t / K))), r = this.height, i = this.getTargetDepthPx(), a = Math.max(36, r - 14);
		if (e.kind === "rain") {
			let o = Math.min(a, this.getModeTargetPx("water") * 1.06), s = Math.min(.65 + i / 320 * .4, e.mass * (.22 + i / 360 * .14));
			for (let e = Math.max(0, n - 1); e <= Math.min(this.binsCount - 1, n + 1); e++) {
				let t = e === n ? .5 : .25;
				this.waterH[e] = Math.min(o, (this.waterH[e] ?? 0) + s * t);
			}
			let c = this.waterH[n] ?? 0;
			if (c > 3) {
				let e = Math.min(18, c * .7);
				this.waterV[n] = Math.max(-28, (this.waterV[n] ?? 0) - e);
			}
			this.splashes.length < 44 && Math.random() < .45 && this.splashes.push({
				x: t,
				y: r - (this.waterH[n] ?? 0),
				age: 0,
				maxAge: .28,
				maxR: 5 + Math.min(7, (e.radius ?? 1.5) * 2)
			});
		} else if (e.kind === "snow" || e.kind === "slough") {
			let o = Math.min(a, this.getModeTargetPx("snow") * 1.06), s = e.kind === "slough" ? 3 : 1, c = 1 + Math.max(0, (i - 150) / 360), l = e.kind === "slough" ? Math.min(7.5, e.mass * 1.15 * c) : Math.min(.95, e.mass * .18 * c);
			for (let e = Math.max(0, n - s); e <= Math.min(this.binsCount - 1, n + s); e++) {
				let t = 1 - Math.abs(e - n) / (s + 1);
				this.snowBins[e] = Math.min(o, (this.snowBins[e] ?? 0) + l * t);
			}
			if (e.kind === "slough" && this.particles.length < 240) for (let e = 0; e < 4; e++) this.particles.push({
				x: t + (Math.random() - .5) * 14,
				y: r - (this.snowBins[n] ?? 6),
				vx: (Math.random() - .5) * 90,
				vy: -35 - Math.random() * 55,
				r: 1.4 + Math.random() * 1.4,
				age: 0,
				maxAge: .45,
				kind: "snow",
				rot: 0,
				rotSpeed: 0,
				iceBlue: !1
			});
		} else if (e.kind === "hail" || e.kind === "shard") {
			let i = Math.min(a, this.getModeTargetPx("ice") * 1.06);
			this.iceBins[n] = Math.min(i, (this.iceBins[n] ?? 0) + Math.min(2.6, e.mass * .55)), this.iceStones.length < 72 && (e.kind === "hail" || Math.random() < .35) && this.iceStones.push({
				x: t,
				y: Math.max(12, r - (this.iceBins[n] ?? 4) - 2),
				r: Math.max(1.8, Math.min(4.6, e.radius ?? 2.4)),
				rot: Math.random() * Math.PI * 2
			}), e.velocityY > 180 && Math.random() < .25 && this.addCrackAt(t, Math.max(14, r - Math.min(i * .65, this.iceBins[n] ?? 6)));
		} else if (e.kind === "leaf") {
			let o = Math.min(a, this.getModeTargetPx("leaves") * 1.06), s = Math.max(.55, e.mass * .95);
			for (let e = Math.max(0, n - 2); e <= Math.min(this.binsCount - 1, n + 2); e++) {
				let t = 1 - Math.abs(e - n) / 3;
				this.leafBins[e] = Math.min(o, (this.leafBins[e] ?? 0) + s * t);
			}
			let c = Math.min(360, Math.round(96 + i * .35));
			if (this.leaves.length < c) {
				let i = this.leafBins[n] ?? 4, a = !!e.isPetal, o = Math.floor(t + (e.colorIdx ?? 0) * 17 + this.leaves.length);
				this.leaves.push({
					x: t,
					y: Math.max(10, r - 4 - Math.random() * Math.max(8, i)),
					vx: 0,
					vy: 0,
					r: Math.max(3.8, Math.min(6.4, (e.radius ?? 3.8) * 1.25)),
					rot: (Math.random() - .5) * 2.2,
					rotSpeed: 0,
					pitch: .25 + Math.random() * .5,
					pitchSpeed: 0,
					species: or(o, a),
					colorIdx: e.colorIdx ?? o % 5,
					isPetal: a,
					settled: !0
				});
			}
		}
		this.emitHud(!1);
	}
	effectiveMode() {
		return this.clearing ? this.clearMode : this.manualOverrideMode ? this.manualOverrideMode : ha(this.condition);
	}
	seedInitialFill(e, t = this.power) {
		let n = this.width, r = this.height, a = Math.min(.72, .36 + t * .085);
		if (e === "snow") {
			this.waterH.fill(0), this.iceBins.fill(0), this.leafBins.fill(0), this.mistDensity.fill(0);
			let e = this.getModeTargetPx("snow"), n = i(64, 4100 + t * 131, 5 / 3);
			for (let t = 0; t < this.binsCount; t++) {
				let r = t / Math.max(1, this.binsCount - 1), i = Math.min(63, Math.floor(r * 64)), o = Math.max(6, e * .14), s = (n[i] ?? 0) * o * .85 + Math.sin(r * Math.PI * 3.1 + .4) * (o * .45) + (1 - Math.abs(r * 2 - 1) * .3) * (o * .7);
				this.snowBins[t] = Math.max(10, Math.min(e * .96, e * a + s));
			}
		} else if (e === "water") {
			this.snowBins.fill(0), this.iceBins.fill(0), this.leafBins.fill(0), this.mistDensity.fill(0);
			let e = this.getModeTargetPx("water"), t = Math.max(14, e * a);
			for (let e = 0; e < this.binsCount; e++) this.waterH[e] = t + Math.sin(e * .28) * 2.2, this.waterV[e] = Math.cos(e * .22) * 5;
		} else if (e === "ice") {
			this.snowBins.fill(0), this.waterH.fill(0), this.leafBins.fill(0), this.mistDensity.fill(0);
			let e = this.getModeTargetPx("ice"), i = Math.max(10, e * a);
			for (let e = 0; e < this.binsCount; e++) this.iceBins[e] = i + Math.sin(e * .45) * Math.max(2.5, i * .08);
			this.iceStones = Array.from({ length: 18 + t * 8 }, () => ({
				x: 24 + Math.random() * Math.max(60, n - 48),
				y: Math.max(12, r - i * (.4 + Math.random() * .6) - 2),
				r: 2.2 + Math.random() * 2.8,
				rot: Math.random() * Math.PI * 2
			})), this.iceCracks = [];
			for (let e = 0; e < 6; e++) this.addCrackAt((e + .5) * (n / 6), Math.max(14, r - i * (.35 + e % 2 * .35)));
		} else if (e === "leaves") {
			this.snowBins.fill(0), this.waterH.fill(0), this.iceBins.fill(0), this.mistDensity.fill(0);
			let e = this.getModeTargetPx("leaves"), i = Math.max(12, e * a);
			for (let e = 0; e < this.binsCount; e++) {
				let t = e / Math.max(1, this.binsCount - 1), n = Math.sin(t * Math.PI * 3.4) * (i * .16);
				this.leafBins[e] = Math.max(8, i + n);
			}
			let o = this.season === "spring", s = Math.min(320, 60 + t * 24 + Math.round(e * .22));
			this.leaves = Array.from({ length: s }, (e, t) => {
				let a = Math.random() * n, s = Math.min(this.binsCount - 1, Math.max(0, Math.floor(a / K))), c = this.leafBins[s] ?? i;
				return {
					x: a,
					y: Math.max(10, r - 4 - Math.random() * Math.max(12, c)),
					vx: 0,
					vy: 0,
					r: 4.2 + Math.random() * 2.8,
					rot: (Math.random() - .5) * 2.6,
					rotSpeed: 0,
					pitch: .2 + Math.random() * .55,
					pitchSpeed: 0,
					species: or(t, o),
					colorIdx: t % 5,
					isPetal: o,
					settled: !0
				};
			});
		} else if (e === "mist") {
			this.leafBins.fill(0);
			for (let e = 0; e < this.binsCount; e++) this.mistDensity[e] = .65 + Math.sin(e * .18) * .25;
		}
	}
	setControlCutouts(e) {
		this.controlCutouts = e.filter((e) => Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.width) && Number.isFinite(e.height) && e.width >= 16 && e.height >= 12).map((e) => ({ ...e }));
	}
	getControlCutouts() {
		return this.controlCutouts;
	}
	triggerDemoFill(e) {
		let t = !this.clearing && this.effectiveMode() === e && this.hasAccumulatedContent();
		if (this.clearing = !1, this.manualOverrideMode = e, this.guideHighlightTimer = 2.6, !t) {
			this.seedInitialFill(e, Math.max(2, this.power)), this.emitHud(!0);
			return;
		}
		let n = this.getModeTargetPx(e), r = Math.max(22, n * .34), i = Math.min(Math.max(36, this.height - 14), n * 1.03);
		if (e === "snow") for (let e = 0; e < this.binsCount; e++) {
			let t = Math.sin(e * .19) * Math.max(3, r * .12);
			this.snowBins[e] = Math.min(i, (this.snowBins[e] ?? 0) + r + t);
		}
		else if (e === "water") for (let e = 0; e < this.binsCount; e++) this.waterH[e] = Math.min(i, (this.waterH[e] ?? 0) + r), this.waterV[e] = (this.waterV[e] ?? 0) + Math.sin(e * .27) * 14;
		else if (e === "ice") {
			for (let e = 0; e < this.binsCount; e++) this.iceBins[e] = Math.min(i, (this.iceBins[e] ?? 0) + r);
			let e = this.height;
			for (let t = 0; t < 4; t++) {
				let t = 24 + Math.random() * Math.max(60, this.width - 48), n = Math.min(this.binsCount - 1, Math.floor(t / K));
				this.addCrackAt(t, Math.max(14, e - (this.iceBins[n] ?? 24) * .65));
			}
		} else if (e === "leaves") {
			let e = this.season === "spring";
			for (let e = 0; e < this.binsCount; e++) this.leafBins[e] = Math.min(i, (this.leafBins[e] ?? 0) + r);
			let t = this.height;
			for (let n = 0; n < 28 && this.leaves.length < 360; n++) {
				let r = Math.random() * this.width, i = Math.min(this.binsCount - 1, Math.floor(r / K)), a = this.leafBins[i] ?? 24;
				this.leaves.push({
					x: r,
					y: Math.max(10, t - 4 - Math.random() * a),
					vx: (Math.random() - .5) * 40,
					vy: 0,
					r: 4.2 + Math.random() * 2.8,
					rot: (Math.random() - .5) * 2.6,
					rotSpeed: 0,
					pitch: .25 + Math.random() * .5,
					pitchSpeed: 0,
					species: or(n + this.leaves.length, e),
					colorIdx: n % 5,
					isPetal: e,
					settled: !0
				});
			}
		} else if (e === "mist") for (let e = 0; e < this.binsCount; e++) this.mistDensity[e] = Math.min(1, (this.mistDensity[e] ?? .45) + .35);
		this.emitHud(!0);
	}
	setPreferredClearingMethod(e, t) {
		let n = e === "dry" ? "snow" : e;
		this.preferredMethods[n] = t, this.emitHud(!0);
	}
	getPreferredClearingMethod(e) {
		let t = e === "dry" ? "snow" : e;
		return this.preferredMethods[t] ?? "auto";
	}
	resolveMethodSpec(e, t) {
		let n = t ? Ei(t) : void 0;
		if (n) return n;
		let r = e === "dry" ? "snow" : e, i = this.preferredMethods[r];
		if (i && i !== "auto") {
			let e = Ei(i);
			if (e && e.mode === r) return e;
		}
		let a = Ti(r);
		return a[this.methodCycleIndex[r] % a.length];
	}
	triggerClear(e) {
		if (this.clearing) return;
		let t = e ? Ei(e) : void 0, n = this.effectiveMode();
		t && (!this.hasAccumulatedContent() || n === "dry") && (n = t.mode), this.hasAccumulatedContent() || (n === "dry" && (n = "snow"), this.seedInitialFill(n, Math.max(2, this.power)));
		let r = n === "dry" ? "snow" : n, i = this.resolveMethodSpec(r, t?.id);
		if (t && t.mode !== r && (this.snowBins.fill(0), this.waterH.fill(0), this.waterV.fill(0), this.iceBins.fill(0), this.leafBins.fill(0), this.mistDensity.fill(0), this.leaves = [], this.iceStones = [], this.iceCracks = [], this.seedInitialFill(i.mode, Math.max(2, this.power))), !t && (this.preferredMethods[r] ?? "auto") === "auto") {
			let e = Ti(r);
			this.methodCycleIndex[r] = (this.methodCycleIndex[r] + 1) % e.length;
		}
		this.clearMode = i.mode, this.activeMethodId = i.id, this.clearStartMaxDepth = Math.max(28, this.getMaxActiveDepthPx(), this.getModeTargetPx(this.clearMode) * .5), this.clearing = !0, this.clearElapsed = 0, this.clearDuration = i.durationSec, this.drainLedsGreen = 0, this.emitHud(!0);
	}
	clearInstantReducedMotion() {
		this.snowBins.fill(0), this.snowU.fill(0), this.waterH.fill(0), this.waterU.fill(0), this.waterV.fill(0), this.iceBins.fill(0), this.leafBins.fill(0), this.leafU.fill(0), this.mistDensity.fill(0), this.iceStones = [], this.iceCracks = [], this.leaves = [], this.particles = [], this.clearing = !1, this.clearStartMaxDepth = 0, this.clearedGlowTimer = 1.6, this.autoClearCooldown = this.autoClear.cooldownSec, this.fullDwellElapsed = 0, this.emitHud(!0);
	}
	onPointerMove(e, t) {
		let n = performance.now(), r = Math.max(.008, Math.min(.08, (n - (this.pointer.lastAt || n)) / 1e3)), i = this.pointer.active ? (e - this.pointer.x) / r : 0, a = this.pointer.active ? (t - this.pointer.y) / r : 0;
		this.pointer.vx = this.pointer.vx * .45 + Math.max(-2200, Math.min(2200, i)) * .55, this.pointer.vy = this.pointer.vy * .45 + Math.max(-2200, Math.min(2200, a)) * .55, this.pointer.speed = Math.hypot(this.pointer.vx, this.pointer.vy), this.pointer.x = e, this.pointer.y = t, this.pointer.active = !0, this.pointer.lastAt = n;
		let o = this.effectiveMode(), s = Math.min(this.binsCount - 1, Math.max(0, Math.floor(e / K)));
		if (o === "water" && (this.waterH[s] ?? 0) > 2 && t >= this.height - (this.waterH[s] ?? 0) - 28) {
			let e = Math.max(-180, Math.min(180, this.pointer.vy * .14));
			this.waterV[s] = (this.waterV[s] ?? 0) + e;
		} else if (o === "snow" && this.pointer.speed > 35 && t >= this.height - Math.max(52, (this.snowBins[s] ?? 0) + 28)) for (let e = Math.max(0, s - 4); e <= Math.min(this.binsCount - 1, s + 4); e++) {
			let t = this.snowBins[e] ?? 0;
			if (t > .5) {
				let n = 1 - Math.abs(e - s) / 5, r = t * .22 * n;
				this.snowBins[e] = Math.max(0, t - r), Math.random() < .35 && this.particles.length < 240 && this.particles.push({
					x: e * K,
					y: this.height - t,
					vx: this.pointer.vx * .28 + (Math.random() - .5) * 80,
					vy: -55 - Math.random() * 65,
					r: 1.5 + Math.random() * 1.8,
					age: 0,
					maxAge: .65,
					kind: "snow",
					rot: 0,
					rotSpeed: 0,
					iceBlue: Math.random() > .5
				});
			}
		}
		else if (o === "leaves" && this.pointer.speed > 35) {
			for (let n = 0; n < this.leaves.length; n++) {
				let r = this.leaves[n];
				Math.hypot(r.x - e, r.y - t) < 56 && (r.settled = !1, r.vx += this.pointer.vx * .25 + (Math.random() - .5) * 70, r.vy -= 65 + Math.random() * 80, r.rotSpeed = (Math.random() - .5) * 9);
			}
			if (t >= this.height - (this.leafBins[s] ?? 0) - 24) for (let e = Math.max(0, s - 3); e <= Math.min(this.binsCount - 1, s + 3); e++) this.leafBins[e] = Math.max(0, (this.leafBins[e] ?? 0) - 1.5);
		}
	}
	onPointerDown(e, t) {
		let n = this.effectiveMode();
		if (n === "ice") {
			let n = Math.min(this.binsCount - 1, Math.max(0, Math.floor(e / K))), r = Math.max(12, Math.max(this.height - (this.iceBins[n] ?? 18) - 8, t));
			this.addCrackAt(e, r);
			for (let t = 0; t < 6; t++) this.particles.length < 240 && this.particles.push({
				x: e,
				y: r,
				vx: (Math.random() - .5) * 140,
				vy: -70 - Math.random() * 90,
				r: 1.8 + Math.random() * 2,
				age: 0,
				maxAge: .7,
				kind: "shard",
				rot: Math.random() * Math.PI,
				rotSpeed: (Math.random() - .5) * 10,
				iceBlue: !0
			});
		} else if (n === "water") {
			let t = Math.min(this.binsCount - 1, Math.max(0, Math.floor(e / K)));
			this.waterV[t] = (this.waterV[t] ?? 0) - 240, t > 1 && (this.waterV[t - 1] = (this.waterV[t - 1] ?? 0) - 140), t + 1 < this.binsCount && (this.waterV[t + 1] = (this.waterV[t + 1] ?? 0) - 140), this.splashes.push({
				x: e,
				y: this.height - (this.waterH[t] ?? 0),
				age: 0,
				maxAge: .35,
				maxR: 16
			});
		}
	}
	onPointerLeave() {
		this.pointer.active = !1;
	}
	addCrackAt(e, t) {
		this.iceCracks.length > 22 && this.iceCracks.shift();
		let n = [], r = 4 + Math.floor(Math.random() * 3);
		for (let e = 0; e < r; e++) {
			let t = e / r * Math.PI * 2 + (Math.random() - .5) * .4, i = 10 + Math.random() * 18;
			n.push([
				0,
				0,
				Math.cos(t) * i,
				Math.sin(t) * i * .48
			]);
		}
		this.iceCracks.push({
			x: e,
			y: t,
			branches: n,
			alpha: .9
		});
	}
	hasAccumulatedContent() {
		let e = this.effectiveMode();
		if (e === "snow") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.snowBins[t] ?? 0;
			return e / this.binsCount > .8;
		}
		if (e === "water") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.waterH[t] ?? 0;
			return e / this.binsCount > 1.2;
		}
		if (e === "ice") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.iceBins[t] ?? 0;
			return e / this.binsCount > .8 || this.iceStones.length > 0;
		}
		if (e === "leaves") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.leafBins[t] ?? 0;
			return e / this.binsCount > .8 || this.leaves.length > 2;
		}
		if (e === "mist") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.mistDensity[t] ?? 0;
			return e / this.binsCount > .08;
		}
		return !1;
	}
	isIdle() {
		if (this.clearing || this.clearedGlowTimer > 0 || this.guideHighlightTimer > 0 || this.particles.length > 0 || this.splashes.length > 0 || this.iceStones.length > 0 || this.leaves.length > 0) return !1;
		if (!this.hasAccumulatedContent()) return !0;
		let e = Yn(this.motion);
		if (e.active && (Math.abs(e.gx) > .05 || e.gy < .88 || e.shakeG > .12)) return !1;
		for (let e = 0; e < this.binsCount; e++) if (Math.abs(this.waterU[e] ?? 0) > .5 || Math.abs(this.snowU[e] ?? 0) > .5 || Math.abs(this.leafU[e] ?? 0) > .5) return !1;
		return !1;
	}
	formatDepthMeasure(e, t) {
		let n = e * t;
		return n >= 36 ? `${(n / 12).toFixed(1)} ft` : `${n.toFixed(1)}"`;
	}
	getHudState() {
		let e = this.effectiveMode(), t = this.hasAccumulatedContent(), n = this.getTargetDepthPx(), r = this.getCapacityFillPct(), i = this.brand.dryLabel;
		if (e === "snow") {
			let e = 0, t = 0;
			for (let n = 0; n < this.binsCount; n++) {
				let r = this.snowBins[n] ?? 0;
				t += r, r > e && (e = r);
			}
			let n = t / Math.max(1, this.binsCount);
			i = n > .8 ? `Snowpack ${this.formatDepthMeasure(n, .14)} (${r}%)` : "Snow Lane Clear";
		} else if (e === "water") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.waterH[t] ?? 0;
			let t = e / Math.max(1, this.binsCount);
			i = t > 1.2 ? `Standing Water ${this.formatDepthMeasure(t, .11)} (${r}%)` : "Storm Basin Drained";
		} else if (e === "ice") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.iceBins[t] ?? 0;
			let t = e / Math.max(1, this.binsCount);
			i = t > .8 ? `Glaze Ice ${this.formatDepthMeasure(t, .06)} (${r}%)` : "Basin De-Iced";
		} else if (e === "leaves") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.leafBins[t] ?? 0;
			let t = e / Math.max(1, this.binsCount);
			i = this.leaves.length > 2 || t > .8 ? `Leaf Drift ${this.formatDepthMeasure(t, .12)} (${r}%)` : "Basin Swept";
		} else if (e === "mist") {
			let e = 0;
			for (let t = 0; t < this.binsCount; t++) e += this.mistDensity[t] ?? 0;
			i = e / Math.max(1, this.binsCount) > .08 ? "Surface Fog Bank" : "Surface Air Clear";
		}
		let a = this.clearing ? Ei(this.activeMethodId) ?? this.resolveMethodSpec(e) : this.resolveMethodSpec(e), o = this.brand.clearButtonLabels[e] ?? a.buttonLabel, s = "";
		if (this.clearing) {
			let e = this.clearElapsed / Math.max(.1, this.clearDuration), t = e < .18 ? 0 : e < .85 ? 1 : 2;
			s = `${a.shortLabel.toUpperCase()} · ${a.stages[t].toUpperCase()}`;
		}
		return {
			mode: e,
			fillPct: r,
			fillLevel: this.fillLevel,
			targetDepthPx: n,
			depthLabel: i,
			buttonLabel: o,
			clearing: this.clearing,
			stageLabel: s,
			hasContent: t,
			activeMethodId: a.id,
			activeMethodName: a.name,
			activeMethodModel: a.modelName,
			activeMethodCategory: a.category
		};
	}
	emitHud(e = !1) {
		if (!this.hudCallback) return;
		let t = this.getHudState(), n = `${t.mode}|${t.fillPct}|${t.fillLevel}|${t.targetDepthPx}|${t.clearing}|${t.stageLabel}|${t.hasContent}|${t.buttonLabel}|${t.activeMethodId}`;
		(e || n !== this.lastHudKey) && (this.lastHudKey = n, this.hudCallback(t));
	}
	step(e) {
		if (!this.enabled) return;
		this.clearedGlowTimer > 0 && (this.clearedGlowTimer = Math.max(0, this.clearedGlowTimer - e)), this.drainLedsGreen > 0 && (this.drainLedsGreen = Math.max(0, this.drainLedsGreen - e)), this.autoClearCooldown > 0 && (this.autoClearCooldown = Math.max(0, this.autoClearCooldown - e)), this.guideHighlightTimer > 0 && (this.guideHighlightTimer = Math.max(0, this.guideHighlightTimer - e));
		let t = this.effectiveMode(), n = Math.max(36, this.height - 14), r = Math.min(n, this.getModeTargetPx("snow") * 1.03), i = Math.min(n, this.getModeTargetPx("water") * 1.03), a = Math.min(n, this.getModeTargetPx("ice") * 1.03), o = Math.min(n, this.getModeTargetPx("leaves") * 1.03), s = .92, c = Math.max(1, this.getTargetDepthPx() / 150);
		if (!this.clearing && !this.manualOverrideMode) {
			if (t === "snow") {
				let t = e * (.65 + this.power * .72) * Math.sqrt(c), n = 0, i = 0;
				for (let e = 0; e < this.binsCount; e++) {
					let a = this.snowBins[e] ?? 0;
					if (n += a, a < r) {
						let n = t * (.65 + .35 * Math.sin(e * .7 + performance.now() * .002)), o = Math.min(r, a + n);
						i += Math.max(0, o - a), this.snowBins[e] = o;
					}
				}
				if (i > .001) {
					let e = ne(D(this.tempF));
					this.snowDensityKgM3 = (this.snowDensityKgM3 * n + e * i) / Math.max(.1, n + i);
				}
			} else if (t === "water") {
				let t = e * (1.8 + this.power * 1.45) * Math.sqrt(c);
				for (let e = 0; e < this.binsCount; e++) (this.waterH[e] ?? 0) < i && (this.waterH[e] = Math.min(i, (this.waterH[e] ?? 0) + t));
				if (Math.random() < e * (4 + this.power * 4)) {
					let e = Math.floor(Math.random() * this.binsCount), t = 35 + this.power * 16;
					this.waterV[e] = (this.waterV[e] ?? 0) - t, e > 0 && (this.waterV[e - 1] = (this.waterV[e - 1] ?? 0) + t * .5), e + 1 < this.binsCount && (this.waterV[e + 1] = (this.waterV[e + 1] ?? 0) + t * .5), this.splashes.length < 32 && this.splashes.push({
						x: e * K,
						y: this.height - (this.waterH[e] ?? 0),
						age: 0,
						maxAge: .28,
						maxR: 7 + this.power * 1.5
					});
				}
			} else if (t === "ice") {
				this.iceThicknessMm = L(this.iceThicknessMm, D(this.tempF), 0, this.snowDensityKgM3, this.windMph, e);
				let t = e * (.42 + this.power * .42) * Math.sqrt(c);
				for (let e = 0; e < this.binsCount; e++) (this.iceBins[e] ?? 0) < a && (this.iceBins[e] = Math.min(a, (this.iceBins[e] ?? 0) + t));
			} else if (t === "leaves") {
				let t = e * (.85 + this.power * .68) * Math.sqrt(c);
				for (let e = 0; e < this.binsCount; e++) (this.leafBins[e] ?? 0) < o && (this.leafBins[e] = Math.min(o, (this.leafBins[e] ?? 0) + t * (.7 + .3 * Math.sin(e * .25))));
				let n = Math.min(340, Math.round(48 + this.power * 18 + o * .35));
				if (this.leaves.length < n && Math.random() < e * (4 + this.power * 3.5)) {
					let e = this.season === "spring", t = this.leaves.length + Math.floor(performance.now());
					this.leaves.push({
						x: -10,
						y: Math.random() * Math.max(40, this.height * .55),
						vx: 90 + this.power * 40,
						vy: 35 + Math.random() * 40,
						r: 4.2 + Math.random() * 2.8,
						rot: Math.random() * Math.PI * 2,
						rotSpeed: (Math.random() - .5) * 6,
						pitch: .25 + Math.random() * .5,
						pitchSpeed: (Math.random() - .5) * 7,
						species: or(t, e),
						colorIdx: Math.floor(Math.random() * 5),
						isPetal: e,
						settled: !1
					});
				}
			} else if (t === "mist") {
				let t = e * (.045 + this.power * .025);
				for (let e = 0; e < this.binsCount; e++) {
					let n = this.mistDensity[e] ?? 0;
					n < s && (this.mistDensity[e] = Math.min(s, n + t * (.75 + .25 * Math.sin(e * .2))));
				}
			} else if (t === "dry") {
				let t = D(this.tempF), n = he(t, this.humidityPct, this.windMph, t > 12 ? 320 : 60).dryingRatePerSec * e * 14;
				if (n > 0) for (let e = 0; e < this.binsCount; e++) (this.waterH[e] ?? 0) > 0 && (this.waterH[e] = Math.max(0, (this.waterH[e] ?? 0) - n));
				if (t > 0) {
					let n = t * e * .45;
					for (let e = 0; e < this.binsCount; e++) (this.snowBins[e] ?? 0) > 0 && (this.snowBins[e] = Math.max(0, (this.snowBins[e] ?? 0) - n)), (this.iceBins[e] ?? 0) > 0 && (this.iceBins[e] = Math.max(0, (this.iceBins[e] ?? 0) - n * .65));
				}
			}
		}
		let l = Yn(this.motion), u = l.active ? this.motion : null, d = l.gx, f = l.gy, p = l.ix, m = l.iy, h = l.gAngle, g = D(this.tempF), _ = l.active ? Math.tan(Math.max(-1.25, Math.min(1.25, h))) * K * .72 + p * 3.8 : 0, v = this.binsCount, y = ke({
			material: "snow",
			tempC: g,
			rhPct: this.humidityPct,
			lwc: this.snowLwc,
			densityKgM3: this.snowDensityKgM3,
			crustStrength: g < -1 && this.snowLwc > .01 ? .45 : .12,
			wetness: Math.min(1, this.snowLwc * 8)
		}), b = e / 4, x = .46 * K / Math.max(.002, b), S = K * Math.max(.28, y.muStatic * 1.45 + Math.min(.45, this.snowLwc * 1.2));
		this.snowU[v - 1] = 0;
		for (let e = 0; e < 4; e++) {
			for (let e = 0; e < v - 1; e++) {
				let t = this.snowBins[e] ?? 0, n = this.snowBins[e + 1] ?? 0;
				if (.5 * (t + n) <= .15) {
					this.snowU[e] = 0;
					continue;
				}
				let r = this.snowU[e] ?? 0, i = -Math.max(.08, Math.abs(f)) * ((n - t) / K) * .42, a = (l.active ? d + p * 1.15 : 0) + i, o = Ae(a, f, 0, y, Math.sign(r));
				if (o === 0 && Math.abs(r) < 4) this.snowU[e] = 0;
				else {
					let t = (r + o * 135 * b) * Math.exp(-b * (2 + y.muKinetic * 2.4));
					r !== 0 && t * r < 0 && Math.abs(a) <= y.muStatic * Math.max(0, f) + y.cohesionAccelMs2 / 9.80665 && (t = 0), this.snowU[e] = Math.max(-x, Math.min(x, t));
				}
			}
			for (let e = 0; e < v - 1; e++) {
				let t = this.snowU[e] ?? 0;
				if (Math.abs(t) < .001) continue;
				let r = this.snowBins[e] ?? 0, i = this.snowBins[e + 1] ?? 0, a = (t >= 0 ? r : i) * t * b / K, o = a > 0 ? Math.min(a, r * .48, Math.max(0, n - i)) : -Math.min(-a, i * .48, Math.max(0, n - r));
				this.snowBins[e] = Math.max(0, r - o), this.snowBins[e + 1] = Math.max(0, i + o);
			}
		}
		let C = ke({
			material: "leaves",
			tempC: g,
			rhPct: this.humidityPct,
			wetness: this.humidityPct >= 80 ? .72 : .14
		}), w = e * .5, T = .45 * K / Math.max(.003, w);
		this.leafU[v - 1] = 0;
		for (let e = 0; e < 2; e++) {
			for (let e = 0; e < v - 1; e++) {
				let t = this.leafBins[e] ?? 0, n = this.leafBins[e + 1] ?? 0;
				if (.5 * (t + n) <= .15) {
					this.leafU[e] = 0;
					continue;
				}
				let r = this.leafU[e] ?? 0, i = -Math.max(.08, Math.abs(f)) * ((n - t) / K) * .35, a = Ae((l.active ? d + p * 1.1 : 0) + i, f, 0, C, Math.sign(r));
				if (a === 0 && Math.abs(r) < 4) this.leafU[e] = 0;
				else {
					let t = (r + a * 70 * w) * Math.exp(-w * 3);
					this.leafU[e] = Math.max(-T, Math.min(T, t));
				}
			}
			for (let e = 0; e < v - 1; e++) {
				let t = this.leafU[e] ?? 0;
				if (Math.abs(t) < .001) continue;
				let r = this.leafBins[e] ?? 0, i = this.leafBins[e + 1] ?? 0, a = (t >= 0 ? r : i) * t * w / K, o = a > 0 ? Math.min(a, r * .45, Math.max(0, n - i)) : -Math.min(-a, i * .45, Math.max(0, n - r));
				this.leafBins[e] = Math.max(0, r - o), this.leafBins[e + 1] = Math.max(0, i + o);
			}
		}
		if (l.active && this.leaves.length > 0) {
			let t = Math.abs(Ae(d, f, p, C, 0));
			if (t > .25) for (let n = 0; n < this.leaves.length; n++) {
				let r = this.leaves[n];
				r.settled && Math.random() < e * Math.min(6, 1.5 + t * .9) && (r.settled = !1, r.vx = d * 120 + p * 180 + (Math.random() - .5) * 40, r.vy = f * 40 - 15, r.rotSpeed = (Math.random() - .5) * 6);
			}
		}
		if (l.active && this.iceStones.length > 0) {
			let t = ke({
				material: "ice",
				tempC: g,
				rhPct: this.humidityPct,
				wetness: this.humidityPct >= 82 ? .35 : .08
			});
			for (let n = 0; n < this.iceStones.length; n++) {
				let r = this.iceStones[n], i = r.vx ?? 0, a = Ae(d, f, p, t, Math.sign(i));
				if (a === 0 && Math.abs(i) < 3) r.vx = 0;
				else {
					let t = Math.max(-360, Math.min(360, (i + a * 70 * e) * Math.exp(-e * 1.4)));
					r.vx = t, r.x += t * e, r.rot += t / Math.max(4, r.r) * e * .5, r.x < 6 ? (r.x = 6, r.vx = Math.abs(t) * .25) : r.x > this.width - 6 && (r.x = this.width - 6, r.vx = -Math.abs(t) * .25);
				}
			}
		}
		let E = Math.abs(p) > .1 ? p : 0;
		if (l.active && Math.abs(d + E * .6) > .06) {
			let t = (d + E * .6) * Math.min(.45, e * 6.5);
			for (let n = 0; n < 2; n++) for (let n = 0; n < v - 1; n++) {
				let r = this.mistDensity[n] ?? 0, i = this.mistDensity[n + 1] ?? 0;
				if (r <= 0 && i <= 0) continue;
				let a = (r - i + t * .8) * Math.min(.32, e * 4.5), o = a > 0 ? Math.min(a, r * .4, 1 - i) : -Math.min(-a, i * .4, 1 - r);
				this.mistDensity[n] = Math.max(0, Math.min(1, r - o)), this.mistDensity[n + 1] = Math.max(0, Math.min(1, i + o));
			}
		}
		let O = ke({
			material: "water",
			tempC: g,
			rhPct: this.humidityPct
		}).viscosityPas / .0012, ee = typeof performance < "u" ? performance.now() : 0, k = e / 3, A = .46 * K / Math.max(.002, k), j = Math.max(45, Math.max(.1, f) * 760), M = (d + p * 1.15) * 760;
		this.waterU[v - 1] = 0;
		for (let e = 0; e < 3; e++) {
			for (let e = 0; e < v - 1; e++) {
				let t = this.waterH[e] ?? 0, n = this.waterH[e + 1] ?? 0, r = .5 * (t + n);
				if (r <= .05) {
					this.waterU[e] = 0;
					continue;
				}
				let i = -j * ((n - t) / K), a = l.active && Math.abs(m) > .15 ? Math.sin(e * .35 + ee * .015) * m * 55 : 0, o = Math.exp(-k * (1.2 + O * (1 + 8 / Math.max(2.5, r)))), s = ((this.waterU[e] ?? 0) + (i + M + a) * k) * o;
				this.waterU[e] = Math.max(-A, Math.min(A, s));
			}
			for (let e = 0; e < v - 1; e++) {
				let t = this.waterU[e] ?? 0;
				if (Math.abs(t) < 1e-4) continue;
				let r = this.waterH[e] ?? 0, i = this.waterH[e + 1] ?? 0, a = (t >= 0 ? r : i) * t * k / K, o = a > 0 ? Math.min(a, r * .48, Math.max(0, n - i)) : -Math.min(-a, i * .48, Math.max(0, n - r));
				this.waterH[e] = Math.max(0, r - o), this.waterH[e + 1] = Math.max(0, i + o);
			}
		}
		if (u && !this.clearing) {
			let n = l.shakeG;
			if (f < -.25) {
				let n = Math.min(.45, e * Math.abs(f) * 1.4);
				for (let e = 0; e < this.binsCount; e += 3) if (t === "snow" && (this.snowBins[e] ?? 0) > 2 && this.particles.length < 280) {
					let t = this.snowBins[e], r = Math.min(t, Math.max(.4, t * n));
					this.snowBins[e] = t - r, this.particles.push({
						x: e * K,
						y: this.height - t * .5,
						vx: d * 140 + (Math.random() - .5) * 40,
						vy: f * 140 - 15,
						r: 1.6 + Math.random() * 1.8,
						age: 0,
						maxAge: .9,
						kind: "snow",
						rot: 0,
						rotSpeed: 0,
						iceBlue: Math.random() > .5
					});
				} else if (t === "water" && (this.waterH[e] ?? 0) > 2 && this.particles.length < 280) {
					let t = this.waterH[e], r = Math.min(t, Math.max(.4, t * n));
					this.waterH[e] = t - r, this.particles.push({
						x: e * K,
						y: this.height - t * .6,
						vx: d * 150 + (Math.random() - .5) * 45,
						vy: f * 150 - 20,
						r: 1.5 + Math.random() * 1.3,
						age: 0,
						maxAge: .75,
						kind: "spray",
						rot: 0,
						rotSpeed: 0,
						iceBlue: !0
					});
				}
				if (t === "leaves") for (let e = 0; e < this.leaves.length; e++) {
					let t = this.leaves[e];
					t.settled && (t.settled = !1, t.vx = d * 160 + (Math.random() - .5) * 60, t.vy = f * 140, t.rotSpeed = (Math.random() - .5) * 8);
				}
			}
			if (n > .65 || Math.abs(p) > .55) {
				if (t === "snow" && Math.random() < Math.min(.85, n * .7) && this.particles.length < 280) {
					let e = Math.floor(Math.random() * this.binsCount), t = this.snowBins[e] ?? 0;
					t > 4 && (this.snowBins[e] = Math.max(0, t - .65), this.particles.push({
						x: e * K,
						y: this.height - t,
						vx: d * 140 + p * 220 + (Math.random() - .5) * 90,
						vy: f * -55 - Math.random() * 85 - n * 40,
						r: 1.5 + Math.random() * 2.1,
						age: 0,
						maxAge: .75,
						kind: "snow",
						rot: 0,
						rotSpeed: 0,
						iceBlue: Math.random() > .55
					}));
				} else if (t === "water" && n > .75 && this.particles.length < 280) {
					let e = Math.floor(Math.random() * this.binsCount), t = this.waterH[e] ?? 0;
					t > 4 && this.particles.push({
						x: e * K,
						y: this.height - t,
						vx: d * 120 + p * 190 + (Math.random() - .5) * 110,
						vy: -75 - n * 65 - Math.random() * 55,
						r: 1.4 + Math.random() * 1.4,
						age: 0,
						maxAge: .55,
						kind: "bubble",
						rot: 0,
						rotSpeed: 0,
						iceBlue: !0
					});
				} else if (t === "ice" && n > 1.2 && Math.random() < e * 3.5) {
					let e = 24 + Math.random() * Math.max(40, this.width - 48), t = Math.min(this.binsCount - 1, Math.floor(e / K)), n = this.iceBins[t] ?? 0;
					n > 3 && this.addCrackAt(e, Math.max(14, this.height - n * .65));
				} else if (t === "leaves" && n > .55) for (let t = 0; t < this.leaves.length; t++) {
					let r = this.leaves[t];
					r.settled && Math.random() < e * 2.4 && (r.settled = !1, r.vx = d * 220 + p * 340 + (Math.random() - .5) * 90, r.vy = -50 - n * 75 - Math.random() * 45, r.rotSpeed = (Math.random() - .5) * 10, r.pitchSpeed = (Math.random() - .5) * 11);
				}
			}
		}
		if (this.controlCutouts.length > 0 && !this.clearing && (t === "snow" || t === "leaves")) {
			let i = t === "snow" ? this.snowBins : this.leafBins, a = Math.min(n, (t === "snow" ? r : o) * 1.04 + 6), s = (e) => {
				let t = (e + .5) * K;
				for (let n of this.controlCutouts) if (t >= n.x - 1 && t <= n.x + n.width + 1) {
					let t = this.height - (i[e] ?? 0);
					if (t < n.y + n.height - 2 && t > n.y - 16) return !0;
				}
				return !1;
			};
			for (let t of this.controlCutouts) {
				let n = Math.max(2, Math.min(this.binsCount - 3, Math.floor(t.x / K))), r = Math.max(n, Math.min(this.binsCount - 3, Math.ceil((t.x + t.width) / K))), o = Math.max(6, this.height - (t.y + t.height * .65)), c = 0;
				for (let t = n; t <= r; t++) {
					let n = i[t] ?? 0;
					if (n > o) {
						let r = (n - o) * Math.min(.12, e * 1.1);
						c += r, i[t] = n - r * .25;
					}
				}
				if (c > .04) {
					let e = Math.min(.65, c * .045);
					for (let t = 1; t <= 4; t++) {
						let o = (5 - t) / 10, c = n - t, l = r + t;
						c >= 0 && !s(c) && (i[c] ?? 0) < a && (i[c] = Math.min(a, (i[c] ?? 0) + e * o)), l < this.binsCount && !s(l) && (i[l] ?? 0) < a && (i[l] = Math.min(a, (i[l] ?? 0) + e * o));
					}
				}
			}
		}
		if (!this.clearing) {
			let t = 0;
			for (let e = 0; e < this.binsCount; e++) t += this.snowBins[e] ?? 0;
			let r = t / Math.max(1, this.binsCount);
			if (r > 6) {
				this.snowLwc = g > 0 ? Math.min(.12, this.snowLwc + e * .008 * Math.min(1, g / 8)) : Math.max(0, this.snowLwc - e * .012);
				let t = I({
					depthPx: r,
					densityKgM3: this.snowDensityKgM3,
					tempC: g,
					lwc: this.snowLwc,
					windMph: this.windMph,
					dt: e,
					timeAcceleration: 120
				});
				if (this.snowDensityKgM3 = t.nextDensityKgM3, t.compactionRatio < .999999) for (let e = 0; e < this.binsCount; e++) this.snowBins[e] = Math.min(n, (this.snowBins[e] ?? 0) * t.compactionRatio);
			} else this.snowDensityKgM3 = 105, this.snowLwc = 0;
			for (let e = 0; e < 3; e++) for (let e = 0; e < this.binsCount - 1; e++) {
				let t = this.snowBins[e] ?? 0, r = this.snowBins[e + 1] ?? 0;
				if (t <= 0 && r <= 0) continue;
				let i = t - r + _, a = S;
				if (Math.abs(i) > a) {
					let o = (Math.abs(i) - a) * .42;
					if (i > 0) {
						let i = Math.min(o, t * .48, Math.max(0, n - r));
						this.snowBins[e] = Math.max(0, t - i), this.snowBins[e + 1] = Math.min(n, r + i);
					} else {
						let i = Math.min(o, r * .48, Math.max(0, n - t));
						this.snowBins[e + 1] = Math.max(0, r - i), this.snowBins[e] = Math.min(n, t + i);
					}
				}
			}
		}
		for (let t = this.leaves.length - 1; t >= 0; t--) {
			let n = this.leaves[t];
			if (!n.settled) {
				n.vy += (f + m) * 150 * e, n.vx += (Math.sin(ee * .004 + t) * 28 + (d + p) * 150) * e, n.x += n.vx * e, n.y += n.vy * e, n.rot += n.rotSpeed * e, n.pitch += (n.pitchSpeed || 3.4) * e;
				let r = Math.min(this.binsCount - 1, Math.max(0, Math.floor(n.x / K))), i = this.leafBins[r] ?? 0, a = Math.max(12, this.height - Math.max(6, i * (.35 + Math.random() * .65)));
				if (n.y >= a && n.vy > 0 && f >= -.1) {
					if (n.x > this.width + 20 || n.x < -30 || this.clearing && this.clearMode === "leaves") {
						this.leaves.splice(t, 1);
						continue;
					}
					n.y = a, n.vx = 0, n.vy = 0, n.rotSpeed = 0, n.pitchSpeed = 0, n.settled = !0;
				} else (n.x > this.width + 60 || n.x < -60 || n.y < -40) && this.leaves.splice(t, 1);
			}
		}
		this.clearing ? (this.clearElapsed += e, this.stepClearingAnimation(e), this.clearElapsed >= this.clearDuration && (this.clearMode === "snow" ? (this.snowBins.fill(0), this.snowU.fill(0)) : this.clearMode === "water" ? (this.waterH.fill(0), this.waterU.fill(0), this.waterV.fill(0)) : this.clearMode === "ice" ? (this.iceBins.fill(0), this.iceStones = [], this.iceCracks = []) : this.clearMode === "leaves" ? (this.leafBins.fill(0), this.leafU.fill(0), this.leaves = []) : this.clearMode === "mist" && this.mistDensity.fill(0), this.clearing = !1, this.manualOverrideMode = null, this.clearedGlowTimer = 2, this.autoClearCooldown = this.autoClear.cooldownSec, this.fullDwellElapsed = 0, this.clearMode === "water" && (this.drainLedsGreen = 3), this.emitHud(!0))) : this.autoClear.enabled && this.autoClearCooldown <= 0 && this.hasAccumulatedContent() ? this.getCapacityFillPct() >= this.autoClear.fullThresholdPct ? (this.fullDwellElapsed += e, this.fullDwellElapsed >= this.autoClear.fullDwellSec && (this.fullDwellElapsed = 0, this.reducedMotion ? this.clearInstantReducedMotion() : this.triggerClear())) : this.fullDwellElapsed = Math.max(0, this.fullDwellElapsed - e) : this.fullDwellElapsed = 0;
		for (let t = this.particles.length - 1; t >= 0; t--) {
			let n = this.particles[t];
			if (n.age += e, n.age >= n.maxAge) this.particles.splice(t, 1);
			else {
				if (n.kind === "steam") n.vx -= d * 18 * e, n.vy -= f * 18 * e, n.vx *= .98, n.r += e * 7;
				else if (n.kind === "bubble") n.vx = -d * 26, n.vy = -f * 26;
				else {
					let t = n.kind === "salt" ? 420 : 310;
					n.vx += ((d + p) * t + this.windMph * .4) * e, n.vy += (f + m) * t * e;
				}
				n.x += n.vx * e, n.y += n.vy * e, n.rot += n.rotSpeed * e, n.kind === "shard" && n.y > this.height - 2 && (n.y = this.height - 2, n.vy = -Math.abs(n.vy) * .35);
			}
		}
		for (let t = this.splashes.length - 1; t >= 0; t--) {
			let n = this.splashes[t];
			n.age += e, n.age >= n.maxAge && this.splashes.splice(t, 1);
		}
		this.emitHud(!1);
	}
	getRigX(e, t) {
		return -180 + Math.min(1, Math.max(0, (this.clearElapsed - e) / (t - e))) * (this.width + 380);
	}
	stepClearingAnimation(e) {
		let t = this.clearElapsed, n = Math.max(.5, this.clearDuration), r = n * .12, i = n * .88, a = this.width, o = this.height, s = this.activeMethodId;
		if (this.clearMode === "snow") {
			if (s === "snow_hydronic_melt" || s === "snow_solar_thaw" || s === "snow_chinook_foehn") {
				let t = e * Math.max(38, this.clearStartMaxDepth * .42);
				for (let e = 0; e < this.binsCount; e++) this.snowBins[e] = Math.max(0, (this.snowBins[e] ?? 0) - t);
				if (Math.random() < .72 && this.particles.length < 260) {
					let e = Math.random() * a;
					this.particles.push({
						x: e,
						y: o - Math.min(o * .6, this.clearStartMaxDepth * .4),
						vx: s === "snow_chinook_foehn" ? 130 + Math.random() * 90 : (Math.random() - .5) * 24,
						vy: s === "snow_chinook_foehn" ? -(20 + Math.random() * 35) : -(32 + Math.random() * 28),
						r: s === "snow_chinook_foehn" ? 1.8 + Math.random() * 2 : 4 + Math.random() * 4,
						age: 0,
						maxAge: .9,
						kind: s === "snow_chinook_foehn" ? "snow" : "steam",
						rot: 0,
						rotSpeed: 0,
						iceBlue: s === "snow_chinook_foehn"
					});
				}
				return;
			}
			if (t >= .15 && t <= r && Math.random() < .45 && this.particles.length < 260 && this.particles.push({
				x: 18,
				y: o - 62,
				vx: 15 + Math.random() * 20,
				vy: -38 - Math.random() * 18,
				r: 3.5 + Math.random() * 2.5,
				age: 0,
				maxAge: .9,
				kind: "steam",
				rot: 0,
				rotSpeed: 0,
				iceBlue: !1
			}), t >= r && t <= i) {
				let e = this.getRigX(r, i), t = e + 128, n = Math.min(this.binsCount - 1, Math.floor(t / K)), c = Math.max(0, n - 6), l = 0;
				for (let e = 0; e <= c; e++) this.snowBins[e] = 0;
				for (let e = c; e <= n; e++) {
					let t = this.snowBins[e] ?? 0;
					t > .2 && (l += t, this.snowBins[e] = 0);
				}
				let u = s === "snow_trecan_melter", d = s === "snow_oshkosh_h_blower";
				if (!u && !d) for (let e = 1; e <= 4; e++) {
					let t = n + e;
					if (t < this.binsCount && l > .5) {
						let n = Math.min(Math.max(48, o - 12), this.getModeTargetPx("snow") * 1.12);
						this.snowBins[t] = Math.min(n, (this.snowBins[t] ?? 0) + .045 / e * l);
					}
				}
				let f = d ? 9 : l > 1 ? 6 : 2;
				if (t > 0 && t < a + 40) {
					let e = Math.max(24, Math.min(o * .65, l * .45));
					for (let n = 0; n < f; n++) this.particles.length < 320 && this.particles.push({
						x: t - Math.random() * 12,
						y: u ? o - 24 : d ? o - 62 : o - 10 - Math.random() * e,
						vx: d ? 155 + Math.random() * 140 : u ? (Math.random() - .5) * 40 : 95 + Math.random() * 125,
						vy: d ? -(185 + Math.random() * 140) : u ? -(45 + Math.random() * 40) : -(95 + Math.random() * 135 + Math.min(90, l * .65)),
						r: u ? 4.5 + Math.random() * 3.5 : 1.6 + Math.random() * 2.5,
						age: 0,
						maxAge: u ? 1 : .85 + Math.random() * .45,
						kind: u ? "steam" : "snow",
						rot: 0,
						rotSpeed: 0,
						iceBlue: Math.random() > .45
					});
				}
				let p = e - 10;
				!u && p > 0 && p < a && Math.random() < .85 && this.particles.length < 320 && this.particles.push({
					x: p,
					y: o - 16,
					vx: -(40 + Math.random() * 75),
					vy: -(35 + Math.random() * 45),
					r: 1.1 + Math.random() * 1.1,
					age: 0,
					maxAge: .55,
					kind: "salt",
					rot: 0,
					rotSpeed: 0,
					iceBlue: !1
				});
			}
		} else if (this.clearMode === "water") {
			let n = s === "water_whirlpool_sink" ? [.3 * this.binsCount, .72 * this.binsCount] : s === "water_floodgate_sluice" ? [.95 * this.binsCount] : [
				.22 * this.binsCount,
				.5 * this.binsCount,
				.78 * this.binsCount
			], a = this.getRigX(r, i), c = s === "water_vactor_2100i" || s === "water_freightliner_vaccon" || s === "water_squeegee_tractor" || s === "water_aqua_dam";
			if (t >= .35 && t < .75 && !c) for (let e of n) Math.random() < .45 && this.particles.length < 220 && this.particles.push({
				x: e * K + (Math.random() - .5) * 14,
				y: o - 4,
				vx: (Math.random() - .5) * 16,
				vy: -30,
				r: 1.4 + Math.random() * 1.2,
				age: 0,
				maxAge: .45,
				kind: "bubble",
				rot: 0,
				rotSpeed: 0,
				iceBlue: !0
			});
			if (t >= r) {
				let r = e * Math.max(26, Math.max(40, this.clearStartMaxDepth) / 2.65 * 1.3), i = Math.min(this.binsCount - 1, Math.max(0, Math.floor((a + 128) / K)));
				for (let a = 0; a < this.binsCount; a++) {
					let o, s;
					if (c) {
						let e = Math.abs(a - i);
						o = a <= i ? 1.45 : .4 + Math.exp(-e / 12) * 1.2, s = e < 6;
					} else {
						let e = 9999;
						for (let t of n) {
							let n = Math.abs(a - t);
							n < e && (e = n);
						}
						o = .65 + Math.exp(-e / 16) * 1.45, s = e < 5;
					}
					this.waterH[a] = Math.max(0, (this.waterH[a] ?? 0) - r * o), s && (this.waterH[a] ?? 0) > 1.5 && (this.waterV[a] = (this.waterV[a] ?? 0) + Math.sin(t * 28 + a) * 42 * e);
				}
			}
		} else if (this.clearMode === "ice") {
			let c = this.getRigX(r, i), l = c + 118, u = s === "ice_brine_sprinklers" || s === "ice_solar_melt", d = e * Math.max(46, this.clearStartMaxDepth * (u ? .48 : 1.55)), f = u ? this.binsCount - 1 : Math.min(this.binsCount - 1, Math.max(0, Math.floor(l / K)));
			for (let e = 0; e <= f; e++) (this.iceBins[e] ?? 0) > 0 && (this.iceBins[e] = Math.max(0, (this.iceBins[e] ?? 0) - d));
			for (let t = this.iceStones.length - 1; t >= 0; t--) if (u ? Math.random() < e * 2.4 : this.iceStones[t].x <= l) {
				let e = this.iceStones.splice(t, 1)[0];
				this.particles.length < 260 && this.particles.push({
					x: e.x,
					y: e.y,
					vx: (Math.random() - .2) * 120,
					vy: -(80 + Math.random() * 110),
					r: e.r,
					age: 0,
					maxAge: .75,
					kind: "shard",
					rot: e.rot,
					rotSpeed: 8,
					iceBlue: !0
				});
			}
			!u && l > 0 && l < a && Math.random() < .3 && this.addCrackAt(l + 14, o - 8);
			let p = u ? Math.random() * a : c + 54;
			p > 0 && p < a && Math.random() < .75 && this.particles.length < 280 && this.particles.push({
				x: p + (Math.random() - .5) * 26,
				y: o - 6,
				vx: -20 + Math.random() * 40,
				vy: -(38 + Math.random() * 42),
				r: 4 + Math.random() * 4,
				age: 0,
				maxAge: 1.05,
				kind: "steam",
				rot: 0,
				rotSpeed: 0,
				iceBlue: !1
			}), t > n * .78 && (this.iceCracks = []);
		} else if (this.clearMode === "leaves" || this.clearMode === "mist") {
			let n = this.getRigX(r, i), c = s === "leaves_dust_devil", l = s === "leaves_crosswind_gust", u = this.clearMode === "mist" && s !== "mist_freightliner_fan";
			for (let e = 0; e < this.leaves.length; e++) {
				let r = this.leaves[e];
				if (c) {
					let i = n + 75;
					Math.abs(r.x - i) < 130 && (r.settled = !1, r.vx = Math.cos(t * 12 + e) * 165, r.vy = -(120 + Math.random() * 110), r.rotSpeed = (Math.random() - .5) * 18, r.pitchSpeed = 14);
				} else (l || r.x >= n - 24 && r.x <= n + 280) && (r.settled = !1, r.vx = (l ? 320 : 230) + Math.random() * 150, r.vy = -(75 + Math.sin(r.x * .08) * 65 + Math.random() * 60), r.rotSpeed = (Math.random() - .5) * 14, r.pitchSpeed = (Math.random() - .5) * 12);
			}
			s === "leaves_compost_hearth" && n + 60 > 0 && n + 60 < a && Math.random() < .7 && this.particles.push({
				x: n + 70 + (Math.random() - .5) * 28,
				y: o - 10,
				vx: (Math.random() - .5) * 40,
				vy: -(60 + Math.random() * 65),
				r: 1.6 + Math.random() * 1.4,
				age: 0,
				maxAge: .7,
				kind: "salt",
				rot: 0,
				rotSpeed: 0,
				iceBlue: !1
			});
			let d = l || u ? this.binsCount - 1 : Math.min(this.binsCount - 1, Math.max(0, Math.floor((n + 165) / K))), f = e * Math.max(92, this.clearStartMaxDepth * (l ? .52 : 1.9));
			for (let t = 0; t <= d; t++) this.mistDensity[t] = Math.max(0, (this.mistDensity[t] ?? 0) - e * (u ? .75 : 2.5)), this.leafBins[t] = Math.max(0, (this.leafBins[t] ?? 0) - f);
		}
	}
	render(e, t) {
		this.lastIsDark = t;
		let n = this.width, r = this.height;
		if (e.clearRect(0, 0, n, r), !this.enabled) return;
		let i = this.effectiveMode();
		if (e.fillStyle = t ? "rgba(15, 28, 21, 0.7)" : "rgba(20, 36, 26, 0.25)", e.fillRect(0, r - 3, n, 3), i === "water" && (!this.clearing || this.activeMethodId === "water_vortex_drains" || this.activeMethodId === "water_whirlpool_sink") || this.drainLedsGreen > 0) {
			let t = [
				.22 * n,
				.5 * n,
				.78 * n
			], i = this.clearing && this.clearMode === "water" ? Math.min(1, Math.max(0, (this.clearElapsed - .25) / .45)) * (this.clearElapsed > 3.85 ? Math.max(0, 1 - (this.clearElapsed - 3.85) / .5) : 1) : 0;
			for (let n of t) {
				e.fillStyle = i > .1 ? "rgba(245, 158, 11, 0.35)" : "rgba(15, 23, 42, 0.65)", e.fillRect(n - 24, r - 6, 48, 6);
				for (let t = -20; t <= 18; t += 8) e.fillStyle = "#475569", e.fillRect(n + t, r - 5 + i * 2, 5, 3 - i * 1.4);
				e.beginPath(), e.arc(n + 28, r - 4, 2, 0, Math.PI * 2), e.fillStyle = this.drainLedsGreen > 0 ? "#10b981" : i > .1 ? "#f59e0b" : "#64748b", e.fill();
			}
		}
		if (i === "snow" || this.clearing) {
			let n = !1;
			for (let e = 0; e < this.binsCount; e++) if ((this.snowBins[e] ?? 0) > .35) {
				n = !0;
				break;
			}
			n && this.renderSnowpack(e, t);
		}
		i === "water" && this.renderWaterPool(e, t), i === "ice" && this.renderIceSheet(e, t), (i === "leaves" || this.leaves.length > 0 || this.clearing) && this.renderLeaves(e, t), i === "mist" && this.renderMistBank(e, t), this.controlCutouts.length > 0 && this.carveAndWrapControlCutouts(e, t, i), this.renderLevelGuide(e, t), this.clearing && this.renderClearingRig(e);
		for (let t = 0; t < this.particles.length; t++) {
			let n = this.particles[t], r = n.age / n.maxAge, i = Math.max(0, 1 - r);
			n.kind === "snow" ? (e.beginPath(), e.arc(n.x, n.y, n.r, 0, Math.PI * 2), e.fillStyle = n.iceBlue ? `rgba(224,242,254,${(i * .92).toFixed(3)})` : `rgba(255,255,255,${(i * .95).toFixed(3)})`, e.fill()) : n.kind === "salt" ? (e.fillStyle = `rgba(253,224,71,${(i * .9).toFixed(3)})`, e.fillRect(n.x, n.y, n.r * 1.4, n.r * 1.4)) : n.kind === "shard" ? (e.save(), e.translate(n.x, n.y), e.rotate(n.rot), e.fillStyle = `rgba(186,230,253,${(i * .9).toFixed(3)})`, e.fillRect(-n.r * .6, -n.r * .4, n.r * 1.2, n.r * .8), e.restore()) : n.kind === "steam" ? (e.beginPath(), e.arc(n.x, n.y, n.r, 0, Math.PI * 2), e.fillStyle = `rgba(241,245,249,${(i * .34).toFixed(3)})`, e.fill()) : n.kind === "bubble" && (e.beginPath(), e.arc(n.x, n.y, n.r, 0, Math.PI * 2), e.strokeStyle = `rgba(224,242,254,${(i * .8).toFixed(3)})`, e.lineWidth = .9, e.stroke());
		}
		for (let t = 0; t < this.splashes.length; t++) {
			let n = this.splashes[t], r = n.age / n.maxAge, i = 2 + r * n.maxR;
			e.beginPath(), e.ellipse(n.x, n.y, i, i * .28, 0, 0, Math.PI * 2), e.strokeStyle = `rgba(224,242,254,${((1 - r) * .65).toFixed(3)})`, e.lineWidth = 1, e.stroke();
		}
		if (this.clearedGlowTimer > 0) {
			let t = Math.min(.28, this.clearedGlowTimer * .16), i = e.createLinearGradient(0, r - 18, 0, r);
			i.addColorStop(0, "rgba(212,167,70,0)"), i.addColorStop(1, `rgba(212,167,70,${t.toFixed(3)})`), e.fillStyle = i, e.fillRect(0, r - 18, n, 18);
		}
	}
	renderLevelGuide(e, t) {
		if (this.clearing || !this.showLevelGuide && this.guideHighlightTimer <= 0) return;
		let n = this.getTargetDepthPx(), r = Math.round(this.height - n) + .5;
		if (r < 14 || r > this.height - 16) return;
		let i = Math.min(1, this.guideHighlightTimer / 1.5), a = this.showLevelGuide ? Math.max(.24, i * .72) : i * .72;
		if (a <= .02) return;
		let o = this.brand.accentColor || "#38bdf8";
		e.save(), e.globalAlpha = a, e.strokeStyle = t ? "rgba(226, 232, 240, 0.75)" : "rgba(15, 23, 42, 0.55)", e.lineWidth = 1, e.setLineDash([6, 6]), e.beginPath(), e.moveTo(0, r), e.lineTo(this.width, r), e.stroke(), e.setLineDash([]);
		let s = `${this.effectiveMode() === "water" ? "DRAIN" : this.effectiveMode() === "ice" ? "DE-ICE" : this.effectiveMode() === "leaves" ? "SWEEP" : "PLOW"} LINE ${this.fillLevel.toUpperCase()} (${Math.round(n)}PX)`;
		e.font = "700 9px ui-monospace, SFMono-Regular, Menlo, monospace";
		let c = e.measureText(s).width + 14, l = Math.max(8, this.width - c - 12), u = Math.max(4, r - 16 - 3);
		e.fillStyle = t ? "rgba(15, 23, 42, 0.86)" : "rgba(248, 250, 252, 0.9)", e.strokeStyle = o, e.lineWidth = 1, e.beginPath(), e.roundRect?.(l, u, c, 16, 8), e.roundRect || e.rect(l, u, c, 16), e.fill(), e.stroke(), e.fillStyle = t ? "#f8fafc" : "#0f172a", e.textBaseline = "middle", e.fillText(s, l + 7, u + 8 + .5), e.restore();
	}
	renderSnowpack(e, t) {
		let n = this.height, r = 0, i = [];
		for (let e = 0; e < this.binsCount; e++) {
			let t = this.snowBins[e] ?? 0;
			t > r && (r = t), i.push({
				x: Math.min(this.width, e * K),
				y: n - t
			});
		}
		i.push({
			x: this.width,
			y: n - (this.snowBins[this.binsCount - 1] ?? 0)
		}), e.beginPath(), e.moveTo(0, n), e.lineTo(i[0].x, i[0].y);
		for (let t = 0; t < i.length - 1; t++) {
			let n = i[t], r = i[t + 1];
			e.quadraticCurveTo(n.x, n.y, (n.x + r.x) * .5, (n.y + r.y) * .5);
		}
		e.lineTo(this.width, i[i.length - 1].y), e.lineTo(this.width, n), e.closePath();
		let a = e.createLinearGradient(0, n - Math.max(48, r), 0, n);
		a.addColorStop(0, "#ffffff"), a.addColorStop(.55, "#e8f3ff"), a.addColorStop(1, t ? "#b8cee6" : "#cfe2f7"), e.fillStyle = a, e.fill(), e.beginPath(), e.moveTo(0, n);
		for (let t = 0; t < i.length; t++) {
			let r = i[t], a = n - r.y;
			e.lineTo(r.x, n - a * .46);
		}
		e.lineTo(this.width, n), e.closePath(), e.fillStyle = t ? "rgba(147, 197, 253, 0.24)" : "rgba(125, 211, 252, 0.22)", e.fill(), e.beginPath(), e.moveTo(i[0].x, i[0].y);
		for (let t = 0; t < i.length - 1; t++) {
			let n = i[t], r = i[t + 1];
			e.quadraticCurveTo(n.x, n.y, (n.x + r.x) * .5, (n.y + r.y) * .5);
		}
		e.strokeStyle = "rgba(255,255,255,0.95)", e.lineWidth = 1.4, e.stroke();
	}
	renderWaterPool(e, t) {
		let n = this.width, r = this.height, i = 0;
		for (let e = 0; e < this.binsCount; e++) (this.waterH[e] ?? 0) > i && (i = this.waterH[e] ?? 0);
		if (i < .8) return;
		e.beginPath(), e.moveTo(0, r);
		for (let t = 0; t < this.binsCount; t++) {
			let n = t * K, i = r - (this.waterH[t] ?? 0);
			e.lineTo(n, i);
		}
		e.lineTo(n, r - (this.waterH[this.binsCount - 1] ?? 0)), e.lineTo(n, r), e.closePath();
		let a = e.createLinearGradient(0, r - i, 0, r);
		a.addColorStop(0, t ? "rgba(56, 189, 248, 0.42)" : "rgba(14, 165, 233, 0.36)"), a.addColorStop(.65, t ? "rgba(14, 116, 144, 0.58)" : "rgba(2, 132, 199, 0.50)"), a.addColorStop(1, t ? "rgba(8, 47, 73, 0.72)" : "rgba(12, 74, 110, 0.62)"), e.fillStyle = a, e.fill(), e.beginPath();
		for (let t = 0; t < this.binsCount; t++) {
			let n = t * K, i = r - (this.waterH[t] ?? 0);
			t === 0 ? e.moveTo(n, i) : e.lineTo(n, i);
		}
		if (e.strokeStyle = "rgba(224, 242, 254, 0.82)", e.lineWidth = 1.4, e.stroke(), this.clearing && this.clearMode === "water" && (this.activeMethodId === "water_vortex_drains" || this.activeMethodId === "water_whirlpool_sink") && this.clearElapsed >= .7 && this.clearElapsed <= 3.9) {
			let t = [
				.22 * n,
				.5 * n,
				.78 * n
			];
			for (let n of t) {
				let t = Math.min(this.binsCount - 1, Math.floor(n / K)), i = this.waterH[t] ?? 0;
				if (i < 2) continue;
				let a = r - i;
				e.strokeStyle = "rgba(255,255,255,0.72)", e.lineWidth = 1.2, e.beginPath(), e.ellipse(n, a + 2, 18, 4, 0, 0, Math.PI * 2), e.stroke(), e.beginPath(), e.moveTo(n - 11, a + 3), e.quadraticCurveTo(n - 3, a + i * .5, n - 2, r - 3), e.moveTo(n + 11, a + 3), e.quadraticCurveTo(n + 3, a + i * .5, n + 2, r - 3), e.strokeStyle = "rgba(224, 242, 254, 0.55)", e.stroke();
			}
		}
	}
	renderIceSheet(e, t) {
		let n = this.height, r = 0;
		for (let e = 0; e < this.binsCount; e++) (this.iceBins[e] ?? 0) > r && (r = this.iceBins[e] ?? 0);
		if (r < .5 && this.iceStones.length === 0) return;
		e.beginPath(), e.moveTo(0, n);
		for (let t = 0; t < this.binsCount; t++) e.lineTo(t * K, n - (this.iceBins[t] ?? 0));
		e.lineTo(this.width, n - (this.iceBins[this.binsCount - 1] ?? 0)), e.lineTo(this.width, n), e.closePath();
		let i = e.createLinearGradient(0, n - Math.max(24, r), 0, n);
		i.addColorStop(0, t ? "rgba(224,242,254,0.72)" : "rgba(240,249,255,0.82)"), i.addColorStop(1, t ? "rgba(125,211,252,0.48)" : "rgba(147,197,253,0.58)"), e.fillStyle = i, e.fill(), e.strokeStyle = "rgba(255,255,255,0.88)", e.lineWidth = .9;
		for (let t of this.iceCracks) for (let [n, r, i, a] of t.branches) e.beginPath(), e.moveTo(t.x + n, t.y + r), e.lineTo(t.x + i, t.y + a), e.stroke();
		for (let t of this.iceStones) e.beginPath(), e.arc(t.x, t.y, t.r, 0, Math.PI * 2), e.fillStyle = "rgba(224,242,254,0.86)", e.fill(), e.strokeStyle = "rgba(255,255,255,0.9)", e.lineWidth = .7, e.stroke();
	}
	renderLeaves(e, t) {
		let n = this.season === "spring", r = performance.now() * .001;
		fr(e, this.leafBins, this.width, this.height, K, n, t, r);
		for (let n of this.leaves) n.settled || dr(e, n.x, n.y, {
			species: n.species,
			paletteIdx: n.colorIdx,
			size: n.r * 1.15,
			rot: n.rot,
			pitch: n.pitch,
			alpha: .96,
			isDark: t,
			shadow: !0
		});
	}
	renderMistBank(e, t) {
		let n = this.height, r = Math.max(36, this.getModeTargetPx("mist") * .78);
		for (let i = 0; i < this.binsCount; i += 5) {
			let a = this.mistDensity[i] ?? 0;
			if (a < .05) continue;
			let o = i * K, s = Math.min(r * .9, (34 + r * .45) * a), c = n - Math.min(r * .48, 14 + r * .25), l = e.createRadialGradient(o, c, 2, o, c, s);
			l.addColorStop(0, t ? `rgba(203,213,225,${(a * .34).toFixed(3)})` : `rgba(241,245,249,${(a * .44).toFixed(3)})`), l.addColorStop(1, "rgba(226,232,240,0)"), e.fillStyle = l, e.beginPath(), e.arc(o, c, s, 0, Math.PI * 2), e.fill();
		}
	}
	renderClearingRig(e) {
		let t = this.clearElapsed, n = Math.max(.5, this.clearDuration), r = n * .12, i = n * .88, { primaryColor: a, accentColor: o, fleetLabel: s } = this.brand, c = 1 + Math.min(.55, this.clearStartMaxDepth / 520), l = t < r ? -180 + t / Math.max(.1, r) * 20 : this.getRigX(r, i);
		ua({
			ctx: e,
			methodId: this.activeMethodId,
			width: this.width,
			height: this.height,
			elapsed: t,
			duration: n,
			rigX: l,
			rigScale: c,
			startMaxDepth: this.clearStartMaxDepth,
			primaryColor: a,
			accentColor: o,
			fleetLabel: s,
			isDark: this.lastIsDark
		});
	}
	traceRoundedRect(e, t, n, r, i, a) {
		let o = Math.max(0, Math.min(a, r * .5, i * .5));
		e.beginPath(), e.roundRect ? e.roundRect(t, n, r, i, o) : (e.moveTo(t + o, n), e.lineTo(t + r - o, n), e.quadraticCurveTo(t + r, n, t + r, n + o), e.lineTo(t + r, n + i - o), e.quadraticCurveTo(t + r, n + i, t + r - o, n + i), e.lineTo(t + o, n + i), e.quadraticCurveTo(t, n + i, t, n + i - o), e.lineTo(t, n + o), e.quadraticCurveTo(t, n, t + o, n), e.closePath());
	}
	carveAndWrapControlCutouts(e, t, n) {
		if (n === "dry") return;
		let r = this.height, i = n === "snow" ? this.snowBins : n === "water" ? this.waterH : n === "ice" ? this.iceBins : n === "leaves" ? this.leafBins : null;
		for (let a of this.controlCutouts) {
			let o = 0;
			if (i) {
				let e = Math.max(0, Math.floor((a.x - 4) / K)), t = Math.min(this.binsCount - 1, Math.ceil((a.x + a.width + 4) / K));
				for (let n = e; n <= t; n++) {
					let e = i[n] ?? 0;
					e > o && (o = e);
				}
			} else {
				let e = Math.max(0, Math.floor(a.x / K)), t = Math.min(this.binsCount - 1, Math.ceil((a.x + a.width) / K)), n = 0;
				for (let r = e; r <= t; r++) n = Math.max(n, this.mistDensity[r] ?? 0);
				o = n * Math.max(36, this.getModeTargetPx("mist") * .78);
			}
			let s = r - o;
			if (s >= a.y + a.height - 2) continue;
			let c = 1.5, l = a.x + c, u = a.y + c, d = Math.max(8, a.width - c * 2), f = Math.max(8, a.height - c * 2), p = Math.max(2, a.borderRadius - 1), m = Math.max(0, Math.min(1, (a.y + a.height - s) / Math.max(12, a.height))), h = !0, g = !0;
			for (let e of this.controlCutouts) e !== a && e.y < a.y + a.height && e.y + e.height > a.y && (e.x + e.width <= a.x + 2 && a.x - (e.x + e.width) < 16 && (h = !1), e.x >= a.x + a.width - 2 && e.x - (a.x + a.width) < 16 && (g = !1));
			if (e.save(), e.globalCompositeOperation = "destination-out", this.traceRoundedRect(e, l, u, d, f, p), e.fillStyle = "rgba(0,0,0,0.94)", e.fill(), e.restore(), e.save(), n === "snow") {
				let n = Math.min(4.5, 2 + m * 2.5);
				e.beginPath(), e.moveTo(a.x + Math.min(12, p), a.y + a.height - .5), e.lineTo(a.x + a.width - Math.min(12, p), a.y + a.height - .5), e.quadraticCurveTo(a.x + a.width, a.y + a.height - .5, a.x + a.width + (g ? 2.5 : 0), a.y + a.height + n), e.quadraticCurveTo(a.x + a.width * .5, a.y + a.height + n * 1.15, a.x - (h ? 2.5 : 0), a.y + a.height + n), e.quadraticCurveTo(a.x, a.y + a.height - .5, a.x + Math.min(12, p), a.y + a.height - .5), e.closePath(), e.fillStyle = t ? "rgba(226, 232, 240, 0.72)" : "rgba(219, 234, 254, 0.8)", e.fill(), m > .3 && (this.traceRoundedRect(e, a.x - .5, a.y - .5, a.width + 1, a.height + 1, Math.max(2, a.borderRadius)), e.strokeStyle = `rgba(224, 242, 254, ${(.32 + m * .38).toFixed(2)})`, e.lineWidth = 1.4, e.stroke());
			} else if (n === "water") {
				let t = Math.max(a.y + 2, s);
				e.strokeStyle = "rgba(224, 242, 254, 0.78)", e.lineWidth = 1.4, e.beginPath(), e.moveTo(a.x - 4, t), e.quadraticCurveTo(a.x + 2, t - 2.5, a.x + 6, t + 1), e.moveTo(a.x + a.width - 6, t + 1), e.quadraticCurveTo(a.x + a.width - 2, t - 2.5, a.x + a.width + 4, t), e.stroke();
			} else n === "ice" ? (this.traceRoundedRect(e, a.x - .5, a.y - .5, a.width + 1, a.height + 1, Math.max(2, a.borderRadius)), e.strokeStyle = t ? "rgba(186, 230, 253, 0.78)" : "rgba(125, 211, 252, 0.85)", e.lineWidth = 1.8, e.stroke()) : n === "leaves" && (e.fillStyle = t ? "rgba(180, 83, 9, 0.78)" : "rgba(217, 119, 6, 0.72)", e.beginPath(), e.ellipse(a.x + 5, a.y + a.height - 1, 7, 3, -.3, 0, Math.PI * 2), e.ellipse(a.x + a.width - 5, a.y + a.height - 1, 7, 3, .3, 0, Math.PI * 2), e.fill());
			e.restore();
		}
	}
}, _a = [
	"off",
	"notify",
	"auto-patch",
	"auto-minor",
	"auto-major",
	"auto-latest",
	"pinned"
], va = [
	"manual",
	"poll",
	"webhook",
	"both"
], ya = [
	"main",
	"stable",
	"beta",
	"custom"
], ba = {
	enabled: !0,
	mode: "auto-latest",
	trigger: "both",
	channel: "main",
	branch: "main",
	pollIntervalMinutes: 10,
	pinnedRef: "",
	allowPrerelease: !1,
	requireVerifiedChecksum: !0,
	autoRollback: !0,
	maintenanceWindow: {
		enabled: !1,
		startHourUtc: 2,
		endHourUtc: 6,
		daysOfWeek: [
			0,
			1,
			2,
			3,
			4,
			5,
			6
		]
	},
	holidayDisplay: "ephemeral",
	repo: "sworrl/weather-fx"
};
function xa(e) {
	if (!e) return null;
	let t = e.trim().replace(/^v/i, ""), n = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/.exec(t);
	return n ? {
		major: Number(n[1]),
		minor: Number(n[2]),
		patch: Number(n[3]),
		prerelease: n[4] ?? ""
	} : null;
}
function Sa(e, t) {
	let n = xa(e), r = xa(t);
	return !n || !r ? e.localeCompare(t) : n.major === r.major ? n.minor === r.minor ? n.patch === r.patch ? !n.prerelease && r.prerelease ? 1 : n.prerelease && !r.prerelease ? -1 : n.prerelease.localeCompare(r.prerelease) : n.patch > r.patch ? 1 : -1 : n.minor > r.minor ? 1 : -1 : n.major > r.major ? 1 : -1;
}
function Ca(e, t) {
	let n = xa(e), r = xa(t);
	if (!n || !r) return e === t ? "none" : "patch";
	let i = Sa(t, e);
	return i === 0 ? "none" : i < 0 ? "downgrade" : r.major > n.major ? "major" : r.minor > n.minor ? "minor" : "patch";
}
function wa(e) {
	let t = e ?? {}, n = _a.includes(t.mode) ? t.mode : ba.mode, r = va.includes(t.trigger) ? t.trigger : ba.trigger, i = ya.includes(t.channel) ? t.channel : ba.channel, a = Number(t.pollIntervalMinutes ?? ba.pollIntervalMinutes), o = Number.isFinite(a) ? Math.max(1, Math.min(10080, Math.round(a))) : ba.pollIntervalMinutes, s = t.maintenanceWindow ?? ba.maintenanceWindow, c = Number(s.startHourUtc ?? 2), l = Number(s.endHourUtc ?? 6), u = Number.isFinite(c) ? (Math.round(c) % 24 + 24) % 24 : 2, d = Number.isFinite(l) ? (Math.round(l) % 24 + 24) % 24 : 6, f = Array.isArray(s.daysOfWeek) ? s.daysOfWeek : [
		0,
		1,
		2,
		3,
		4,
		5,
		6
	], p = /* @__PURE__ */ new Set();
	for (let e of f) {
		let t = Number(e);
		Number.isInteger(t) && t >= 0 && t <= 6 && p.add(t);
	}
	let m = Nt(t.holidayDisplay) ? t.holidayDisplay : ba.holidayDisplay, h = (t.branch ?? ba.branch).trim() || "main", g = (t.repo ?? ba.repo).trim() || "sworrl/weather-fx", _ = typeof t.manifestUrl == "string" ? t.manifestUrl.trim() : "", v = typeof t.notifyWebhookUrl == "string" ? t.notifyWebhookUrl.trim() : "";
	return {
		enabled: typeof t.enabled == "boolean" ? t.enabled : ba.enabled,
		mode: n,
		trigger: r,
		channel: i,
		branch: h,
		pollIntervalMinutes: o,
		pinnedRef: (t.pinnedRef ?? "").trim(),
		allowPrerelease: typeof t.allowPrerelease == "boolean" ? t.allowPrerelease : ba.allowPrerelease,
		requireVerifiedChecksum: typeof t.requireVerifiedChecksum == "boolean" ? t.requireVerifiedChecksum : ba.requireVerifiedChecksum,
		autoRollback: typeof t.autoRollback == "boolean" ? t.autoRollback : ba.autoRollback,
		maintenanceWindow: {
			enabled: !!s.enabled,
			startHourUtc: u,
			endHourUtc: d,
			daysOfWeek: p.size > 0 ? Array.from(p).sort((e, t) => e - t) : [
				0,
				1,
				2,
				3,
				4,
				5,
				6
			]
		},
		holidayDisplay: m,
		repo: g,
		..._ ? { manifestUrl: _ } : {},
		...v ? { notifyWebhookUrl: v } : {}
	};
}
function Ta(e, t = /* @__PURE__ */ new Date()) {
	if (!e.enabled) return !0;
	let n = t.getUTCDay();
	if (!e.daysOfWeek.includes(n)) return !1;
	let r = t.getUTCHours();
	return e.startHourUtc === e.endHourUtc ? !0 : e.startHourUtc < e.endHourUtc ? r >= e.startHourUtc && r < e.endHourUtc : r >= e.startHourUtc || r < e.endHourUtc;
}
function Ea(e, t) {
	return t === "manual" ? !0 : !e.enabled || e.mode === "off" ? !1 : e.trigger === "both" || e.trigger === t;
}
function Da(e, t, n, r = /* @__PURE__ */ new Date()) {
	let i = wa(e), a = Ca(t.version, n.version), o = !!(t.commitSha && n.commitSha) && t.commitSha.toLowerCase() === n.commitSha.toLowerCase();
	if (i.mode === "pinned") {
		let e = i.pinnedRef.toLowerCase();
		if (!e) return {
			hasUpdate: !1,
			shouldNotify: !1,
			shouldApply: !1,
			bump: "none",
			reason: "pinned mode selected without a target ref"
		};
		let s = n.commitSha && n.commitSha.toLowerCase().startsWith(e) || n.tagName && n.tagName.toLowerCase() === e || n.version.toLowerCase() === e;
		if (t.commitSha && t.commitSha.toLowerCase().startsWith(e) || t.version.toLowerCase() === e || o) return {
			hasUpdate: !1,
			shouldNotify: !1,
			shouldApply: !1,
			bump: "none",
			reason: "installed build already matches pinned ref"
		};
		if (!s) return {
			hasUpdate: !1,
			shouldNotify: !1,
			shouldApply: !1,
			bump: "none",
			reason: "remote candidate does not match pinned ref"
		};
		if (!i.enabled) return {
			hasUpdate: !0,
			shouldNotify: !0,
			shouldApply: !1,
			bump: a,
			reason: "auto-update disabled while pinned ref differs"
		};
		let c = Ta(i.maintenanceWindow, r);
		return {
			hasUpdate: !0,
			shouldNotify: !0,
			shouldApply: c,
			bump: a,
			reason: c ? "applying pinned ref" : "deferred outside maintenance window"
		};
	}
	if ((n.prerelease || xa(n.version)?.prerelease) && !i.allowPrerelease && i.channel !== "beta") return {
		hasUpdate: !1,
		shouldNotify: !1,
		shouldApply: !1,
		bump: "none",
		reason: "prerelease ignored by policy"
	};
	if (o || (!n.commitSha || n.commitSha === t.commitSha) && a === "none") return {
		hasUpdate: !1,
		shouldNotify: !1,
		shouldApply: !1,
		bump: "none",
		reason: "already up to date"
	};
	if (!i.enabled || i.mode === "off") return {
		hasUpdate: !0,
		shouldNotify: !1,
		shouldApply: !1,
		bump: a,
		reason: "updates disabled by policy"
	};
	if (i.mode === "notify") return {
		hasUpdate: !0,
		shouldNotify: !0,
		shouldApply: !1,
		bump: a,
		reason: "notify-only policy"
	};
	if (!Ta(i.maintenanceWindow, r)) return {
		hasUpdate: !0,
		shouldNotify: !0,
		shouldApply: !1,
		bump: a,
		reason: "deferred outside maintenance window"
	};
	if (i.mode === "auto-latest") return {
		hasUpdate: !0,
		shouldNotify: !0,
		shouldApply: !0,
		bump: a,
		reason: `auto-latest applying commit ${n.commitSha.slice(0, 7) || n.version}`
	};
	if (a === "downgrade" || a === "none") return {
		hasUpdate: !1,
		shouldNotify: !1,
		shouldApply: !1,
		bump: a,
		reason: "remote semver is not newer than installed"
	};
	let s = i.mode === "auto-patch" && a === "patch" || i.mode === "auto-minor" && (a === "patch" || a === "minor") || i.mode === "auto-major" && (a === "patch" || a === "minor" || a === "major");
	return {
		hasUpdate: !0,
		shouldNotify: !0,
		shouldApply: s,
		bump: a,
		reason: s ? `${i.mode} allows ${a} update` : `${a} update exceeds ${i.mode} policy`
	};
}
// src/core/attributionRegistry.ts
var Oa = "__FT_ATTRIBUTION_REGISTRY__", ka = "data-ft-attribution-host", Aa = /* @__PURE__ */ new WeakMap(), ja = "__ft_attr_upd_v3_", Ma = 6e5;
function Na(e) {
	return String(e).replace(/[&<>"]/g, (e) => {
		switch (e) {
			case "&": return "&amp;";
			case "<": return "&lt;";
			case ">": return "&gt;";
			case "\"": return "&quot;";
			default: return e;
		}
	});
}
function Pa(e) {
	if (!e) return null;
	let t = e.trim().replace(/^v/i, ""), n = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(t);
	return n ? {
		major: Number(n[1]),
		minor: Number(n[2]),
		patch: Number(n[3]),
		pre: n[4] ?? ""
	} : null;
}
function Fa(e, t) {
	let n = Pa(e), r = Pa(t);
	return !n || !r ? 0 : n.major === r.major ? n.minor === r.minor ? n.patch === r.patch ? !n.pre && r.pre ? 1 : n.pre && !r.pre ? -1 : n.pre === r.pre ? 0 : n.pre > r.pre ? 1 : -1 : n.patch > r.patch ? 1 : -1 : n.minor > r.minor ? 1 : -1 : n.major > r.major ? 1 : -1;
}
function Ia() {
	if (typeof document > "u") return !0;
	let e = document.documentElement, t = document.body, n = e.getAttribute("data-theme") ?? e.getAttribute("data-color-scheme"), r = t?.getAttribute("data-theme") ?? t?.getAttribute("data-color-scheme");
	if (e.classList.contains("dark") || t?.classList.contains("dark") || n === "dark" || r === "dark") return !0;
	if (e.classList.contains("light") || t?.classList.contains("light") || n === "light" || r === "light") return !1;
	if (typeof window < "u" && typeof window.getComputedStyle == "function") {
		for (let n of [e, t]) {
			if (!n) continue;
			let e = window.getComputedStyle(n).backgroundColor.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?/i);
			if (!e) continue;
			let t = e[4] === void 0 ? 1 : Number(e[4]);
			if (!(!Number.isFinite(t) || t <= .1)) return (.2126 * Number(e[1]) + .7152 * Number(e[2]) + .0722 * Number(e[3])) / 255 < .45;
		}
		if (typeof window.matchMedia == "function") return window.matchMedia("(prefers-color-scheme: dark)").matches;
	}
	return !0;
}
function La() {
	let e = document.querySelectorAll("footer");
	if (e.length > 0) {
		let t = e[e.length - 1];
		if (t instanceof HTMLElement) return t;
	}
	return document.body;
}
function Ra(e) {
	e.setAttribute(ka, "1"), e.style.setProperty("display", "flex", "important"), e.style.setProperty("visibility", "visible", "important"), e.style.setProperty("opacity", "1", "important"), e.style.setProperty("position", "relative", "important"), e.style.setProperty("z-index", "38", "important"), e.style.setProperty("width", "100%", "important"), e.style.setProperty("min-height", "34px", "important"), e.style.setProperty("margin", "8px 0 0 0", "important"), e.style.setProperty("padding", "6px 12px 10px 12px", "important"), e.style.setProperty("box-sizing", "border-box", "important"), e.style.setProperty("justify-content", "center", "important"), e.style.setProperty("align-items", "center", "important"), e.style.setProperty("pointer-events", "auto", "important"), e.style.setProperty("transform", "none", "important"), e.style.setProperty("clip-path", "none", "important"), e.style.setProperty("overflow", "visible", "important");
}
function za(e, t, n) {
	let r = [...e].sort((e, t) => e.order - t.order || e.name.localeCompare(t.name));
	if (r.length === 0) return "";
	let i = t ? "dark" : "light", a = t ? "rgba(9, 14, 22, 0.90)" : "rgba(248, 250, 252, 0.95)", o = t ? "#e2e8f0" : "#0f172a", s = t ? "#94a3b8" : "#475569", c = t ? "rgba(148, 163, 184, 0.12)" : "rgba(15, 23, 42, 0.06)", l = t ? "rgba(148, 163, 184, 0.24)" : "rgba(15, 23, 42, 0.14)", u = t ? "#cbd5e1" : "#334155", d = t ? "rgba(16, 185, 129, 0.16)" : "rgba(5, 150, 105, 0.12)", f = t ? "rgba(52, 211, 153, 0.44)" : "rgba(5, 150, 105, 0.36)", p = t ? "#6ee7b7" : "#047857", m = t ? "rgba(251, 191, 36, 0.14)" : "rgba(217, 119, 6, 0.12)", h = t ? "rgba(251, 191, 36, 0.34)" : "rgba(217, 119, 6, 0.32)", g = t ? "#fde68a" : "#92400e", _ = r[0], v = r[r.length - 1], y = r.length === 1, b = t ? _.borderDark : _.borderLight, x = t ? v.borderDark : v.borderLight, S = [];
	for (let e of r) S.includes(e.licenseLabel) || S.push(e.licenseLabel);
	let C = S.join(" + "), w = y ? _.repoUrl : "https://github.com/sworrl", T = y ? `Licensed under GNU ${C}` : `${r.map((e) => e.name).join(" + ")} (GNU ${C})`, E = r.map((e) => e.name).join(" and ") + " attribution", D = r.map((e, r) => {
		let a = t ? e.accentDark : e.accentLight, o = r > 0 ? "<span class=\"mingle\" aria-hidden=\"true\">+</span>" : "", s = e.currentVersion ? e.currentVersion.trim().replace(/^v/i, "") : "", c = n?.get(e.id) ?? null, l = c ? c.trim().replace(/^v/i, "") : "", u = !!(s && l && Fa(l, s) > 0), d = s ? `<span class="ver" title="Installed ${Na(e.name)} v${Na(s)}">v${Na(s)}</span>` : "", f = u ? `<a class="upd" href="${Na(e.repoUrl)}/releases" target="_blank" rel="noopener noreferrer" title="Waiting update for ${Na(e.name)}: v${Na(s)} to v${Na(l)}"><span class="upd-dot" aria-hidden="true"></span><span>Update v${Na(l)}</span></a>` : "";
		return o + `<span class="brand-group"><a class="brand" href="${Na(e.brandUrl)}" target="_blank" rel="noopener noreferrer" style="--ft-accent:${a}" title="${Na(e.name)}${s ? ` v${Na(s)}` : ""} (${Na(e.licenseLabel)})">${e.getIconSvg(i)}<span class="name">${Na(e.name)}</span></a>` + d + f + "</span>";
	}).join("");
	return `
    <style>
      :host {
        all: initial;
        display: flex !important;
        width: 100% !important;
        justify-content: center !important;
        align-items: center !important;
      }
      .bar {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 5px 12px;
        border-radius: 9999px;
        border: 1px solid ${b};
        background: ${a};
        color: ${o};
        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-size: 11px;
        line-height: 1.3;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
      }
      .bar--mingled {
        border: 1px solid transparent;
        background:
          linear-gradient(${a}, ${a}) padding-box,
          linear-gradient(90deg, ${b}, ${x}) border-box;
        gap: 8px;
        padding: 5px 13px;
      }
      .brands {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .brand-group {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: ${o};
        text-decoration: none;
        font-weight: 700;
      }
      .brand:hover .name {
        color: var(--ft-accent, ${o});
      }
      .name {
        color: ${o};
        letter-spacing: -0.01em;
        transition: color 0.15s ease;
      }
      .ver {
        display: inline-flex;
        align-items: center;
        padding: 1px 5px;
        border-radius: 9999px;
        border: 1px solid ${l};
        background: ${c};
        color: ${u};
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 9.5px;
        font-weight: 600;
        line-height: 1.2;
      }
      .upd {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 1px 6px;
        border-radius: 9999px;
        border: 1px solid ${f};
        background: ${d};
        color: ${p};
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 9.5px;
        font-weight: 700;
        line-height: 1.2;
        text-decoration: none;
      }
      .upd:hover {
        filter: brightness(1.12);
      }
      .upd-dot {
        width: 5px;
        height: 5px;
        border-radius: 9999px;
        background: currentColor;
        animation: ft-upd-pulse 1.8s ease-in-out infinite;
      }
      @keyframes ft-upd-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }
      .mingle {
        color: ${s};
        opacity: 0.72;
        font-size: 11px;
        font-weight: 700;
        padding: 0 1px;
      }
      .addendum {
        color: ${s};
        font-weight: 500;
        text-decoration: none;
      }
      .addendum:hover {
        color: ${o};
      }
      .sep {
        color: ${s};
        opacity: 0.55;
      }
      .lic {
        display: inline-flex;
        align-items: center;
        padding: 1px 7px;
        border-radius: 9999px;
        border: 1px solid ${h};
        background: ${m};
        color: ${g};
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-decoration: none;
      }
      .lic:hover {
        filter: brightness(1.1);
      }
    </style>
    <div class="bar${y ? "" : " bar--mingled"}" role="contentinfo" aria-label="${Na(E)}">
      <span class="brands">${D}</span>
      <a class="addendum" href="https://falcontechnix.com" target="_blank" rel="noopener noreferrer">by Falcon Technix</a>
      <span class="sep" aria-hidden="true">/</span>
      <a class="lic" href="${Na(w)}" target="_blank" rel="noopener noreferrer" title="${Na(T)}">
        ${Na(C)}
      </a>
    </div>
  `;
}
function Ba(e, t) {
	try {
		if (typeof sessionStorage > "u") return null;
		let n = sessionStorage.getItem(`${ja}${e}_${t}`);
		if (!n) return null;
		let r = JSON.parse(n);
		return !r.ts || Date.now() - r.ts > Ma ? null : typeof r.latestVersion == "string" && r.latestVersion ? r.latestVersion : null;
	} catch {
		return null;
	}
}
function Va(e, t, n) {
	try {
		if (typeof sessionStorage > "u") return;
		sessionStorage.setItem(`${ja}${e}_${t}`, JSON.stringify({
			latestVersion: n,
			ts: Date.now()
		}));
	} catch {}
}
async function Ha(e) {
	if (typeof fetch != "function") return null;
	try {
		let t = typeof AbortController < "u" ? new AbortController() : null, n = t && typeof window < "u" ? window.setTimeout(() => t.abort(), 5e3) : null;
		try {
			let n = await fetch(e, {
				cache: "no-store",
				headers: { Accept: "application/json" },
				...t ? { signal: t.signal } : {}
			});
			if (!n.ok) return null;
			let r = await n.json(), i = typeof r.remoteVersion == "string" ? r.remoteVersion.trim() : "", a = typeof r.version == "string" ? r.version.trim() : "";
			return i && a ? Fa(i, a) >= 0 ? i : a : i || a || null;
		} finally {
			n !== null && typeof window < "u" && window.clearTimeout(n);
		}
	} catch {
		return null;
	}
}
function Ua() {
	let e = globalThis, t = e[Oa];
	if (t && typeof t.register == "function" && t.version >= 3) return t;
	let n = /* @__PURE__ */ new Map();
	if (t && t.entries instanceof Map) {
		for (let [e, r] of t.entries.entries()) n.set(e, {
			entry: r.entry,
			refs: r.refs,
			isDark: r.isDark,
			latestVersion: r.latestVersion ?? null,
			checkedAt: r.checkedAt ?? 0
		});
		t.observer && t.observer.disconnect(), t.timer !== null && typeof window < "u" && window.clearInterval(t.timer);
	}
	let r = (e) => {
		for (let t of n.values()) t.entry.legacyHostAttr && e.setAttribute(t.entry.legacyHostAttr, "1");
	}, i = (e) => {
		document.querySelectorAll(`[data-wfx-attribution-host="1"]:not([${ka}="1"]), [data-frx-attribution-host="1"]:not([${ka}="1"])`).forEach((t) => {
			t !== e && t.parentNode && t.parentNode.removeChild(t);
		}), document.querySelectorAll(`[${ka}="1"]`).forEach((t) => {
			t !== e && t.parentNode && t.parentNode.removeChild(t);
		});
	}, a = () => {
		if (typeof document > "u") return;
		if (n.size === 0) {
			l.observer &&= (l.observer.disconnect(), null), l.timer !== null && (window.clearInterval(l.timer), l.timer = null), i(null), l.host?.parentNode && l.host.parentNode.removeChild(l.host), l.host = null, l.shadow = null;
			return;
		}
		if (!l.host) {
			let e = document.querySelector(`[${ka}="1"]`);
			e && (l.host = e, l.shadow = Aa.get(e) ?? null);
		}
		if (!l.host || !l.shadow) {
			let e = document.createElement("div");
			Ra(e), r(e);
			let t = e.attachShadow({ mode: "closed" });
			Aa.set(e, t), l.host = e, l.shadow = t, La().appendChild(e);
		} else {
			r(l.host);
			let e = La();
			l.host.parentElement === e || e.tagName !== "FOOTER" && document.contains(l.host) || e.appendChild(l.host);
		}
		i(l.host);
		let e = [], t = /* @__PURE__ */ new Map(), a = !1;
		for (let r of n.values()) e.push(r.entry), t.set(r.entry.id, r.latestVersion), r.isDark && (a = !0);
		l.shadow.innerHTML = za(e, a, t);
	}, o = (e) => {
		let t = e.entry;
		if (typeof window > "u" || !t.currentVersion || !t.latestVersionUrl && !t.runtimeManifestUrl) return;
		let r = Date.now();
		if (e.checking || e.checkedAt && r - e.checkedAt < Ma) return;
		let i = Ba(t.id, t.currentVersion);
		if (i !== null) {
			e.latestVersion = i, e.checkedAt = r, Fa(i, t.currentVersion) > 0 && a();
			return;
		}
		e.checking = !0, e.checkedAt = r;
		let o = [];
		t.latestVersionUrl && o.push(Ha(t.latestVersionUrl)), t.runtimeManifestUrl && window.location.protocol.startsWith("http") && o.push(Ha(t.runtimeManifestUrl)), Promise.all(o).then((r) => {
			e.checking = !1;
			let i = e.latestVersion ?? null;
			for (let e of r) e && (!i || Fa(e, i) > 0) && (i = e);
			e.latestVersion = i, t.currentVersion && Va(t.id, t.currentVersion, i), n.has(t.id) && t.currentVersion && i && Fa(i, t.currentVersion) > 0 && a();
		}).catch(() => {
			e.checking = !1;
		});
	}, s = () => {
		if (typeof document > "u" || n.size === 0) return;
		if (i(l.host), !l.host || !document.contains(l.host)) {
			l.host = null, l.shadow = null, a();
			return;
		}
		let e = La();
		l.host.parentElement !== e && e.tagName === "FOOTER" && e.appendChild(l.host);
		let t = window.getComputedStyle(l.host);
		(t.display === "none" || t.visibility === "hidden" || Number.parseFloat(t.opacity || "1") < .85 || l.host.offsetHeight < 16) && Ra(l.host);
		for (let e of n.values()) o(e);
	}, c = () => {
		typeof document < "u" && typeof window < "u" && (!l.observer && document.body && (l.observer = new MutationObserver(() => s()), l.observer.observe(document.body, {
			childList: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: [
				"style",
				"class",
				"hidden"
			]
		})), l.timer === null && (l.timer = window.setInterval(s, 2500)));
	}, l = {
		version: 3,
		entries: n,
		host: null,
		shadow: null,
		observer: null,
		timer: null,
		render: a,
		ensureIntegrity: s,
		register(e, t) {
			let r = n.get(e.id), i;
			r ? (r.entry = e, r.refs += 1, r.isDark = t, r.entry.currentVersion && e.currentVersion && r.entry.currentVersion !== e.currentVersion && (r.checkedAt = 0, r.latestVersion = null), i = r) : (i = {
				entry: e,
				refs: 1,
				isDark: t,
				latestVersion: null,
				checkedAt: 0
			}, n.set(e.id, i)), a(), o(i), c();
			let s = !1;
			return {
				updateTheme(t) {
					if (s) return;
					let r = n.get(e.id);
					r && r.isDark !== t && (r.isDark = t, a());
				},
				unregister() {
					if (s) return;
					s = !0;
					let t = n.get(e.id);
					t && (--t.refs, t.refs <= 0 && (n.delete(e.id), e.legacyHostAttr && l.host && l.host.removeAttribute(e.legacyHostAttr)), a());
				}
			};
		}
	};
	return e[Oa] = l, l;
}
function Wa(e, t = Ia()) {
	return typeof document > "u" || typeof window > "u" ? {
		updateTheme: () => {},
		unregister: () => {}
	} : Ua().register(e, t);
}
// src/core/brandMark.ts
var Ga = "Weather-FX", Ka = "1.14.2", qa = "by Falcon Technix", Ja = "Weather-FX by Falcon Technix", Ya = "https://falcontechnix.com/#weather-fx", Xa = "https://github.com/sworrl/weather-fx", Za = "AGPL-3.0-only";
function Qa(e) {
	switch (e) {
		case "sm": return {
			viewBox: "0 0 24 24",
			px: 20
		};
		case "md": return {
			viewBox: "0 0 48 48",
			px: 40
		};
		case "lg": return {
			viewBox: "0 0 96 96",
			px: 88
		};
	}
}
function $a(e, t = {}) {
	let n = t.theme === "light", r = t.className ? ` class="${t.className.replace(/"/g, "")}"` : "", i = n ? "#0284c7" : "#38bdf8", a = n ? "#0369a1" : "#bae6fd", o = n ? "#d97706" : "#fbbf24", s = n ? "rgba(15,23,42,0.22)" : "rgba(186,230,253,0.26)", c = n ? "#f8fafc" : "#0b131e";
	if (e === "sm") return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"${r}><path d="M4.5 15.5A8 8 0 0 1 18.2 7.2" stroke="${a}" stroke-width="1.8" stroke-linecap="round"/><path d="M5 13.5L13.2 6.2L19.8 8.4L12.6 11.4L17.4 13.2L8.4 17.5Z" fill="${i}" fill-opacity="0.92"/><path d="M18.2 13.6C18.2 13.6 20.5 16.4 20.5 17.9A2.3 2.3 0 1 1 15.9 17.9C15.9 16.4 18.2 13.6 18.2 13.6Z" fill="${o}"/></svg>`;
	if (e === "md") return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="40" height="40" fill="none" aria-hidden="true"${r}><defs><linearGradient id="wfxMdWing" x1="8" y1="12" x2="39" y2="34" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="${a}"/><stop offset="55%" stop-color="${i}"/><stop offset="100%" stop-color="${o}"/></linearGradient></defs><circle cx="24" cy="24" r="20.5" fill="${c}" stroke="${s}" stroke-width="1.4"/><path d="M9.5 30A15.5 15.5 0 1 1 38.5 30" stroke="${a}" stroke-opacity="0.65" stroke-width="1.6" stroke-linecap="round"/><path d="M24 6.5V9.5M12.5 11.5L14.5 13.5M35.5 11.5L33.5 13.5M7.5 23.5H10.5M40.5 23.5H37.5" stroke="${o}" stroke-width="1.4" stroke-linecap="round"/><path d="M10.5 27.5L26 12L38 15.5L25 22L34.5 25L19 33L10.5 27.5Z" fill="url(#wfxMdWing)"/><path d="M13 28.5L23.5 23L19.5 31.2" stroke="${c}" stroke-opacity="0.7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M35.5 27.5C35.5 27.5 39 31.5 39 33.7A3.5 3.5 0 1 1 32 33.7C32 31.5 35.5 27.5 35.5 27.5Z" fill="${o}"/><polygon points="12,13.5 14.2,14.8 14.2,17.2 12,18.5 9.8,17.2 9.8,14.8" stroke="${a}" stroke-width="1.15" fill="${i}" fill-opacity="0.22"/></svg>`;
	let l = [];
	for (let e = 0; e < 24; e++) {
		let t = (e * 15 - 90) * Math.PI / 180, n = e % 3 == 0, r = n ? 39 : 41, i = 44.5, s = (48 + Math.cos(t) * r).toFixed(1), c = (48 + Math.sin(t) * r).toFixed(1), u = (48 + Math.cos(t) * i).toFixed(1), d = (48 + Math.sin(t) * i).toFixed(1);
		l.push(`<line x1="${s}" y1="${c}" x2="${u}" y2="${d}" stroke="${n ? o : a}" stroke-opacity="${n ? "0.88" : "0.42"}" stroke-width="${n ? "1.6" : "1"}" stroke-linecap="round"/>`);
	}
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="88" height="88" fill="none" aria-hidden="true"${r}><defs><radialGradient id="wfxLgGlow" cx="48" cy="44" r="44" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="${i}" stop-opacity="0.22"/><stop offset="70%" stop-color="${c}" stop-opacity="0.96"/><stop offset="100%" stop-color="${c}"/></radialGradient><linearGradient id="wfxLgWing" x1="18" y1="26" x2="78" y2="62" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="${a}"/><stop offset="50%" stop-color="${i}"/><stop offset="100%" stop-color="${o}"/></linearGradient></defs><circle cx="48" cy="48" r="45.5" fill="url(#wfxLgGlow)" stroke="${s}" stroke-width="1.5"/><circle cx="48" cy="48" r="37" stroke="${i}" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="3 3"/>` + l.join("") + `<path d="M22 65.5C27.5 60 32.5 70.5 38 65.5C43.5 60.5 48.5 70.5 54 65.5C59.5 60.5 64.5 70 70 65.5" stroke="${i}" stroke-opacity="0.72" stroke-width="1.7" stroke-linecap="round"/><path d="M26 70.5C32 67 37 74.5 43 70.5C49 66.5 54 74 60 70.5C64.5 67.8 68.5 71.5 72 69.5" stroke="${a}" stroke-opacity="0.45" stroke-width="1.2" stroke-linecap="round"/><path d="M21 53.5L51.5 24L75.5 30.5L51.5 41.5L70 46.5L47.5 54.5L60.5 57.5L36.5 62L21 53.5Z" fill="url(#wfxLgWing)"/><path d="M25.5 54L47 42.5M31 57.5L48 49.5M48 48L59.5 34.5" stroke="${c}" stroke-opacity="0.65" stroke-width="1.6" stroke-linecap="round"/><circle cx="48" cy="48" r="3" fill="${c}" stroke="${o}" stroke-width="1.5"/><path d="M48 48L62 32" stroke="${o}" stroke-width="1.8" stroke-linecap="round"/><polygon points="24,25 27.5,27 27.5,31 24,33 20.5,31 20.5,27" stroke="${a}" stroke-width="1.3" fill="${i}" fill-opacity="0.22"/><path d="M72 52.5C72 52.5 76.5 58 76.5 61A4.5 4.5 0 1 1 67.5 61C67.5 58 72 52.5 72 52.5Z" fill="${o}" fill-opacity="0.95"/></svg>`;
}
function eo(e) {
	let t = 0x811c9dc5;
	for (let n = 0; n < e.length; n++) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619) >>> 0;
	return t.toString(16).toUpperCase().padStart(8, "0");
}
function to(e, t) {
	let n = `WFX-COMMERCIAL|${e.toUpperCase()}|${t.toUpperCase()}|FALCON-TECHNIX-2026`, r = eo(n), i = eo(`${r}:${n}:AGPL-DUAL`);
	return `${r.slice(0, 4)}${i.slice(4, 8)}`;
}
function no(e, t) {
	if (!e) return !1;
	let n = e.trim().toUpperCase(), r = /^WFX-FT-([A-Z0-9*]{2,24})-([A-Z0-9]{4})-([A-F0-9]{8})$/.exec(n);
	if (!r) return !1;
	let [, i, a, o] = r;
	return !i || !a || !o || o !== to(i, a) ? !1 : i === "*" || !t || t.toUpperCase().replace(/[^A-Z0-9]/g, "").includes(i) || i === "FALCONTECHNIX";
}
function ro(e = {}) {
	if (typeof document > "u" || typeof window > "u" || no(e.commercialLicenseKey, window.location.hostname)) return {
		updateTheme: () => {},
		unregister: () => {}
	};
	let t = e.isDark ?? Ia();
	return Wa({
		id: "weather-fx",
		order: 10,
		name: Ga,
		brandUrl: Ya,
		repoUrl: Xa,
		licenseLabel: "AGPL-3.0",
		accentDark: "#38bdf8",
		accentLight: "#0369a1",
		borderDark: "rgba(56, 189, 248, 0.24)",
		borderLight: "rgba(2, 132, 199, 0.22)",
		legacyHostAttr: "data-wfx-attribution-host",
		currentVersion: Ka,
		latestVersionUrl: "https://raw.githubusercontent.com/sworrl/weather-fx/main/package.json",
		runtimeManifestUrl: "/weather-fx-runtime/manifest.json",
		getIconSvg: (e) => $a("sm", { theme: e })
	}, t);
}
// src/core/performanceTuner.ts
var io = [
	"potato",
	"low",
	"balanced",
	"high",
	"ultra"
], ao = {
	potato: {
		tier: "potato",
		label: "Minimal / Raspberry Pi 3B (60fps+)",
		shortLabel: "Minimal 60+",
		particleScale: .16,
		maxParticlesCap: 96,
		dprCap: 1,
		webglEnabled: !1,
		webglScale: 0,
		webglQuality: .25,
		webglFps: 60,
		basinFps: 60,
		targetFps: 60,
		maxColliders: 8,
		colliderScanMs: 1400,
		boundsSyncMs: 160,
		occlusionSamples: 2,
		frostVariants: 2,
		motifSpritePx: 52,
		holidaySparkScale: .25,
		shadowBlurEnabled: !1
	},
	low: {
		tier: "low",
		label: "Low Power / Legacy iGPU (90fps+)",
		shortLabel: "Low 90+",
		particleScale: .36,
		maxParticlesCap: 240,
		dprCap: 1.25,
		webglEnabled: !0,
		webglScale: .42,
		webglQuality: .45,
		webglFps: 60,
		basinFps: 90,
		targetFps: 90,
		maxColliders: 14,
		colliderScanMs: 800,
		boundsSyncMs: 90,
		occlusionSamples: 3,
		frostVariants: 3,
		motifSpritePx: 68,
		holidaySparkScale: .5,
		shadowBlurEnabled: !1
	},
	balanced: {
		tier: "balanced",
		label: "Balanced 120fps+",
		shortLabel: "Med 120+",
		particleScale: .68,
		maxParticlesCap: 540,
		dprCap: 1.5,
		webglEnabled: !0,
		webglScale: .65,
		webglQuality: .72,
		webglFps: 120,
		basinFps: 120,
		targetFps: 120,
		maxColliders: 24,
		colliderScanMs: 420,
		boundsSyncMs: 48,
		occlusionSamples: 5,
		frostVariants: 4,
		motifSpritePx: 88,
		holidaySparkScale: .85,
		shadowBlurEnabled: !0
	},
	high: {
		tier: "high",
		label: "High Detail 240fps+",
		shortLabel: "High 240+",
		particleScale: 1.05,
		maxParticlesCap: 1100,
		dprCap: 2,
		webglEnabled: !0,
		webglScale: .88,
		webglQuality: .9,
		webglFps: 240,
		basinFps: 240,
		targetFps: 240,
		maxColliders: 38,
		colliderScanMs: 260,
		boundsSyncMs: 32,
		occlusionSamples: 7,
		frostVariants: 6,
		motifSpritePx: 116,
		holidaySparkScale: 1.08,
		shadowBlurEnabled: !0
	},
	ultra: {
		tier: "ultra",
		label: "Flagship Uncapped 240fps+",
		shortLabel: "Ultra 240+",
		particleScale: 1.35,
		maxParticlesCap: 1600,
		dprCap: 2.5,
		webglEnabled: !0,
		webglScale: 1,
		webglQuality: 1,
		webglFps: 360,
		basinFps: 360,
		targetFps: 360,
		maxColliders: 56,
		colliderScanMs: 200,
		boundsSyncMs: 24,
		occlusionSamples: 9,
		frostVariants: 6,
		motifSpritePx: 148,
		holidaySparkScale: 1.35,
		shadowBlurEnabled: !0
	}
};
function oo(e) {
	return ao[e];
}
var so = /swiftshader|llvmpipe|softpipe|mesa offscreen|microsoft basic render|lavapipe|chromium software/i, co = /\bvc4\b|videocore|\bv3d\b|broadcom/i, lo = /mali-400|mali-450|mali-t6|powervr sgx|adreno\s*\(?tm\)?\s*[23]\d\d|intel.*hd graphics\s*[234]\d\d\d|intel.*gma/i, uo = /rtx\s*(?:30[789]0|40\d\d|50\d\d)|blackwell|radeon\s*rx\s*(?:6[89]\d\d|7[89]\d\d|90\d\d)|apple\s*m[2-9]\s*(?:pro|max|ultra)|quadro\s*rtx|rtx\s*(?:a?[456]000|pro)/i, fo = /rtx\s*[2-9]\d\d\d|gtx\s*(?:9[78]0|10\d\d|16\d\d)|radeon\s*rx|radeon\s*pro|geforce|quadro|apple\s*m[1-9]|arc\s*[ab]\d\d\d|intel.*iris\s*xe|radeon\s*[6789]\d\dm|nvidia/i, po = /armv[67]l|raspbian|raspberry/i, mo = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
function ho(e) {
	let t = typeof performance < "u" && typeof performance.now == "function" ? () => performance.now() : () => Date.now(), n = t(), r = .123456;
	for (let t = 1; t <= e; t++) r = (r * 1.0000013 + Math.sin(t * .017) * 7e-4) % 97.3, t & 7 || (r += Math.sqrt((t & 255) + 1) * 1e-4);
	let i = t() - n;
	return r < -999999 ? 999 : Math.max(.05, i);
}
function go(e = 1e5) {
	if (e <= 4e4) return ho(e);
	let t = Math.max(1e4, Math.round(e * .45)), n = Math.min(ho(t), ho(t));
	return Math.max(.05, e / t * n);
}
function _o() {
	if (typeof document > "u") return {
		vendor: "unknown",
		renderer: "unknown",
		isSoftware: !1,
		isRaspberryPiGpu: !1,
		isLowEndGpu: !1,
		isDiscreteHighGpu: !1,
		isFlagshipGpu: !1,
		maxTextureSize: 0
	};
	try {
		let e = document.createElement("canvas");
		e.width = 2, e.height = 2;
		let t = e.getContext("webgl2", {
			failIfMajorPerformanceCaveat: !1,
			powerPreference: "high-performance"
		}) || e.getContext("webgl", {
			failIfMajorPerformanceCaveat: !1,
			powerPreference: "high-performance"
		}) || e.getContext("experimental-webgl");
		if (!t) return {
			vendor: "none",
			renderer: "none",
			isSoftware: !0,
			isRaspberryPiGpu: !1,
			isLowEndGpu: !0,
			isDiscreteHighGpu: !1,
			isFlagshipGpu: !1,
			maxTextureSize: 0
		};
		let n = t.getExtension("WEBGL_debug_renderer_info"), r = String((n ? t.getParameter(n.UNMASKED_VENDOR_WEBGL) : t.getParameter(t.VENDOR)) || "unknown"), i = String((n ? t.getParameter(n.UNMASKED_RENDERER_WEBGL) : t.getParameter(t.RENDERER)) || "unknown"), a = Number(t.getParameter(t.MAX_TEXTURE_SIZE)) || 0, o = `${r} ${i}`, s = t.getExtension("WEBGL_lose_context");
		s && typeof s.loseContext == "function" && s.loseContext();
		let c = so.test(o), l = co.test(o), u = c || l || lo.test(o), d = !c && !u && uo.test(o);
		return {
			vendor: r,
			renderer: i,
			isSoftware: c,
			isRaspberryPiGpu: l,
			isLowEndGpu: u,
			isDiscreteHighGpu: !c && !u && (d || fo.test(o) || a >= 16384),
			isFlagshipGpu: d,
			maxTextureSize: a
		};
	} catch {
		return {
			vendor: "unknown",
			renderer: "unknown",
			isSoftware: !1,
			isRaspberryPiGpu: !1,
			isLowEndGpu: !1,
			isDiscreteHighGpu: !1,
			isFlagshipGpu: !1,
			maxTextureSize: 0
		};
	}
}
function vo() {
	let e = typeof navigator < "u", t = typeof window < "u", n = e ? navigator : null, r = n?.userAgent || "", i = n?.platform || "", a = Math.max(1, Number(n?.hardwareConcurrency) || 4), o = typeof n?.deviceMemory == "number" && Number.isFinite(n.deviceMemory) ? n.deviceMemory : null, s = mo.test(r), c = !!n?.connection?.saveData, l = !!(t && typeof window.matchMedia == "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches), u = t ? Math.max(1, window.devicePixelRatio || 1) : 1, d = _o(), f = d.isRaspberryPiGpu || po.test(`${r} ${i}`) || !s && a <= 4 && o !== null && o <= 1 && !d.isDiscreteHighGpu, p = go();
	return {
		cores: a,
		memoryGb: o,
		isMobile: s,
		isRaspberryPi: f,
		gpuVendor: d.vendor,
		gpuRenderer: d.renderer,
		isSoftwareGl: d.isSoftware,
		isLowEndGpu: d.isLowEndGpu,
		isDiscreteHighGpu: d.isDiscreteHighGpu,
		isFlagshipGpu: d.isFlagshipGpu,
		cpuBenchMs: p,
		displayHz: 60,
		dpr: u,
		reducedMotion: l,
		saveData: c
	};
}
function yo(e) {
	if (e.reducedMotion || e.saveData || e.isRaspberryPi || e.isSoftwareGl || e.cores <= 2 && e.memoryGb !== null && e.memoryGb <= 2 || e.cpuBenchMs >= 14) return "potato";
	if (e.cores <= 2 || e.memoryGb !== null && e.memoryGb <= 2 || e.isLowEndGpu || e.cpuBenchMs >= 7.5 || e.isMobile && e.cores <= 4) return "low";
	let t = !!(e.isFlagshipGpu || uo.test(`${e.gpuVendor} ${e.gpuRenderer}`));
	return !e.isMobile && (t || (e.isDiscreteHighGpu || e.displayHz >= 200) && e.cores >= 8) && (e.memoryGb === null || e.memoryGb >= 8) && e.cpuBenchMs <= 6.2 ? "ultra" : !e.isMobile && (e.isDiscreteHighGpu || e.cores >= 8 || e.displayHz >= 100) && e.cpuBenchMs <= 6.5 ? "high" : "balanced";
}
var bo = [
	60,
	75,
	90,
	100,
	120,
	144,
	165,
	180,
	240,
	300,
	360
];
function xo(e) {
	if (!Number.isFinite(e) || e <= 45) return 60;
	let t = 60, n = 1e400;
	for (let r of bo) {
		let i = Math.abs(e - r);
		i < n && (n = i, t = r);
	}
	return t;
}
function So(e, t, n, r) {
	return !t || n >= 200 || r > 0 && n >= r * .85 || e - t >= 1e3 / Math.max(30, n) - .8;
}
var Co = class {
	setting;
	caps;
	initialTier;
	autoTier;
	displayHz;
	fpsEma;
	workMsEma = 1.2;
	dynamicScale = 1;
	badStreak = 0;
	goodStreak = 0;
	cooldownFrames = 0;
	deltaSamples = [];
	listeners = /* @__PURE__ */ new Set();
	lastRafProbeCount = 0;
	constructor(e = "auto", t) {
		this.setting = e, this.caps = t ?? vo(), this.initialTier = yo(this.caps), this.autoTier = this.initialTier, this.displayHz = this.caps.displayHz, this.fpsEma = this.displayHz;
	}
	setSetting(e) {
		this.setting !== e && (this.setting = e, this.dynamicScale = 1, this.badStreak = 0, this.goodStreak = 0, this.cooldownFrames = 24, this.notify());
	}
	getSetting() {
		return this.setting;
	}
	getActiveTier() {
		return this.setting === "auto" ? this.autoTier : this.setting;
	}
	getProfile() {
		return ao[this.getActiveTier()];
	}
	getCapabilities() {
		return this.caps;
	}
	getDisplayHz() {
		return this.displayHz;
	}
	getEffectiveTargetFps(e = "main") {
		let t = this.getProfile(), n = e === "basin" ? t.basinFps : e === "webgl" && t.webglFps || t.targetFps;
		if (this.displayHz > n) {
			let e = 1e3 / Math.max(60, this.displayHz);
			if (this.workMsEma <= e * .72 || this.deltaSamples.length < 24) return Math.min(360, this.displayHz);
		}
		return n;
	}
	observeRafTick(e) {
		if (!(!Number.isFinite(e) || e <= .8 || e > 24) && (this.deltaSamples.push(e), this.deltaSamples.length > 64 && this.deltaSamples.shift(), this.lastRafProbeCount += 1, this.deltaSamples.length === 10 || this.deltaSamples.length === 24 || this.deltaSamples.length >= 32 && this.lastRafProbeCount % 120 == 0)) {
			let e = [...this.deltaSamples].sort((e, t) => e - t), t = xo(1e3 / (e[Math.floor(e.length * .2)] || 16.67));
			if (t !== this.displayHz) {
				this.displayHz = t, this.caps = {
					...this.caps,
					displayHz: t
				};
				let e = yo(this.caps);
				this.setting === "auto" && io.indexOf(e) > io.indexOf(this.initialTier) && this.workMsEma < 3.6 && (this.initialTier = e, this.autoTier = e), this.notify();
			}
		}
	}
	getSnapshot() {
		let e = this.getActiveTier();
		return {
			setting: this.setting,
			tier: e,
			profile: ao[e],
			caps: this.caps,
			displayHz: this.displayHz,
			fpsEma: this.fpsEma,
			workMsEma: this.workMsEma,
			dynamicScale: this.dynamicScale
		};
	}
	subscribe(e) {
		return this.listeners.add(e), () => {
			this.listeners.delete(e);
		};
	}
	notify() {
		for (let e of this.listeners) e();
	}
	recordFrame(e, t) {
		if (!Number.isFinite(e) || e <= .5) return;
		let n = Number.isFinite(t) ? Math.max(0, Math.min(80, t)) : .5, r = Math.max(1.5, Math.min(120, e)), i = Math.min(480, 1e3 / r);
		if (this.fpsEma = this.fpsEma * .9 + i * .1, this.workMsEma = this.workMsEma * .88 + n * .12, this.observeRafTick(r), this.setting !== "auto") return;
		if (this.cooldownFrames > 0) {
			--this.cooldownFrames;
			return;
		}
		let a = io.indexOf(this.autoTier), o = io.indexOf(this.initialTier), s = ao[this.autoTier], c = Math.min(Math.max(60, this.displayHz), s.targetFps), l = 1e3 / c, u = this.workMsEma > Math.min(11, l * .78) || this.fpsEma < c * .68 && this.workMsEma > 3.6, d = this.workMsEma < l * .3 && this.fpsEma >= c * .94;
		u ? (this.badStreak += 1, this.goodStreak = 0, this.badStreak > 14 && this.dynamicScale > .58 && (this.dynamicScale = Math.max(.55, this.dynamicScale - .015)), this.badStreak >= 45 && a > 0 && (this.autoTier = io[a - 1] ?? "potato", this.badStreak = 0, this.dynamicScale = .92, this.cooldownFrames = 90, this.notify())) : d ? (this.goodStreak += 1, this.badStreak = 0, this.dynamicScale < 1 && !(this.goodStreak & 3) && (this.dynamicScale = Math.min(1, this.dynamicScale + .02)), this.goodStreak >= 180 && a < o && (this.autoTier = io[a + 1] ?? this.initialTier, this.goodStreak = 0, this.dynamicScale = 1, this.cooldownFrames = 140, this.notify())) : (this.badStreak = Math.max(0, this.badStreak - 1), this.goodStreak = Math.max(0, this.goodStreak - 1));
	}
}, wo = "/weather-fx-runtime/holidays", To = "https://cdn.jsdelivr.net/gh/sworrl/weather-fx@main/assets/holidays", Eo = {
	hanukkah: 10,
	christmas: 10,
	christmas_eve: 10,
	winter_solstice: 10,
	kwanzaa: 10,
	new_years_eve: 10,
	newyear: 10,
	halloween: 10,
	thanksgiving: 10,
	valentine: 10,
	july4: 10,
	diwali: 10,
	lunar: 10,
	easter: 10,
	stpatricks: 10,
	mlk_day: 10,
	inauguration_day: 10,
	presidents_day: 10,
	memorial_day: 10,
	juneteenth: 10,
	labor_day: 10,
	columbus_indigenous_day: 10,
	veterans_day: 10,
	groundhog_day: 10
}, Do = wo, Oo = /* @__PURE__ */ new Map();
function ko(e) {
	Do = String(e || "").trim().replace(/\/+$/, "") || "/weather-fx-runtime/holidays", Oo.clear();
}
function Ao() {
	return Do;
}
function jo(e) {
	return e ? Eo[e] ?? 0 : 0;
}
function Mo(e, t, n = !1) {
	let r = jo(e);
	if (r <= 0) return null;
	let i = (Math.floor(t) % r + r) % r + 1, a = String(i).padStart(2, "0");
	return `${(n ? To : Do).replace(/\/+$/, "")}/${e}/${a}.webp?v=${encodeURIComponent(Ka)}`;
}
function No() {
	Oo.clear();
}
function Po(e, t) {
	if (typeof Image > "u") return null;
	let n = jo(e);
	if (n <= 0) return null;
	let r = (Math.floor(t) % n + n) % n, i = `${e}:${r}:${Do}`, a = Oo.get(i);
	if (a) return a.status === "loaded" && a.img && a.img.complete && a.img.naturalWidth > 0 ? a.img : null;
	let o = Mo(e, r, !1);
	if (!o) return null;
	a = {
		status: "loading",
		img: null,
		triedFallbackCdn: Do.startsWith(To)
	}, Oo.set(i, a);
	let s = (t, n) => {
		let o = new Image();
		n && (o.crossOrigin = "anonymous"), o.decoding = "async", o.onload = () => {
			Oo.get(i) === a && (a.img = o, a.status = o.naturalWidth > 0 ? "loaded" : "error");
		}, o.onerror = () => {
			if (Oo.get(i) === a) {
				if (!a.triedFallbackCdn) {
					a.triedFallbackCdn = !0;
					let t = Mo(e, r, !0);
					if (t) {
						s(t, !0);
						return;
					}
				}
				a.status = "error", a.img = null;
			}
		}, o.src = t;
	};
	return s(o, /^https?:\/\//i.test(o)), null;
}
var Fo = 64, Io = /* @__PURE__ */ new Map();
function Lo() {
	Io.clear();
}
function Ro() {
	return Io.size;
}
function zo(e) {
	if (typeof document > "u") return null;
	let t = document.createElement("canvas");
	return t.width = e, t.height = e, t;
}
function Bo(e) {
	let t = Math.max(40, Math.min(180, Math.round(e)));
	return t <= 56 ? 52 : t <= 76 ? 72 : t <= 100 ? 96 : t <= 128 ? 120 : 152;
}
function Vo(e, t, n, r, i, a) {
	let o = Math.max(0, Math.min(a, r * .5, i * .5)), s = e;
	typeof s.roundRect == "function" ? s.roundRect(t, n, r, i, o) : (e.moveTo(t + o, n), e.lineTo(t + r - o, n), e.quadraticCurveTo(t + r, n, t + r, n + o), e.lineTo(t + r, n + i - o), e.quadraticCurveTo(t + r, n + i, t + r - o, n + i), e.lineTo(t + o, n + i), e.quadraticCurveTo(t, n + i, t, n + i - o), e.lineTo(t, n + o), e.quadraticCurveTo(t, n, t + o, n), e.closePath());
}
function Ho(e, t, n, r, i, a, o = -Math.PI / 2) {
	e.beginPath();
	for (let s = 0; s < r * 2; s++) {
		let c = s & 1 ? a : i, l = o + s * Math.PI / r, u = t + Math.cos(l) * c, d = n + Math.sin(l) * c;
		s === 0 ? e.moveTo(u, d) : e.lineTo(u, d);
	}
	e.closePath();
}
function Uo(e, t, n, r) {
	for (let i of [-Math.PI / 2, Math.PI / 2]) {
		e.beginPath();
		for (let a = 0; a < 3; a++) {
			let o = i + a * Math.PI * 2 / 3, s = t + Math.cos(o) * r, c = n + Math.sin(o) * r;
			a === 0 ? e.moveTo(s, c) : e.lineTo(s, c);
		}
		e.closePath(), e.stroke();
	}
}
function Wo(e, t, n, r) {
	let i = [], a = t * .5, o = t * .84, s = t * .36, c = t * .44, l = t / 100, u = e.createRadialGradient(a, t * .36, 2, a, t * .44, t * .48);
	u.addColorStop(0, r ? "rgba(255, 206, 108, 0.28)" : "rgba(245, 168, 42, 0.20)"), u.addColorStop(.65, r ? "rgba(96, 165, 250, 0.10)" : "rgba(59, 130, 246, 0.08)"), u.addColorStop(1, "rgba(0, 0, 0, 0)"), e.fillStyle = u, e.beginPath(), e.arc(a, t * .46, t * .48, 0, Math.PI * 2), e.fill();
	let d = (t, n, r, i) => {
		let a = e.createLinearGradient(t, n, r, i);
		return a.addColorStop(0, "#9a6816"), a.addColorStop(.28, "#f6d878"), a.addColorStop(.55, "#fff0b2"), a.addColorStop(.8, "#d49a2a"), a.addColorStop(1, "#7a4f0c"), a;
	};
	e.save(), e.shadowColor = "rgba(0, 0, 0, 0.38)", e.shadowBlur = 4 * l, e.shadowOffsetY = 2 * l, e.fillStyle = d(a - 22 * l, o, a + 22 * l, o), e.beginPath(), Vo(e, a - 21 * l, o - 4 * l, 42 * l, 5 * l, 2 * l), e.fill(), e.fillStyle = d(a - 14 * l, o - 8 * l, a + 14 * l, o - 8 * l), e.beginPath(), Vo(e, a - 14 * l, o - 8.5 * l, 28 * l, 5 * l, 2 * l), e.fill(), e.fillStyle = d(a - 3.5 * l, s, a + 3.5 * l, o - 8 * l), e.beginPath(), e.moveTo(a - 4.2 * l, o - 8 * l), e.quadraticCurveTo(a - 2.6 * l, (o + c) * .5, a - 2.4 * l, s), e.lineTo(a + 2.4 * l, s), e.quadraticCurveTo(a + 2.6 * l, (o + c) * .5, a + 4.2 * l, o - 8 * l), e.closePath(), e.fill();
	let f = Math.max(0, Math.min(8, Math.round(n))), p = [
		-34,
		-25.5,
		-17,
		-8.5,
		8.5,
		17,
		25.5,
		34
	];
	e.lineCap = "round";
	for (let t = 0; t < p.length; t++) {
		let n = p[t] * l, r = c + (22 - Math.abs(t - 3.5) * 2.5) * l;
		e.strokeStyle = d(a, r, a + n, c), e.lineWidth = 2.4 * l, e.beginPath(), e.moveTo(a, r), e.bezierCurveTo(a + n * .55, r, a + n * .96, c + 12 * l, a + n, c), e.stroke(), e.strokeStyle = "rgba(255, 248, 210, 0.55)", e.lineWidth = .75 * l, e.beginPath(), e.moveTo(a, r - .5 * l), e.bezierCurveTo(a + n * .55, r - .5 * l, a + n * .96, c + 11.4 * l, a + n, c - .4 * l), e.stroke();
	}
	e.fillStyle = d(a - 5 * l, t * .61, a + 5 * l, t * .61), e.beginPath(), e.arc(a, t * .61, 4.4 * l, 0, Math.PI * 2), e.fill(), e.strokeStyle = "#5f3b06", e.lineWidth = .7 * l, Uo(e, a, t * .61, 3.1 * l), e.restore();
	let m = (n, r, a, o, s) => {
		e.fillStyle = d(n - 4 * l, r, n + 4 * l, r), e.beginPath(), e.ellipse(n, r + 1 * l, 3.6 * l, 1.3 * l, 0, 0, Math.PI * 2), e.fill(), e.beginPath(), Vo(e, n - 2.3 * l, r - 3.4 * l, 4.6 * l, 4 * l, 1.1 * l), e.fill();
		let c = (a ? 11.5 : 10 - (o ? s * .25 : 0)) * l, u = r - 3 * l - c, f = e.createLinearGradient(n - 1.5 * l, u, n + 1.5 * l, u);
		a ? (f.addColorStop(0, "#93c5fd"), f.addColorStop(.5, "#eff6ff"), f.addColorStop(1, "#3b82f6")) : (f.addColorStop(0, "#dbeafe"), f.addColorStop(.45, "#ffffff"), f.addColorStop(1, "#93c5fd")), e.fillStyle = f, e.beginPath(), Vo(e, n - 1.5 * l, u, 3 * l, c, .8 * l), e.fill(), e.fillStyle = "#2563eb", e.fillRect(n - 1.5 * l, r - 5.2 * l, 3 * l, 1.4 * l), e.strokeStyle = "#262626", e.lineWidth = .85 * l, e.beginPath(), e.moveTo(n, u), e.lineTo(n, u - 2.1 * l), e.stroke(), o && i.push({
			nx: (n - t * .5) / t,
			ny: (u - 3.4 * l - t * .5) / t,
			scale: a ? 1.12 : .96,
			tint: "#ffd470"
		});
	};
	m(a, s + 1 * l, !0, !0, 0);
	for (let e = 0; e < p.length; e++) {
		let t = p.length - 1 - e, n = t < f;
		m(a + p[e] * l, c, !1, n, t);
	}
	return i;
}
function Go(e, t, n) {
	let r = t / 100, i = t * .5, a = [], o = e.createRadialGradient(i, t * .45, 2, i, t * .45, t * .48);
	o.addColorStop(0, n ? "rgba(253, 224, 71, 0.25)" : "rgba(234, 179, 8, 0.16)"), o.addColorStop(.6, n ? "rgba(34, 197, 94, 0.16)" : "rgba(22, 163, 74, 0.10)"), o.addColorStop(1, "rgba(0,0,0,0)"), e.fillStyle = o, e.beginPath(), e.arc(i, t * .48, t * .48, 0, Math.PI * 2), e.fill();
	let s = e.createLinearGradient(i - 5 * r, t * .78, i + 5 * r, t * .78);
	s.addColorStop(0, "#451a03"), s.addColorStop(.45, "#92400e"), s.addColorStop(1, "#290f02"), e.fillStyle = s, e.fillRect(i - 4.5 * r, t * .76, 9 * r, 13 * r);
	let c = e.createLinearGradient(i - 10 * r, t * .85, i + 10 * r, t * .85);
	c.addColorStop(0, "#78350f"), c.addColorStop(.4, "#fbbf24"), c.addColorStop(1, "#78350f"), e.fillStyle = c, e.beginPath(), Vo(e, i - 9 * r, t * .85, 18 * r, 6 * r, 2 * r), e.fill();
	let l = [
		{
			topY: t * .44,
			botY: t * .78,
			halfW: 33 * r
		},
		{
			topY: t * .3,
			botY: t * .58,
			halfW: 26 * r
		},
		{
			topY: t * .19,
			botY: t * .42,
			halfW: 17 * r
		}
	];
	e.save(), e.shadowColor = "rgba(0, 0, 0, 0.38)", e.shadowBlur = 4 * r, e.shadowOffsetY = 2 * r;
	for (let t of l) {
		let n = e.createLinearGradient(i - t.halfW, t.topY, i + t.halfW, t.botY);
		n.addColorStop(0, "#4ade80"), n.addColorStop(.35, "#15803d"), n.addColorStop(.78, "#065f46"), n.addColorStop(1, "#022c22"), e.fillStyle = n, e.beginPath(), e.moveTo(i, t.topY), e.quadraticCurveTo(i + t.halfW * .65, (t.topY + t.botY) * .58, i + t.halfW, t.botY), e.quadraticCurveTo(i, t.botY + 5 * r, i - t.halfW, t.botY), e.quadraticCurveTo(i - t.halfW * .65, (t.topY + t.botY) * .58, i, t.topY), e.closePath(), e.fill(), e.strokeStyle = "rgba(209, 250, 229, 0.36)", e.lineWidth = 1.1 * r, e.beginPath(), e.moveTo(i - t.halfW * .9, t.botY), e.quadraticCurveTo(i, t.botY + 4.4 * r, i + t.halfW * .9, t.botY), e.stroke();
	}
	e.restore(), e.strokeStyle = "rgba(253, 224, 71, 0.72)", e.lineWidth = 1.4 * r, e.beginPath(), e.moveTo(i - 12 * r, t * .35), e.quadraticCurveTo(i + 2 * r, t * .44, i + 16 * r, t * .48), e.moveTo(i - 21 * r, t * .52), e.quadraticCurveTo(i - +r, t * .62, i + 24 * r, t * .64), e.moveTo(i - 27 * r, t * .7), e.quadraticCurveTo(i + 3 * r, t * .79, i + 28 * r, t * .75), e.stroke();
	let u = [
		{
			x: i - 6 * r,
			y: t * .38,
			r: 3.1 * r,
			c0: "#fca5a5",
			c1: "#b91c1c"
		},
		{
			x: i + 7 * r,
			y: t * .47,
			r: 3.4 * r,
			c0: "#fde68a",
			c1: "#b45309"
		},
		{
			x: i - 14 * r,
			y: t * .56,
			r: 3.5 * r,
			c0: "#93c5fd",
			c1: "#1d4ed8"
		},
		{
			x: i + 1 * r,
			y: t * .61,
			r: 3.8 * r,
			c0: "#fca5a5",
			c1: "#991b1b"
		},
		{
			x: i + 16 * r,
			y: t * .68,
			r: 3.6 * r,
			c0: "#fde68a",
			c1: "#b45309"
		},
		{
			x: i - 19 * r,
			y: t * .73,
			r: 3.8 * r,
			c0: "#f87171",
			c1: "#7f1d1d"
		},
		{
			x: i + 5 * r,
			y: t * .75,
			r: 3.4 * r,
			c0: "#a5f3fc",
			c1: "#0369a1"
		}
	];
	for (let t of u) {
		let n = e.createRadialGradient(t.x - t.r * .35, t.y - t.r * .35, t.r * .1, t.x, t.y, t.r);
		n.addColorStop(0, "#ffffff"), n.addColorStop(.28, t.c0), n.addColorStop(1, t.c1), e.fillStyle = n, e.beginPath(), e.arc(t.x, t.y, t.r, 0, Math.PI * 2), e.fill();
	}
	let d = t * .16, f = e.createLinearGradient(i - 8 * r, d - 8 * r, i + 8 * r, d + 8 * r);
	return f.addColorStop(0, "#fef08a"), f.addColorStop(.5, "#f59e0b"), f.addColorStop(1, "#b45309"), e.fillStyle = f, Ho(e, i, d, 5, 8.2 * r, 3.6 * r), e.fill(), a.push({
		nx: 0,
		ny: (d - t * .5) / t,
		scale: 1.05,
		tint: "#fef08a"
	}, {
		nx: -.1,
		ny: -.05,
		scale: .55,
		tint: "#fde68a"
	}, {
		nx: .11,
		ny: .12,
		scale: .55,
		tint: "#93c5fd"
	}), a;
}
function Ko(e, t, n) {
	let r = t * .5, i = t * .56, a = t / 100;
	e.fillStyle = "rgba(0, 0, 0, 0.32)", e.beginPath(), e.ellipse(r, i + 28 * a, 30 * a, 6 * a, 0, 0, Math.PI * 2), e.fill();
	let o = e.createLinearGradient(r - 5 * a, t * .16, r + 6 * a, t * .34);
	o.addColorStop(0, "#4d7c0f"), o.addColorStop(.5, "#3f6212"), o.addColorStop(1, "#365314"), e.fillStyle = o, e.beginPath(), e.moveTo(r - 4 * a, i - 23 * a), e.quadraticCurveTo(r - 5 * a, i - 35 * a, r + 5 * a, i - 37 * a), e.lineTo(r + 8 * a, i - 34 * a), e.quadraticCurveTo(r + 1 * a, i - 30 * a, r + 4.5 * a, i - 23 * a), e.closePath(), e.fill();
	for (let t of [
		{
			ox: -18,
			rx: 14,
			ry: 23,
			c0: "#ea580c",
			c1: "#7c2d12"
		},
		{
			ox: 18,
			rx: 14,
			ry: 23,
			c0: "#ea580c",
			c1: "#7c2d12"
		},
		{
			ox: -9,
			rx: 14.5,
			ry: 25,
			c0: "#fb923c",
			c1: "#9a3412"
		},
		{
			ox: 9,
			rx: 14.5,
			ry: 25,
			c0: "#fb923c",
			c1: "#9a3412"
		},
		{
			ox: 0,
			rx: 13.5,
			ry: 26,
			c0: "#fed7aa",
			c1: "#c2410c"
		}
	]) {
		let n = e.createRadialGradient(r + t.ox * a - t.rx * .25 * a, i - t.ry * .35 * a, 2 * a, r + t.ox * a, i, t.ry * 1.15 * a);
		n.addColorStop(0, t.c0), n.addColorStop(.6, "#ea580c"), n.addColorStop(1, t.c1), e.fillStyle = n, e.beginPath(), e.ellipse(r + t.ox * a, i, t.rx * a, t.ry * a, 0, 0, Math.PI * 2), e.fill(), e.strokeStyle = "rgba(124, 45, 18, 0.5)", e.lineWidth = .8 * a, e.stroke();
	}
	let s = e.createRadialGradient(r, i + 2 * a, 1, r, i + 2 * a, 20 * a);
	s.addColorStop(0, "#fef08a"), s.addColorStop(.5, "#f59e0b"), s.addColorStop(1, n ? "#b45309" : "#d97706"), e.fillStyle = s, e.strokeStyle = "#7c2d12", e.lineWidth = 1.2 * a;
	for (let t of [-1, 1]) e.beginPath(), e.moveTo(r + t * 6 * a, i - 7 * a), e.lineTo(r + t * 15 * a, i - 11 * a), e.lineTo(r + t * 13 * a, i - 2 * a), e.closePath(), e.fill(), e.stroke();
	return e.beginPath(), e.moveTo(r, i - 2 * a), e.lineTo(r - 3.2 * a, i + 3 * a), e.lineTo(r + 3.2 * a, i + 3 * a), e.closePath(), e.fill(), e.beginPath(), e.moveTo(r - 17 * a, i + 7 * a), e.quadraticCurveTo(r, i + 12 * a, r + 17 * a, i + 7 * a), e.quadraticCurveTo(r + 12 * a, i + 19 * a, r, i + 18 * a), e.quadraticCurveTo(r - 12 * a, i + 19 * a, r - 17 * a, i + 7 * a), e.closePath(), e.fill(), e.stroke(), [{
		nx: 0,
		ny: .08,
		scale: .9,
		tint: "#fbbf24"
	}];
}
function qo(e, t, n) {
	let r = t * .5, i = t / 100, a = [], o = e.createRadialGradient(r, t * .36, 2, r, t * .42, t * .45);
	o.addColorStop(0, n ? "rgba(245, 158, 11, 0.25)" : "rgba(217, 119, 6, 0.16)"), o.addColorStop(1, "rgba(0,0,0,0)"), e.fillStyle = o, e.beginPath(), e.arc(r, t * .42, t * .45, 0, Math.PI * 2), e.fill();
	let s = e.createLinearGradient(r - 38 * i, t * .55, r + 38 * i, t * .85);
	s.addColorStop(0, "#451a03"), s.addColorStop(.5, "#78350f"), s.addColorStop(1, "#290f02"), e.fillStyle = s, e.beginPath(), Vo(e, r - 38 * i, t * .58, 76 * i, 6.5 * i, 3 * i), e.fill(), e.fillRect(r - 4.5 * i, t * .64, 9 * i, 16 * i), e.beginPath(), Vo(e, r - 22 * i, t * .78, 44 * i, 6 * i, 2.5 * i), e.fill();
	let c = [
		-30,
		-20,
		-10,
		0,
		10,
		20,
		30
	];
	for (let n = 0; n < c.length; n++) {
		let o = r + c[n] * i, s = n === 3, l = t * .58, u = (s ? 22 : 18) * i, d = l - u - 3 * i;
		e.fillStyle = "#fbbf24", e.fillRect(o - 2.6 * i, l - 3.5 * i, 5.2 * i, 3.5 * i);
		let f = e.createLinearGradient(o - 2 * i, d, o + 2 * i, d);
		n < 3 ? (f.addColorStop(0, "#991b1b"), f.addColorStop(.5, "#ef4444"), f.addColorStop(1, "#7f1d1d")) : s ? (f.addColorStop(0, "#111827"), f.addColorStop(.45, "#4b5563"), f.addColorStop(1, "#030712")) : (f.addColorStop(0, "#065f46"), f.addColorStop(.5, "#22c55e"), f.addColorStop(1, "#064e3b")), e.fillStyle = f, e.beginPath(), Vo(e, o - 1.9 * i, d, 3.8 * i, u, +i), e.fill(), a.push({
			nx: (o - r) / t,
			ny: (d - 3 * i - t * .5) / t,
			scale: s ? 1.12 : .96,
			tint: "#fcd34d"
		});
	}
	return a;
}
function Jo(e, t, n) {
	let r = t * .5, i = t * .64, a = t / 100, o = e.createRadialGradient(r, i - 16 * a, 2, r, i - 14 * a, t * .44);
	o.addColorStop(0, n ? "rgba(253, 224, 71, 0.34)" : "rgba(245, 158, 11, 0.24)"), o.addColorStop(1, "rgba(0,0,0,0)"), e.fillStyle = o, e.beginPath(), e.arc(r, i - 14 * a, t * .44, 0, Math.PI * 2), e.fill();
	let s = e.createLinearGradient(r - 32 * a, i, r + 32 * a, i + 16 * a);
	s.addColorStop(0, "#7c2d12"), s.addColorStop(.4, "#ea580c"), s.addColorStop(.85, "#9a3412"), s.addColorStop(1, "#431407"), e.fillStyle = s, e.beginPath(), e.moveTo(r - 30 * a, i), e.quadraticCurveTo(r - 18 * a, i + 20 * a, r, i + 18 * a), e.quadraticCurveTo(r + 22 * a, i + 20 * a, r + 34 * a, i - 2 * a), e.quadraticCurveTo(r + 12 * a, i + 8 * a, r - 30 * a, i), e.closePath(), e.fill(), e.strokeStyle = "#fbbf24", e.lineWidth = 1.6 * a, e.beginPath(), e.ellipse(r + 1 * a, i, 31 * a, 7.5 * a, 0, 0, Math.PI * 2), e.stroke();
	let c = e.createRadialGradient(r + 6 * a, i, 1, r, i, 24 * a);
	return c.addColorStop(0, "#fef08a"), c.addColorStop(.65, "#f59e0b"), c.addColorStop(1, "#b45309"), e.fillStyle = c, e.beginPath(), e.ellipse(r, i, 27 * a, 5.5 * a, 0, 0, Math.PI * 2), e.fill(), e.strokeStyle = "#fffbeb", e.lineWidth = 2.2 * a, e.beginPath(), e.moveTo(r + 8 * a, i), e.quadraticCurveTo(r + 22 * a, i - 2 * a, r + 26 * a, i - 7 * a), e.stroke(), [{
		nx: .26,
		ny: (i - 11 * a - t * .5) / t,
		scale: 1.35,
		tint: "#fde047"
	}];
}
function Yo(e, t, n) {
	let r = t * .5, i = t * .5, a = t / 100, o = e.createRadialGradient(r, i, 2, r, i, t * .48);
	o.addColorStop(0, n ? "rgba(251, 146, 60, 0.35)" : "rgba(239, 68, 68, 0.20)"), o.addColorStop(1, "rgba(0,0,0,0)"), e.fillStyle = o, e.beginPath(), e.arc(r, i, t * .48, 0, Math.PI * 2), e.fill();
	let s = e.createRadialGradient(r, i, 2 * a, r, i, 30 * a);
	s.addColorStop(0, "#fef08a"), s.addColorStop(.32, "#f97316"), s.addColorStop(.74, "#dc2626"), s.addColorStop(1, "#7f1d1d"), e.fillStyle = s, e.beginPath(), e.ellipse(r, i, 27 * a, 25 * a, 0, 0, Math.PI * 2), e.fill(), e.strokeStyle = "rgba(69, 10, 10, 0.45)", e.lineWidth = 1.1 * a;
	for (let t of [9 * a, 19 * a]) e.beginPath(), e.ellipse(r, i, t, 24.5 * a, 0, 0, Math.PI * 2), e.stroke();
	for (let t of [
		-12 * a,
		0,
		12 * a
	]) {
		e.beginPath();
		let n = Math.sqrt(Math.max(0, 1 - (t / (25 * a)) ** 2)) * 27 * a;
		e.moveTo(r - n, i + t), e.quadraticCurveTo(r, i + t + 3 * a, r + n, i + t), e.stroke();
	}
	let c = e.createLinearGradient(r - 12 * a, i, r + 12 * a, i);
	c.addColorStop(0, "#78350f"), c.addColorStop(.5, "#fbbf24"), c.addColorStop(1, "#78350f"), e.fillStyle = c, e.fillRect(r - 11 * a, i - 27 * a, 22 * a, 4 * a), e.fillRect(r - 11 * a, i + 23 * a, 22 * a, 4 * a), e.strokeStyle = "#fbbf24", e.lineWidth = 1.6 * a;
	for (let t of [
		-3,
		0,
		3
	]) e.beginPath(), e.moveTo(r + t * a, i + 27 * a), e.lineTo(r + t * 1.4 * a, i + 40 * a), e.stroke();
	return [{
		nx: 0,
		ny: -.02,
		scale: 1,
		tint: "#fef08a"
	}];
}
function Xo(e, t, n) {
	let r = t * .5, i = t * .5, a = t / 100;
	if (n === "clover") {
		let t = e.createRadialGradient(r, i - 4 * a, 2 * a, r, i, 34 * a);
		t.addColorStop(0, "#86efac"), t.addColorStop(.45, "#16a34a"), t.addColorStop(1, "#064e3b"), e.fillStyle = t;
		for (let t = 0; t < 4; t++) {
			let n = t * Math.PI / 2 + Math.PI / 4, o = r + Math.cos(n) * 14 * a, s = i + Math.sin(n) * 14 * a;
			e.beginPath(), e.arc(o - Math.sin(n) * 6 * a, s + Math.cos(n) * 6 * a, 11 * a, 0, Math.PI * 2), e.arc(o + Math.sin(n) * 6 * a, s - Math.cos(n) * 6 * a, 11 * a, 0, Math.PI * 2), e.fill(), e.strokeStyle = "rgba(220, 252, 231, 0.45)", e.lineWidth = +a, e.beginPath(), e.moveTo(r, i), e.lineTo(o * 1.1 - r * .1, s * 1.1 - i * .1), e.stroke();
		}
		return e.strokeStyle = "#15803d", e.lineWidth = 2.6 * a, e.beginPath(), e.moveTo(r, i), e.quadraticCurveTo(r + 2 * a, i + 16 * a, r - 4 * a, i + 32 * a), e.stroke(), [];
	}
	let o = n === "earth_leaf", s = n === "marigold_petal", c = e.createRadialGradient(r, i - 5 * a, 3 * a, r, i, 38 * a);
	o ? (c.addColorStop(0, "#bef264"), c.addColorStop(.55, "#16a34a"), c.addColorStop(1, "#14532d")) : s ? (c.addColorStop(0, "#fef08a"), c.addColorStop(.5, "#f59e0b"), c.addColorStop(1, "#b45309")) : (c.addColorStop(0, "#fde047"), c.addColorStop(.38, "#ea580c"), c.addColorStop(.8, "#b91c1c"), c.addColorStop(1, "#7c2d12")), e.save(), e.shadowColor = "rgba(0,0,0,0.28)", e.shadowBlur = 3 * a, e.fillStyle = c, n === "maple_leaf" || n === "autumn_leaf" ? (e.beginPath(), e.moveTo(r, i - 32 * a), e.lineTo(r + 8 * a, i - 17 * a), e.lineTo(r + 26 * a, i - 21 * a), e.lineTo(r + 16 * a, i - 5 * a), e.lineTo(r + 30 * a, i + 5 * a), e.lineTo(r + 12 * a, i + 12 * a), e.lineTo(r + 4 * a, i + 20 * a), e.lineTo(r, i + 20 * a), e.lineTo(r - 4 * a, i + 20 * a), e.lineTo(r - 12 * a, i + 12 * a), e.lineTo(r - 30 * a, i + 5 * a), e.lineTo(r - 16 * a, i - 5 * a), e.lineTo(r - 26 * a, i - 21 * a), e.lineTo(r - 8 * a, i - 17 * a), e.closePath(), e.fill()) : (e.beginPath(), e.moveTo(r, i - 30 * a), e.bezierCurveTo(r + 24 * a, i - 16 * a, r + 22 * a, i + 14 * a, r, i + 24 * a), e.bezierCurveTo(r - 22 * a, i + 14 * a, r - 24 * a, i - 16 * a, r, i - 30 * a), e.closePath(), e.fill()), e.restore(), e.strokeStyle = "rgba(255, 248, 220, 0.5)", e.lineWidth = 1.1 * a, e.beginPath(), e.moveTo(r, i - 26 * a), e.lineTo(r, i + 34 * a);
	for (let t of [
		-10,
		0,
		10
	]) e.moveTo(r, i + t * a), e.lineTo(r - 14 * a, i + (t - 8) * a), e.moveTo(r, i + t * a), e.lineTo(r + 14 * a, i + (t - 8) * a);
	return e.stroke(), [];
}
function Zo(e, t, n) {
	let r = t * .5, i = t * .52, a = t / 100;
	if (n === "holi_powder") {
		for (let t of [
			{
				ox: -12,
				oy: -8,
				r: 22,
				c: "rgba(236, 72, 153, 0.72)"
			},
			{
				ox: 14,
				oy: -6,
				r: 20,
				c: "rgba(14, 165, 233, 0.70)"
			},
			{
				ox: 2,
				oy: 12,
				r: 21,
				c: "rgba(250, 204, 21, 0.74)"
			},
			{
				ox: -10,
				oy: 10,
				r: 16,
				c: "rgba(168, 85, 247, 0.65)"
			}
		]) {
			let n = e.createRadialGradient(r + t.ox * a, i + t.oy * a, 1, r + t.ox * a, i + t.oy * a, t.r * a);
			n.addColorStop(0, t.c), n.addColorStop(1, "rgba(0,0,0,0)"), e.fillStyle = n, e.beginPath(), e.arc(r + t.ox * a, i + t.oy * a, t.r * a, 0, Math.PI * 2), e.fill();
		}
		return [];
	}
	let o = n === "lotus_blossom" ? 8 : 5;
	for (let t = 0; t < o; t++) {
		let n = -Math.PI / 2 + t * Math.PI * 2 / o;
		e.save(), e.translate(r, i), e.rotate(n);
		let s = e.createLinearGradient(0, -30 * a, 0, 0);
		s.addColorStop(0, "#fdf2f8"), s.addColorStop(.45, "#f9a8d4"), s.addColorStop(1, "#db2777"), e.fillStyle = s, e.beginPath(), e.moveTo(0, 0), e.bezierCurveTo(-11 * a, -10 * a, -10 * a, -26 * a, 0, -30 * a), e.bezierCurveTo(10 * a, -26 * a, 11 * a, -10 * a, 0, 0), e.closePath(), e.fill(), e.restore();
	}
	let s = e.createRadialGradient(r, i, 1, r, i, 8 * a);
	return s.addColorStop(0, "#fef08a"), s.addColorStop(1, "#d97706"), e.fillStyle = s, e.beginPath(), e.arc(r, i, 7.5 * a, 0, Math.PI * 2), e.fill(), [];
}
function Qo(e, t, n, r) {
	let i = t * .5, a = t * .5, o = t / 100;
	if (n === "candle_flame") {
		let t = e.createLinearGradient(i - 7 * o, a, i + 7 * o, a + 28 * o);
		return t.addColorStop(0, "#fef3c7"), t.addColorStop(.5, "#fde68a"), t.addColorStop(1, "#b45309"), e.fillStyle = t, e.beginPath(), Vo(e, i - 6 * o, a - 2 * o, 12 * o, 30 * o, 2.5 * o), e.fill(), [{
			nx: 0,
			ny: -.09,
			scale: 1.4,
			tint: "#fde047"
		}];
	}
	if (n === "heart") {
		let t = e.createRadialGradient(i - 8 * o, a - 12 * o, 2 * o, i, a, 34 * o);
		return t.addColorStop(0, "#fecdd3"), t.addColorStop(.28, "#f43f5e"), t.addColorStop(.85, "#9f1239"), t.addColorStop(1, "#4c0519"), e.save(), e.shadowColor = "rgba(244, 63, 94, 0.38)", e.shadowBlur = 5 * o, e.fillStyle = t, e.beginPath(), e.moveTo(i, a + 26 * o), e.bezierCurveTo(i - 34 * o, a + 6 * o, i - 32 * o, a - 24 * o, i, a - 8 * o), e.bezierCurveTo(i + 32 * o, a - 24 * o, i + 34 * o, a + 6 * o, i, a + 26 * o), e.closePath(), e.fill(), e.restore(), [];
	}
	if (n === "crescent_star") {
		let t = e.createLinearGradient(i - 26 * o, a - 26 * o, i + 12 * o, a + 26 * o);
		return t.addColorStop(0, "#fef08a"), t.addColorStop(.55, "#eab308"), t.addColorStop(1, "#a16207"), e.fillStyle = t, e.beginPath(), e.arc(i - 3 * o, a, 24 * o, .45, Math.PI * 2 - .45), e.arc(i + 8 * o, a - 2 * o, 19 * o, Math.PI * 2 - .55, .55, !0), e.closePath(), e.fill(), e.fillStyle = "#fef9c3", Ho(e, i + 18 * o, a - 12 * o, 5, 9 * o, 3.8 * o), e.fill(), [{
			nx: .18,
			ny: -.12,
			scale: .85,
			tint: "#fef08a"
		}];
	}
	if (n === "sun_equinox" || n === "solstice_rays") {
		let t = e.createRadialGradient(i, a, 4 * o, i, a, 44 * o);
		t.addColorStop(0, "#fffbeb"), t.addColorStop(.32, "#fcd34d"), t.addColorStop(.68, "rgba(245, 158, 11, 0.45)"), t.addColorStop(1, "rgba(0,0,0,0)"), e.fillStyle = t, e.beginPath(), e.arc(i, a, 44 * o, 0, Math.PI * 2), e.fill(), e.fillStyle = "#fbbf24", Ho(e, i, a, 12, 30 * o, 18 * o), e.fill();
		let n = e.createRadialGradient(i - 4 * o, a - 4 * o, 1, i, a, 15 * o);
		return n.addColorStop(0, "#ffffff"), n.addColorStop(.5, "#fde047"), n.addColorStop(1, "#d97706"), e.fillStyle = n, e.beginPath(), e.arc(i, a, 15 * o, 0, Math.PI * 2), e.fill(), [];
	}
	if (n === "poppy_wreath" || n === "olive_dove") {
		if (n === "poppy_wreath") {
			for (let t = 0; t < 4; t++) {
				let n = t * Math.PI / 2, r = i + Math.cos(n) * 12 * o, s = a + Math.sin(n) * 12 * o, c = e.createRadialGradient(r, s, 2 * o, r, s, 16 * o);
				c.addColorStop(0, "#ef4444"), c.addColorStop(1, "#991b1b"), e.fillStyle = c, e.beginPath(), e.arc(r, s, 15 * o, 0, Math.PI * 2), e.fill();
			}
			return e.fillStyle = "#111827", e.beginPath(), e.arc(i, a, 8 * o, 0, Math.PI * 2), e.fill(), [];
		}
		let t = e.createLinearGradient(i - 24 * o, a - 18 * o, i + 22 * o, a + 16 * o);
		return t.addColorStop(0, "#ffffff"), t.addColorStop(1, "#cbd5e1"), e.fillStyle = t, e.beginPath(), e.ellipse(i + 2 * o, a + 4 * o, 18 * o, 10 * o, -.25, 0, Math.PI * 2), e.fill(), e.beginPath(), e.moveTo(i - 2 * o, a), e.quadraticCurveTo(i - 20 * o, a - 26 * o, i - 26 * o, a - 14 * o), e.quadraticCurveTo(i - 12 * o, a - 4 * o, i - 2 * o, a + 4 * o), e.fill(), e.strokeStyle = "#16a34a", e.lineWidth = 1.6 * o, e.beginPath(), e.moveTo(i + 16 * o, a - 3 * o), e.lineTo(i + 28 * o, a - 9 * o), e.stroke(), [];
	}
	if (n === "firework_burst" || n === "tricolor_spark" || n === "bonfire_ember") {
		let t = n === "bonfire_ember" ? "#fb923c" : n === "tricolor_spark" ? "#60a5fa" : "#fde047", s = n === "bonfire_ember" ? "#ef4444" : n === "tricolor_spark" ? "#f87171" : "#38bdf8", c = e.createRadialGradient(i, a, 1, i, a, 42 * o);
		c.addColorStop(0, "#ffffff"), c.addColorStop(.28, t), c.addColorStop(.65, r ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.06)"), c.addColorStop(1, "rgba(0,0,0,0)"), e.fillStyle = c, e.beginPath(), e.arc(i, a, 42 * o, 0, Math.PI * 2), e.fill();
		for (let n = 0; n < 14; n++) {
			let r = n * Math.PI * 2 / 14, c = e.createLinearGradient(i, a, i + Math.cos(r) * 34 * o, a + Math.sin(r) * 34 * o);
			c.addColorStop(0, "#ffffff"), c.addColorStop(.45, n & 1 ? s : t), c.addColorStop(1, "rgba(0,0,0,0)"), e.strokeStyle = c, e.lineWidth = 2.1 * o, e.beginPath(), e.moveTo(i + Math.cos(r) * 4 * o, a + Math.sin(r) * 4 * o), e.lineTo(i + Math.cos(r) * 34 * o, a + Math.sin(r) * 34 * o), e.stroke(), e.fillStyle = n & 1 ? s : t, e.beginPath(), e.arc(i + Math.cos(r) * 35 * o, a + Math.sin(r) * 35 * o, 2 * o, 0, Math.PI * 2), e.fill();
		}
		return [{
			nx: 0,
			ny: 0,
			scale: .9,
			tint: t
		}];
	}
	let s = e.createLinearGradient(i - 24 * o, a - 24 * o, i + 24 * o, a + 24 * o);
	return n === "crown_star" ? (s.addColorStop(0, "#fef08a"), s.addColorStop(.5, "#f59e0b"), s.addColorStop(1, "#b45309")) : (s.addColorStop(0, "#ffffff"), s.addColorStop(.5, "#60a5fa"), s.addColorStop(1, "#ef4444")), e.fillStyle = s, Ho(e, i, a, 5, 29 * o, 12.5 * o), e.fill(), [{
		nx: 0,
		ny: 0,
		scale: .75,
		tint: "#fef9c3"
	}];
}
function $o(e, t, n, r) {
	let i = Bo(n), a = e === "menorah" ? Math.max(1, Math.min(8, Math.round(t ?? 4))) : 0, o = `${e}:${a}:${i}:${r ? "d" : "l"}`, s = Io.get(o);
	if (s) return Io.delete(o), Io.set(o, s), s;
	let c = zo(i);
	if (!c) return null;
	let l = c.getContext("2d");
	if (!l) return null;
	let u;
	switch (e) {
		case "menorah":
			u = Wo(l, i, a, r);
			break;
		case "tree_star":
			u = Go(l, i, r);
			break;
		case "pumpkin":
			u = Ko(l, i, r);
			break;
		case "kinara":
			u = qo(l, i, r);
			break;
		case "diya_lamp":
			u = Jo(l, i, r);
			break;
		case "lantern":
			u = Yo(l, i, r);
			break;
		case "autumn_leaf":
		case "maple_leaf":
		case "earth_leaf":
		case "clover":
		case "marigold_petal":
			u = Xo(l, i, e);
			break;
		case "lotus_blossom":
		case "spring_blossom":
		case "holi_powder":
			u = Zo(l, i, e);
			break;
		default: u = Qo(l, i, e, r);
	}
	let d = {
		canvas: c,
		size: i,
		flames: u
	};
	if (Io.size >= Fo) {
		let e = Io.keys().next().value;
		e && Io.delete(e);
	}
	return Io.set(o, d), d;
}
function es(e, t, n, r, i, a, o = "#fde047") {
	let s = Math.sin(i * 6.4 + a) * r * .28, c = 1 + Math.sin(i * 9.1 + a * 1.7) * .14;
	e.fillStyle = o, e.globalAlpha *= .42, e.beginPath(), e.arc(t + s * .3, n - r * .45, r * 1.8, 0, Math.PI * 2), e.fill(), e.globalAlpha = Math.min(1, e.globalAlpha * 2.1), e.fillStyle = "#fb923c", e.beginPath(), e.moveTo(t, n + r * .35), e.quadraticCurveTo(t - r * .72, n - r * .35, t + s, n - r * 1.65 * c), e.quadraticCurveTo(t + r * .72, n - r * .35, t, n + r * .35), e.fill(), e.fillStyle = "#fffbeb", e.beginPath(), e.ellipse(t + s * .35, n - r * .35, r * .32, r * .65 * c, 0, 0, Math.PI * 2), e.fill();
}
function ts(e, t) {
	let { eventId: n, variantIndex: r = 0, motif: i, x: a, y: o, size: s, alpha: c, timeSec: l, seed: u, night: d, dark: f, rotation: p = 0, spritePx: m = 96, highDetail: h = !0 } = t;
	if (c <= .01 || s <= 1) return;
	let g = n ? Po(n, r) : null;
	if (g) {
		e.save(), e.globalAlpha = Math.max(0, Math.min(1, c)), e.translate(a, o), p !== 0 && e.rotate(p);
		let t = s * 2.55;
		h && (e.shadowColor = f ? "rgba(2, 6, 23, 0.55)" : "rgba(15, 23, 42, 0.24)", e.shadowBlur = Math.max(4, t * .14), e.shadowOffsetY = Math.max(1.5, t * .04)), e.drawImage(g, -t * .5, -t * .5, t, t), e.restore();
		return;
	}
	let _ = $o(i, d, m, f);
	e.save(), e.globalAlpha = Math.max(0, Math.min(1, c)), e.translate(a, o), p !== 0 && e.rotate(p);
	let v = s * 2.25;
	if (_) {
		if (e.drawImage(_.canvas, -v * .5, -v * .5, v, v), h && _.flames.length > 0) {
			let t = Math.max(1.8, v * .036);
			for (let n = 0; n < _.flames.length; n++) {
				let r = _.flames[n];
				r && (e.save(), es(e, r.nx * v, r.ny * v, t * r.scale, l, u + n * 1.93, r.tint), e.restore());
			}
		}
	} else e.fillStyle = t.accent || "#fbbf24", e.beginPath(), e.arc(0, 0, s * .45, 0, Math.PI * 2), e.fill();
	e.restore();
}
// \0wfx-host-react
var ns = globalThis.__WFX_HOST_REACT__?.React;
if (!ns) throw Error("[weather-fx-runtime] Host React missing on globalThis.__WFX_HOST_REACT__");
var { Children: rs, Component: is, Fragment: as, Profiler: os, PureComponent: ss, StrictMode: cs, Suspense: ls, cloneElement: us, createContext: ds, createElement: fs, createRef: ps, forwardRef: ms, isValidElement: hs, lazy: gs, memo: _s, startTransition: vs, use: ys, useActionState: bs, useCallback: q, useContext: xs, useDebugValue: Ss, useDeferredValue: Cs, useEffect: J, useId: ws, useImperativeHandle: Ts, useInsertionEffect: Es, useLayoutEffect: Ds, useMemo: Y, useOptimistic: Os, useReducer: ks, useRef: X, useState: Z, useSyncExternalStore: As, useTransition: js, version: Ms } = ns, Ns = globalThis.__WFX_HOST_REACT__?.jsxRuntime;
if (!Ns) throw Error("[weather-fx-runtime] Host jsxRuntime missing on globalThis.__WFX_HOST_REACT__");
var { Fragment: Ps, jsx: Q, jsxs: $ } = Ns;
Ns.jsxDEV ?? Ns.jsx;
// src/react/LocationContext.tsx
var Fs = 216e5, Is = ds(null);
function Ls(e) {
	try {
		let t = sessionStorage.getItem(e);
		if (!t) return null;
		let n = JSON.parse(t);
		return !n.savedAt || !n.location ? null : Date.now() - n.savedAt > Fs ? (sessionStorage.removeItem(e), null) : Ve(n.location.lat, n.location.lon) ? n.location : null;
	} catch {
		return null;
	}
}
function Rs(e, t) {
	try {
		sessionStorage.setItem(e, JSON.stringify({
			savedAt: Date.now(),
			location: t
		}));
	} catch {}
}
function zs(e) {
	try {
		sessionStorage.removeItem(e);
	} catch {}
}
function Bs(e) {
	return new Promise((t, n) => {
		navigator.geolocation.getCurrentPosition(t, n, e);
	});
}
function Vs({ children: e, hostLocation: t, enableViewerLocation: n = !0, proxyUrl: r, storagePrefix: i = "wfx", mergeRadiusMiles: a = 1.5, disableRemoteLookup: o = !1 }) {
	let s = `${i}-loc-override`, [c, l] = Z(() => {
		if (t && t.lat != null && t.lon != null && Ve(t.lat, t.lon)) {
			let e = t.city || (t.name ? t.name.split(",")[0].trim() : ""), n = t.region || (t.name && t.name.includes(",") ? t.name.split(",")[1].trim() : ""), r = (t.country || "US").toUpperCase();
			return {
				name: t.name || `${e}${n ? `, ${n}` : ""}`,
				shortName: t.shortName,
				city: e,
				region: n,
				country: r,
				postal: t.postal,
				abbr: t.shortName || Ye(e, r),
				lat: t.lat,
				lon: t.lon,
				timeZone: t.timeZone,
				isPrecise: !0,
				isVpn: !1,
				org: "",
				source: "configured",
				confidence: "high"
			};
		}
		return null;
	}), [u, d] = Z(() => n ? Ls(s) : null), [f, p] = Z(() => !!(t?.query || t?.autoDetect)), [m, h] = Z(() => !Ls(s)), g = !o && f, _ = !o && n && m, [v, y] = Z(!1), [b, x] = Z(!1), [S, C] = Z(!1), [w, T] = Z(null), [E, D] = Z(() => typeof navigator < "u" && "geolocation" in navigator ? "prompt" : "unsupported"), O = X(!1), ee = q(async (e) => {
		if (!O.current && n) {
			if (typeof navigator > "u" || !("geolocation" in navigator)) D("unsupported"), x(!0), e && T("Your browser does not support location access. Enter a ZIP or city instead.");
			else {
				O.current = !0, C(!0), T(null);
				try {
					let e;
					try {
						e = await Bs({
							enableHighAccuracy: !0,
							timeout: 1e4,
							maximumAge: 6e4
						});
					} catch (t) {
						if (t?.code === 1) throw t;
						e = await Bs({
							enableHighAccuracy: !1,
							timeout: 8e3,
							maximumAge: 3e5
						});
					}
					let t = e.coords.latitude, n = e.coords.longitude;
					if (!Ve(t, n)) throw Error("Invalid coordinates");
					x(!1), D("granted");
					let i = {
						name: "Pinpointing town...",
						city: "",
						region: "",
						country: "US",
						abbr: "GPS",
						lat: t,
						lon: n,
						isPrecise: !0,
						isVpn: !1,
						org: "",
						source: "gps",
						confidence: "high",
						accuracyM: Math.round(e.coords.accuracy || 50),
						uncertain: !1
					};
					d((e) => ({
						...i,
						name: e?.source === "gps" ? e.name : i.name
					})), h(!1);
					let a = o ? null : await nt(t, n, { proxyUrl: r }), c = a ? {
						...i,
						name: a.name,
						city: a.city,
						region: a.region,
						country: a.country,
						postal: a.postal,
						abbr: Ye(a.city, a.country)
					} : {
						...i,
						name: `${t.toFixed(2)}, ${n.toFixed(2)}`,
						abbr: "GPS"
					};
					d(c), Rs(s, c);
				} catch (t) {
					t?.code === 1 ? (x(!0), D("denied"), e && T("Location permission blocked in browser settings. Enter a ZIP or city instead.")) : e && T("Could not get a GPS fix right now. Try again or enter a ZIP or city.");
				} finally {
					O.current = !1, C(!1), h(!1);
				}
			}
		}
	}, [
		o,
		n,
		s,
		r
	]), k = q(() => {
		o || (t && (p(!0), it(t, { proxyUrl: r }).then((e) => {
			e && l(e), p(!1);
		})), n && (r && et(r).then((e) => y(e)), Ls(s) || (h(!0), tt({ proxyUrl: r }).then((e) => {
			d((t) => t && (t.source === "gps" || t.source === "manual") ? t : e), h(!1);
		}))));
	}, [
		o,
		n,
		t,
		s,
		r
	]);
	J(() => {
		let e = !0;
		if (o) return () => {
			e = !1;
		};
		t && it(t, { proxyUrl: r }).then((t) => {
			e && (t && l(t), p(!1));
		}), n && (r && et(r).then((t) => {
			e && y(t);
		}), Ls(s) || tt({ proxyUrl: r }).then((t) => {
			e && (d((e) => e && (e.source === "gps" || e.source === "manual") ? e : t), h(!1));
		}), typeof navigator < "u" && "permissions" in navigator && navigator.permissions?.query && navigator.permissions.query({ name: "geolocation" }).then((t) => {
			if (!e) return;
			let n = () => {
				if (!e) return;
				let n = t.state;
				D(n), n === "denied" ? x(!0) : n === "granted" ? (x(!1), Ls(s) || ee(!1)) : x(!1);
			};
			n(), t.onchange = n;
		}).catch(() => {}));
		let i = (e) => {
			e.persisted && k();
		};
		return window.addEventListener("pageshow", i), () => {
			e = !1, window.removeEventListener("pageshow", i);
		};
	}, [
		o,
		n,
		t,
		s,
		r,
		k,
		ee
	]);
	let A = q(() => {
		ee(!0);
	}, [ee]), j = q(async (e) => {
		let t = e.trim();
		if (t.length < 2) return {
			ok: !1,
			error: "Enter a ZIP code or City, ST."
		};
		let n = await rt(t, { proxyUrl: r });
		return n ? (d(n), T(null), Rs(s, n), { ok: !0 }) : {
			ok: !1,
			error: "Location not found. Try a 5-digit ZIP or City, ST."
		};
	}, [s, r]), M = q(() => {
		zs(s), T(null), !n || o ? d(null) : (h(!0), tt({ proxyUrl: r }).then((e) => {
			d(e), h(!1);
		}));
	}, [
		o,
		n,
		s,
		r
	]), te = Y(() => !c || !u ? null : Ue(c, u), [c, u]), ne = Y(() => Qe(c, u, a), [
		c,
		u,
		a
	]), N = Y(() => ({
		host: c,
		viewer: u,
		distanceMiles: te,
		isNearHost: ne,
		onHostLan: v,
		loadingHost: g,
		loadingViewer: _,
		locatingPrecise: S,
		preciseDenied: b,
		preciseError: w,
		permissionState: E,
		proxyUrl: r,
		requestPrecise: A,
		setManualLocation: j,
		clearViewerOverride: M,
		refreshLocations: k
	}), [
		c,
		u,
		te,
		ne,
		v,
		g,
		_,
		S,
		b,
		w,
		E,
		r,
		A,
		j,
		M,
		k
	]);
	return /* @__PURE__ */ Q(Is.Provider, {
		value: N,
		children: e
	});
}
function Hs(e) {
	return xs(Is) ? /* @__PURE__ */ Q(Ps, { children: e.children }) : /* @__PURE__ */ Q(Vs, { ...e });
}
function Us() {
	return xs(Is);
}
function Ws() {
	let e = xs(Is);
	if (!e) throw Error("useWeatherLocation must be used inside <LocationProvider> or <AtmosphereProvider>");
	return e;
}
// src/react/useIsDark.ts
function Gs() {
	if (typeof document > "u") return !0;
	let e = document.documentElement, t = document.body, n = e.getAttribute("data-theme") ?? e.getAttribute("data-color-scheme"), r = t?.getAttribute("data-theme") ?? t?.getAttribute("data-color-scheme");
	if (e.classList.contains("dark") || t?.classList.contains("dark") || n === "dark" || r === "dark") return !0;
	if (e.classList.contains("light") || t?.classList.contains("light") || n === "light" || r === "light") return !1;
	if (typeof window < "u" && typeof window.getComputedStyle == "function") {
		for (let n of [e, t]) {
			if (!n) continue;
			let e = window.getComputedStyle(n).backgroundColor.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?/i);
			if (!e) continue;
			let t = e[4] === void 0 ? 1 : Number(e[4]);
			if (!Number.isFinite(t) || t <= .1) continue;
			let r = Number(e[1]), i = Number(e[2]), a = Number(e[3]);
			return (.2126 * r + .7152 * i + .0722 * a) / 255 < .45;
		}
		if (typeof window.matchMedia == "function") return window.matchMedia("(prefers-color-scheme: dark)").matches;
	}
	return !0;
}
function Ks() {
	let [e, t] = Z(Gs);
	return J(() => {
		let e = document.documentElement, n = document.body, r = () => t(Gs());
		r();
		let i = new MutationObserver(r);
		i.observe(e, {
			attributes: !0,
			attributeFilter: [
				"class",
				"data-theme",
				"data-color-scheme",
				"style"
			]
		}), n && i.observe(n, {
			attributes: !0,
			attributeFilter: [
				"class",
				"data-theme",
				"data-color-scheme",
				"style"
			]
		});
		let a = typeof window < "u" && typeof window.matchMedia == "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
		return a && typeof a.addEventListener == "function" && a.addEventListener("change", r), () => {
			i.disconnect(), a && typeof a.removeEventListener == "function" && a.removeEventListener("change", r);
		};
	}, []), e;
}
// src/react/AtmosphereContext.tsx
var qs = {
	lat: 40.4406,
	lon: -79.9959,
	name: "Local Weather",
	timeZone: "America/New_York"
}, Js = ds(null);
function Ys(e) {
	if (!e) return null;
	let t = e.toLowerCase().trim();
	return t === "auto" ? "auto" : t === "1" || t === "2" || t === "3" || t === "4" ? Number(t) : null;
}
function Xs(e) {
	if (!e) return null;
	let t = e.toLowerCase().trim();
	if (t === "auto") return "auto";
	let n = Number(t);
	if (!Number.isFinite(n)) return null;
	let r = n > 1.01 ? n / 100 : n;
	return Math.max(.05, Math.min(1, Number(r.toFixed(3))));
}
function Zs(e) {
	if (!e) return null;
	let t = e.toLowerCase().trim();
	if (t === "auto") return "auto";
	let n = Number(t);
	return Number.isFinite(n) ? Math.max(20, Math.min(100, Math.round(n))) : null;
}
function Qs(e) {
	if (!e) return null;
	let t = e.toLowerCase().trim();
	if (t === "auto") return "auto";
	let n = Number(t);
	return Number.isFinite(n) ? (Math.round(n) % 360 + 360) % 360 : null;
}
function $s(e) {
	if (!e) return null;
	let t = e.toLowerCase().trim();
	return t === "auto" || t === "none" || t === "urban_haze" || t === "wildfire_smoke" || t === "blowing_dust" || t === "pollen" ? t : null;
}
function ec(e) {
	if (!e) return null;
	let t = e.toLowerCase().trim();
	return t === "auto" || t === "none" || t === "rainbow" || t === "halo" || t === "aurora" ? t : null;
}
function tc() {
	if (typeof window > "u") return {
		wx: null,
		power: null,
		intensity: null,
		humidity: null,
		windDir: null,
		aerosol: null,
		optics: null,
		event: null,
		holidayDisplay: null,
		basinLevel: null,
		night: void 0,
		demo: null,
		perf: null,
		tilt: null
	};
	let e = new URLSearchParams(window.location.search), t = null, n = e.get("wx")?.toLowerCase().trim();
	if (n === "auto" || n === "off") t = n;
	else if (Ne(n)) t = n;
	else {
		let n = e.get("frost")?.toLowerCase().trim();
		n === "on" || n === "max" ? t = "frost" : n === "off" && (t = "off");
	}
	let r = Ys(e.get("power") ?? e.get("level")), i = Xs(e.get("intensity")), a = Zs(e.get("rh") ?? e.get("humidity")), o = Qs(e.get("windDir")), s = $s(e.get("aerosol")), c = ec(e.get("optics")), l = Bt(e.get("event")), u, d = e.get("night");
	if (d) {
		let e = Number(d);
		Number.isFinite(e) && e >= 1 && e <= 8 && (u = Math.round(e));
	}
	let f = e.get("holidayDisplay")?.toLowerCase().trim() ?? e.get("holiday")?.toLowerCase().trim(), p = Nt(f) ? f : null, m = (e.get("wfxBasin") ?? e.get("basin"))?.toLowerCase().trim(), h = fa(m) ? m : null, g = (e.get("wfxDemo") ?? e.get("wfx_demo"))?.toLowerCase().trim(), _ = g === "1" || g === "true" ? !0 : g === "0" || g === "false" ? !1 : null, v = (e.get("wfxPerf") ?? e.get("perf"))?.toLowerCase().trim(), y = v === "auto" ? "auto" : io.includes(v) ? v : null, b = e.get("wfxTilt") ?? e.get("tilt"), x = null;
	if (b !== null && b.trim() !== "") {
		let e = Number(b.trim());
		Number.isFinite(e) && (x = Math.max(-180, Math.min(180, e)));
	}
	return {
		wx: t,
		power: r,
		intensity: i,
		humidity: a,
		windDir: o,
		aerosol: s,
		optics: c,
		event: l,
		holidayDisplay: p,
		basinLevel: h,
		night: u,
		demo: _,
		perf: y,
		tilt: x
	};
}
function nc({ children: e, location: t = qs, proxyUrl: n, storagePrefix: r = "wfx", defaultMode: i = "auto", defaultWx: a = "auto", defaultPower: o = "auto", defaultHolidayDisplay: s = "ephemeral", defaultBasinLevel: c = "low", holidayCategories: l, holidayWintryBoost: u = !1, disableRemoteWeather: d = !1, hostLocation: f, enableViewerLocation: p = !0, mergeRadiusMiles: m = 1.5, disableLocationLookup: h = !1, demo: v = !1, performanceTier: b, defaultPerformanceTier: x = "auto", commercialLicenseKey: C }) {
	let w = `${r}-atmosphere-mode`, T = `${r}-atmosphere-wx`, E = `${r}-atmosphere-power`, A = `${r}-atmosphere-intensity`, M = `${r}-atmosphere-rh`, te = `${r}-atmosphere-winddir`, ne = `${r}-atmosphere-aerosol`, N = `${r}-atmosphere-optics`, re = `${r}-atmosphere-event`, ie = `${r}-holiday-display`, P = `${r}-basin-level`, F = `${r}-basin-method`, I = `${r}-event-badge-dismissed`, L = `${r}-perf-tier`, [R] = Z(() => {
		let e = b ?? x ?? "auto", t = tc();
		if (t.perf) e = t.perf;
		else if (!b) try {
			let t = localStorage.getItem(L);
			(t === "auto" || io.includes(t)) && (e = t);
		} catch {}
		return new Co(e);
	}), [ae, oe] = Z(() => R.getSnapshot());
	J(() => (cn(R.getProfile().frostVariants), R.subscribe(() => {
		let e = R.getSnapshot();
		cn(e.profile.frostVariants), oe(e);
	})), [R]), J(() => {
		b !== void 0 && R.setSetting(b);
	}, [b, R]);
	let se = q((e) => {
		R.setSetting(e);
		try {
			localStorage.setItem(L, e);
		} catch {}
	}, [R, L]), [ce, le] = Z(() => /* @__PURE__ */ new Date()), [z, ue] = Z({ available: !1 }), [de, fe] = Z(() => {
		if (tc().wx === "off") return "off";
		try {
			let e = localStorage.getItem(w);
			if (e === "off" || e === "auto") return e;
		} catch {}
		return i;
	}), [B, pe] = Z(() => {
		let e = tc();
		if (e.wx) return e.wx;
		try {
			let e = sessionStorage.getItem(T);
			if (e === "auto" || e === "off" || Ne(e)) return e;
		} catch {}
		return a;
	}), [he, ge] = Z(() => {
		let e = tc();
		if (e.power) return e.power;
		if (e.wx && e.wx !== "auto" && e.wx !== "off") return 2;
		try {
			let e = Ys(sessionStorage.getItem(E));
			if (e) return e;
		} catch {}
		return o;
	}), [ve, ye] = Z(() => {
		let e = tc();
		if (e.event) return e.event;
		try {
			let e = Bt(sessionStorage.getItem(re));
			if (e) return e;
		} catch {}
		return "auto";
	}), [be] = Z(() => tc().night), [xe] = Z(() => tc().demo), Se = !!(xe ?? v), [Ce, we] = Z(() => {
		let e = tc();
		if (e.intensity != null) return e.intensity;
		try {
			let e = Xs(sessionStorage.getItem(A));
			if (e != null) return e;
		} catch {}
		return "auto";
	}), [Te, Ee] = Z(() => {
		let e = tc();
		if (e.humidity != null) return e.humidity;
		try {
			let e = Zs(sessionStorage.getItem(M));
			if (e != null) return e;
		} catch {}
		return "auto";
	}), [De, Oe] = Z(() => {
		let e = tc();
		if (e.windDir != null) return e.windDir;
		try {
			let e = Qs(sessionStorage.getItem(te));
			if (e != null) return e;
		} catch {}
		return "auto";
	}), [ke, Ae] = Z(() => {
		let e = tc();
		if (e.aerosol != null) return e.aerosol;
		try {
			let e = $s(sessionStorage.getItem(ne));
			if (e != null) return e;
		} catch {}
		return "auto";
	}), [je, Me] = Z(() => {
		let e = tc();
		if (e.optics != null) return e.optics;
		try {
			let e = ec(sessionStorage.getItem(N));
			if (e != null) return e;
		} catch {}
		return "auto";
	}), Le = X(null), Re = q((e) => {
		Le.current = e;
	}, []), ze = q((e) => {
		Le.current?.(e);
	}, []), [Ve, He] = Z(() => {
		let e = tc();
		if (e.basinLevel) return e.basinLevel;
		try {
			let e = localStorage.getItem(P);
			if (fa(e)) return e;
		} catch {}
		return fa(c) ? c : "low";
	}), Ue = q((e) => {
		let t = fa(e) ? e : "low";
		He(t);
		try {
			localStorage.setItem(P, t);
		} catch {}
	}, [P]), We = X(null), [Ge, Ke] = Z(null), [qe, Je] = Z(() => {
		try {
			let e = localStorage.getItem(F);
			if (Di(e)) return e;
		} catch {}
		return "auto";
	}), Ye = q((e) => {
		let t = e === "auto" ? "auto" : Di(e) ? e : "auto";
		Je(t);
		try {
			t === "auto" ? localStorage.removeItem(F) : localStorage.setItem(F, t);
		} catch {}
		let n = We.current;
		if (n) {
			if (t === "auto") n.setPreferredClearingMethod(n.getHudState().mode, "auto");
			else {
				let e = Ei(t);
				e && n.setPreferredClearingMethod(e.mode, e.id);
			}
		}
	}, [F]), Xe = q((e) => {
		Ke(e);
	}, []), Ze = q((e) => {
		We.current = e, Ke(e ? e.getHudState() : null);
	}, []), Qe = X(null), [$e, et] = Z(() => tc().tilt), [tt, nt] = Z(() => ({
		active: $e !== null || zn.active,
		permission: zn.permission
	}));
	J(() => {
		let e = new er();
		Qe.current = e, e.start();
		let t = e.subscribe((e) => {
			nt((t) => t.active === e.active && t.permission === e.permission ? t : {
				active: e.active,
				permission: e.permission
			});
		});
		return () => {
			t(), e.stop(), Qe.current === e && (Qe.current = null);
		};
	}, []), J(() => {
		Qe.current?.setSimulatedTilt($e);
	}, [$e]);
	let rt = q((e) => {
		et(e === null || !Number.isFinite(e) ? null : Math.max(-180, Math.min(180, Math.round(e))));
	}, []), it = q(() => Qe.current?.getState() ?? zn, []), at = q(async () => await Qe.current?.requestPermission() ?? "unsupported", []), ot = q((e) => {
		Qe.current && Qe.current.getState().permission === "prompt" && Qe.current.requestPermission();
		let t = We.current;
		t && (typeof window < "u" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? !1) ? t.clearInstantReducedMotion() : t.triggerClear(e));
	}, []), st = q((e) => {
		Qe.current && Qe.current.getState().permission === "prompt" && Qe.current.requestPermission(), We.current?.triggerDemoFill(e);
	}, []), [ct, lt] = Z(0), ut = q(() => {
		lt((e) => e + 1);
	}, []), [dt, ft] = Z(() => {
		let e = tc();
		if (e.holidayDisplay) return e.holidayDisplay;
		try {
			let e = sessionStorage.getItem(ie);
			if (Nt(e)) return e;
		} catch {}
		return "auto";
	}), [pt, mt] = Z(() => {
		let e = tc();
		if (e.event && e.event !== "none" || e.wx && e.wx !== "auto" && e.wx !== "off") return !1;
		try {
			return sessionStorage.getItem(I) === "1";
		} catch {
			return !1;
		}
	}), [ht, gt] = Z(() => 2026), _t = q(() => {
		gt((e) => e + 7919 | 0 || 2026);
	}, []), vt = Ks();
	J(() => {
		let e = window.setInterval(() => le(/* @__PURE__ */ new Date()), 3e5);
		return () => window.clearInterval(e);
	}, []), J(() => {
		if (d) return;
		let e = !1, r = async () => {
			let r = await Tn({
				lat: t.lat,
				lon: t.lon,
				...t.name ? { name: t.name } : {},
				...t.timeZone ? { timeZone: t.timeZone } : {},
				...n ? { proxyUrl: n } : {}
			});
			!e && r && ue(r);
		};
		r();
		let i = window.setInterval(() => void r(), 3e5);
		return () => {
			e = !0, window.clearInterval(i);
		};
	}, [
		d,
		t.lat,
		t.lon,
		t.name,
		t.timeZone,
		n
	]);
	let yt = q((e) => {
		fe(e);
		try {
			localStorage.setItem(w, e);
		} catch {}
	}, [w]), bt = q((e) => {
		if (e === "off") {
			yt("off"), pe("auto");
			try {
				sessionStorage.removeItem(T);
			} catch {}
		} else {
			yt("auto"), pe(e), e !== "auto" && mt(!1);
			try {
				e === "auto" ? sessionStorage.removeItem(T) : sessionStorage.setItem(T, e);
			} catch {}
		}
	}, [yt, T]), xt = q((e) => {
		yt("auto"), ge(e);
		try {
			e === "auto" ? sessionStorage.removeItem(E) : sessionStorage.setItem(E, String(e));
		} catch {}
	}, [yt, E]), St = q((e) => {
		yt("auto");
		let t = Array.isArray(e) ? e.length > 0 ? e : "none" : e;
		ye(t), t !== "none" && mt(!1);
		try {
			t === "auto" ? sessionStorage.removeItem(re) : t === "none" ? sessionStorage.setItem(re, "none") : sessionStorage.setItem(re, t.join(",")), t !== "none" && sessionStorage.removeItem(I);
		} catch {}
	}, [
		yt,
		re,
		I
	]), Ct = q((e) => {
		St(e === "auto" || e === "none" ? e : [e]);
	}, [St]), wt = q((e) => {
		yt("auto");
		let t = e === "auto" ? "auto" : Math.max(.05, Math.min(1, Number(e.toFixed(3))));
		we(t);
		try {
			t === "auto" ? sessionStorage.removeItem(A) : sessionStorage.setItem(A, String(t));
		} catch {}
	}, [yt, A]), Tt = q((e) => {
		yt("auto");
		let t = e === "auto" ? "auto" : Math.max(20, Math.min(100, Math.round(e)));
		Ee(t);
		try {
			t === "auto" ? sessionStorage.removeItem(M) : sessionStorage.setItem(M, String(t));
		} catch {}
	}, [yt, M]), Et = q((e) => {
		yt("auto");
		let t = e === "auto" ? "auto" : (Math.round(e) % 360 + 360) % 360;
		Oe(t);
		try {
			t === "auto" ? sessionStorage.removeItem(te) : sessionStorage.setItem(te, String(t));
		} catch {}
	}, [yt, te]), Dt = q((e) => {
		yt("auto"), Ae(e);
		try {
			e === "auto" ? sessionStorage.removeItem(ne) : sessionStorage.setItem(ne, e);
		} catch {}
	}, [yt, ne]), Ot = q((e) => {
		yt("auto"), Me(e);
		try {
			e === "auto" ? sessionStorage.removeItem(N) : sessionStorage.setItem(N, e);
		} catch {}
	}, [yt, N]), kt = q(() => {
		yt("auto"), pe("auto"), ge("auto"), we("auto"), Ee("auto"), Oe("auto"), Ae("auto"), Me("auto"), ye("auto"), ft("auto"), mt(!1);
		try {
			sessionStorage.removeItem(T), sessionStorage.removeItem(E), sessionStorage.removeItem(A), sessionStorage.removeItem(M), sessionStorage.removeItem(te), sessionStorage.removeItem(ne), sessionStorage.removeItem(N), sessionStorage.removeItem(re), sessionStorage.removeItem(ie), sessionStorage.removeItem(I);
		} catch {}
	}, [
		yt,
		T,
		E,
		A,
		M,
		te,
		ne,
		N,
		re,
		ie,
		I
	]), At = q((e) => {
		ft(e), (e === "pill" || e === "both") && mt(!1);
		try {
			e === "auto" ? sessionStorage.removeItem(ie) : sessionStorage.setItem(ie, e);
		} catch {}
	}, [ie]), jt = dt === "auto" ? s : dt, Mt = q(() => {
		mt(!0);
		try {
			sessionStorage.setItem(I, "1");
		} catch {}
	}, [I]), V = de !== "off" && B !== "off", Pt = Y(() => kn(ce), [ce]), Ft = Y(() => An(ce, t.lat, t.lon), [
		ce,
		t.lat,
		t.lon
	]), It = Y(() => V ? Kt(ce, ve, be, t.timeZone, l ? { categories: l } : void 0) : {
		active: [],
		upcoming: [],
		related: [],
		seasonLabel: ""
	}, [
		V,
		ce,
		ve,
		be,
		t.timeZone,
		l
	]), Lt = It.active, Rt = It.upcoming, zt = It.related, Ht = Lt[0] ?? null, Ut = q((e) => {
		yt("auto"), ye((n) => {
			let r = n === "none" ? [] : n === "auto" ? Vt(ce, "auto", be, t.timeZone).map((e) => e.id) : n, i = r.includes(e) ? r.filter((t) => t !== e) : [...r, e], a = i.length > 0 ? i : "none";
			try {
				a === "none" ? sessionStorage.setItem(re, "none") : sessionStorage.setItem(re, a.join(",")), sessionStorage.removeItem(I);
			} catch {}
			return a;
		}), mt(!1);
	}, [
		yt,
		ce,
		be,
		t.timeZone,
		re,
		I
	]), Wt = Y(() => ve === "auto" || ve === "none" ? ve : ve[0] ?? "none", [ve]), Gt = Y(() => Be(z, Lt, { holidayWintryBoost: u }), [
		z,
		Lt,
		u
	]), H = Y(() => V ? B === "auto" ? Gt.condition : B : "clear", [
		V,
		B,
		Gt.condition
	]), qt = Y(() => V ? Ce === "auto" ? he === "auto" ? B === "auto" ? Gt.intensity : Ie(2) : Ie(he) : Ce : 0, [
		V,
		Ce,
		he,
		B,
		Gt.intensity
	]), Jt = Y(() => Fe(qt), [qt]), Yt = Y(() => V ? Ce === "auto" ? he === "auto" ? B === "auto" ? Gt.power : 2 : he : qt >= .84 ? 4 : qt >= .56 ? 3 : qt >= .28 ? 2 : 1 : 1, [
		V,
		Ce,
		qt,
		he,
		B,
		Gt.power
	]), Xt = z.available ? z.isDay !== !1 : Ft !== "night" && Ft !== "pre-dawn" && Ft !== "dusk", Zt = Y(() => V ? Pe(H, Yt, Xt) : "Off", [
		V,
		H,
		Yt,
		Xt
	]), Qt = Y(() => V ? B === "auto" && he === "auto" && Ce === "auto" ? {
		frostPower: Gt.frostPower,
		glazePower: Gt.glazePower,
		frostLevel: Gt.frostLevel
	} : Nn(H, Yt, qt) : {
		frostPower: 0,
		glazePower: 0,
		frostLevel: 0
	}, [
		V,
		B,
		he,
		Ce,
		Gt,
		H,
		Yt,
		qt
	]), $t = Y(() => {
		let e = z.windMph ?? 6, t = H === "wind" ? e + Yt * 11 : H === "storm" || H === "hail" ? Math.max(e, 10 + Yt * 9) : H === "snow" && Yt >= 3 ? Math.max(e, 12 + (Yt - 2) * 8) : e;
		return {
			active: V && Qt.frostPower > 0,
			level: Qt.frostLevel,
			tier: Zt,
			snowing: H === "snow" || H === "sleet",
			windMph: t
		};
	}, [
		V,
		Qt.frostPower,
		Qt.frostLevel,
		Zt,
		H,
		Yt,
		z.windMph
	]), en = Y(() => B === "auto" && z.available && typeof z.tempF == "number" ? z.tempF : H === "snow" || H === "freezing_rain" || H === "sleet" ? 31 - qt * 26 : H === "frost" || H === "freezing_fog" ? 44 - qt * 52 : H === "heat" ? 84 + qt * 22 : 57, [
		B,
		z.available,
		z.tempF,
		H,
		qt
	]), tn = Y(() => {
		if (Te !== "auto") return Te;
		if (B === "auto" && z.available && typeof z.humidity == "number") return Math.max(5, Math.min(100, Math.round(z.humidity)));
		switch (H) {
			case "fog": return 95;
			case "freezing_fog": return 94;
			case "freezing_rain":
			case "rain": return 90;
			case "storm":
			case "hail": return 89;
			case "snow":
			case "sleet": return 84;
			case "frost": return 82;
			case "heat": return 76;
			case "haze": return 74;
			case "cloudy": return 68;
			default: return 52;
		}
	}, [
		Te,
		B,
		z.available,
		z.humidity,
		H
	]), nn = Y(() => me(en, tn, $t.windMph), [
		en,
		tn,
		$t.windMph
	]), rn = Y(() => De === "auto" ? B === "auto" && z.available && typeof z.windDirectionDeg == "number" ? z.windDirectionDeg : Gt.windDirectionDeg : De, [
		De,
		B,
		z.available,
		z.windDirectionDeg,
		Gt.windDirectionDeg
	]), an = Y(() => ke === "auto" ? B === "auto" && z.available ? Gt.aerosolRegime : H === "haze" ? qt >= .72 ? "wildfire_smoke" : "urban_haze" : "none" : ke, [
		ke,
		B,
		z.available,
		Gt.aerosolRegime,
		H,
		qt
	]), on = Y(() => {
		let e = new Set(B === "auto" && z.available ? Gt.secondaryHazards : []);
		return an === "wildfire_smoke" ? e.add("wildfire_smoke") : an === "blowing_dust" ? e.add("blowing_dust") : an === "pollen" && e.add("pollen_drift"), (H === "snow" || H === "sleet") && $t.windMph >= 22 && e.add("blowing_snow"), $t.windMph >= 18 && H !== "wind" && e.add("high_wind"), [...e];
	}, [
		B,
		z.available,
		Gt.secondaryHazards,
		an,
		H,
		$t.windMph
	]), sn = Y(() => g(ce, t.lat, t.lon), [
		ce,
		t.lat,
		t.lon
	]), ln = Y(() => _(ce, t.lat, t.lon), [
		ce,
		t.lat,
		t.lon
	]), un = Y(() => B === "auto" && z.available && typeof z.cloudCover == "number" ? z.cloudCover : H === "cloudy" || H === "fog" || H === "freezing_fog" || H === "storm" || H === "snow" ? 86 : H === "rain" || H === "freezing_rain" || H === "hail" || H === "sleet" ? 74 : 18, [
		B,
		z.available,
		z.cloudCover,
		H
	]), dn = Y(() => B === "auto" && z.available && typeof z.shortwaveWm2 == "number" ? z.shortwaveWm2 : sn.isDay ? Math.round(Math.max(0, Math.sin(Math.max(0, sn.elevationDeg) * Math.PI / 180) * 860 * (1 - un / 100 * .72))) : 0, [
		B,
		z.available,
		z.shortwaveWm2,
		sn.isDay,
		sn.elevationDeg,
		un
	]), pn = B === "auto" && z.available && typeof z.surfacePressureHpa == "number" ? z.surfacePressureHpa : Gt.pressureHpa, mn = Y(() => D(en), [en]), hn = Y(() => ee(mn, pn, tn), [
		mn,
		pn,
		tn
	]), gn = Y(() => Number(O(k(mn, tn)).toFixed(1)), [mn, tn]), _n = Y(() => j({
		tempF: en,
		rhPct: tn,
		cloudCoverPct: un,
		windMph: $t.windMph,
		shortwaveWm2: dn,
		isDay: sn.isDay
	}), [
		en,
		tn,
		un,
		$t.windMph,
		dn,
		sn.isDay
	]), vn = Y(() => _e(en, tn, $t.windMph, dn), [
		en,
		tn,
		$t.windMph,
		dn
	]), yn = Y(() => B === "auto" && z.available && typeof z.visibilityM == "number" ? Number(Math.max(.05, z.visibilityM / 1e3).toFixed(2)) : H === "fog" || H === "freezing_fog" ? Number(Math.max(.12, 1.4 - qt * 1.15).toFixed(2)) : H === "snow" && qt >= .72 ? Number(Math.max(.18, 2.2 - qt * 1.8).toFixed(2)) : H === "haze" || an === "wildfire_smoke" || an === "blowing_dust" ? Number(Math.max(.8, 10 - qt * 8).toFixed(2)) : 16, [
		B,
		z.available,
		z.visibilityM,
		H,
		qt,
		an
	]), bn = Y(() => y({
		solarElevDeg: sn.elevationDeg,
		rhPct: tn,
		cloudCoverPct: un,
		lunarIllumination: ln.illumination,
		isSmoke: an === "wildfire_smoke",
		isDust: an === "blowing_dust"
	}), [
		sn.elevationDeg,
		tn,
		un,
		ln.illumination,
		an
	]), xn = Y(() => {
		let e = S({
			solarElevDeg: sn.elevationDeg,
			lunarElevDeg: ln.elevationDeg,
			lunarIllumination: ln.illumination,
			lat: t.lat,
			cloudCoverPct: un,
			tempC: mn,
			isRaining: H === "rain" || H === "storm",
			isFreezingFog: H === "freezing_fog",
			isFrost: H === "frost" || H === "snow",
			date: ce
		});
		return je === "none" ? {
			rainbowStrength: 0,
			iceHaloStrength: 0,
			auroraStrength: 0,
			crepuscularStrength: 0,
			meteorShower: null
		} : je === "rainbow" ? {
			...e,
			rainbowStrength: .9
		} : je === "halo" ? {
			...e,
			iceHaloStrength: .9
		} : je === "aurora" ? {
			...e,
			auroraStrength: .92
		} : e;
	}, [
		sn.elevationDeg,
		ln.elevationDeg,
		ln.illumination,
		t.lat,
		un,
		mn,
		H,
		ce,
		je
	]), Sn = Y(() => Mn(H), [H]), Cn = Y(() => Pn(Pt, Ft, V ? H : "clear", V ? Lt : []), [
		Pt,
		Ft,
		V,
		H,
		Lt
	]);
	J(() => {
		let e = document.documentElement;
		if (e.setAttribute("data-wfx-atmosphere", V ? "on" : "off"), e.setAttribute("data-wfx-wx", V ? H : "off"), e.setAttribute("data-wfx-power", String(Yt)), e.setAttribute("data-wfx-rarity", V ? Jt : "off"), fn(e, V ? Qt.glazePower === 0 ? Qt.frostPower === 0 ? "none" : "frost" : "glaze" : "none", Qt.glazePower === 0 ? Qt.frostPower === 0 ? 1 : Qt.frostPower : Qt.glazePower, vt, ht, { hideStaticSnowTile: H === "snow" || H === "sleet" }), V && Qt.frostPower > 0) {
			let t = Math.max(.05, Math.min(1, Qt.frostLevel)), n = t ** 1.25, r = t < .14 ? 0 : Math.min(.98, .06 + n * .92), i = Math.min(.96, .08 + n * .88), a = Math.min(.78, .08 + n * .7);
			e.setAttribute("data-wfx-frost", "on"), e.style.setProperty("--wfx-frost-level", t.toFixed(3)), e.style.setProperty("--wfx-frost-rim-op", r.toFixed(3)), e.style.setProperty("--wfx-frost-corner-op", i.toFixed(3)), e.style.setProperty("--wfx-frost-border-op", a.toFixed(3));
		} else e.removeAttribute("data-wfx-frost"), e.style.removeProperty("--wfx-frost-level"), e.style.removeProperty("--wfx-frost-rim-op"), e.style.removeProperty("--wfx-frost-corner-op"), e.style.removeProperty("--wfx-frost-border-op");
		if (V && Qt.glazePower > 0) {
			let t = Math.min(.95, .16 + qt ** 1.15 * .79);
			e.setAttribute("data-wfx-glaze", "on"), e.style.setProperty("--wfx-glaze-op", t.toFixed(3));
		} else e.removeAttribute("data-wfx-glaze"), e.style.removeProperty("--wfx-glaze-op");
		if (V && Qt.frostPower === 0 && nn.condensationIndex >= .14 ? (e.setAttribute("data-wfx-humidity", nn.regime), e.style.setProperty("--wfx-humidity-op", (.14 + nn.condensationIndex * .44).toFixed(3))) : (e.removeAttribute("data-wfx-humidity"), e.style.removeProperty("--wfx-humidity-op")), V && Lt.length > 0 && jt !== "off") {
			let t = Lt[0];
			if (e.setAttribute("data-wfx-event", t.id), e.setAttribute("data-wfx-events", Lt.map((e) => e.id).join(",")), e.setAttribute("data-wfx-holiday-display", jt), e.style.setProperty("--wfx-event-accent", t.accent), e.style.setProperty("--wfx-event-glow", t.glow), Lt.length === 1) e.style.setProperty("--wfx-event-gradient", `linear-gradient(90deg, transparent 0%, ${t.accent} 50%, transparent 100%)`);
			else {
				let t = Lt.map((e, t) => {
					let n = Math.round(18 + t / (Lt.length - 1) * 64);
					return `${e.accent} ${n}%`;
				}).join(", ");
				e.style.setProperty("--wfx-event-gradient", `linear-gradient(90deg, transparent 0%, ${t}, transparent 100%)`);
			}
		} else e.removeAttribute("data-wfx-event"), e.removeAttribute("data-wfx-events"), e.setAttribute("data-wfx-holiday-display", jt), e.style.removeProperty("--wfx-event-accent"), e.style.removeProperty("--wfx-event-glow"), e.style.removeProperty("--wfx-event-gradient");
	}, [
		V,
		H,
		Yt,
		qt,
		Jt,
		Qt.frostPower,
		Qt.glazePower,
		Qt.frostLevel,
		nn.regime,
		nn.condensationIndex,
		Lt,
		vt,
		ht,
		jt
	]);
	let wn = t.name ?? "Local Weather", En = Y(() => ({
		now: ce,
		season: Pt,
		slot: Ft,
		locationName: wn,
		weather: z,
		wxKind: Sn,
		condition: H,
		power: Yt,
		intensity: qt,
		rarity: Jt,
		tierLabel: Zt,
		frostPower: Qt.frostPower,
		glazePower: Qt.glazePower,
		frost: $t,
		humidityPct: tn,
		humidity: nn,
		humidityOverride: Te,
		setHumidityOverride: Tt,
		effectiveTempF: en,
		wetBulbF: gn,
		surfaceTempF: _n.surfaceTempF,
		radiativeCoolingF: _n.radiativeCoolingF,
		visibilityKm: yn,
		windDirectionDeg: rn,
		windDirOverride: De,
		setWindDirOverride: Et,
		aerosolRegime: an,
		aerosolOverride: ke,
		setAerosolOverride: Dt,
		opticsOverride: je,
		setOpticsOverride: Ot,
		secondaryHazards: on,
		solar: sn,
		lunar: ln,
		skyPalette: bn,
		optics: xn,
		thermal: vn,
		air: hn,
		specialEvent: Ht,
		activeEvents: Lt,
		holidayContext: It,
		upcomingEvents: Rt,
		relatedEvents: zt,
		performanceSetting: ae.setting,
		performanceTier: ae.tier,
		performanceProfile: ae.profile,
		hardwareCaps: ae.caps,
		setPerformanceSetting: se,
		performanceGovernor: R,
		grad: Cn,
		enabled: V,
		mode: de,
		wxOverride: B,
		powerOverride: he,
		intensityOverride: Ce,
		eventOverride: Wt,
		eventOverrides: ve,
		setMode: yt,
		setWxOverride: bt,
		setPowerOverride: xt,
		setIntensityOverride: wt,
		setEventOverride: Ct,
		setEventOverrides: St,
		toggleEventOverride: Ut,
		resetOverrides: kt,
		spectralSeed: ht,
		randomizeSpectralSeed: _t,
		sloughSignal: ct,
		triggerSlough: ut,
		holidayDisplay: jt,
		setHolidayDisplay: At,
		badgeDismissed: pt,
		dismissBadge: Mt,
		registerBasinSink: Re,
		emitBasinDeposit: ze,
		basinLevel: Ve,
		setBasinLevel: Ue,
		basinHud: Ge,
		notifyBasinHud: Xe,
		registerBasinEngine: Ze,
		basinClearingMethod: qe,
		setBasinClearingMethod: Ye,
		dispatchBasinClear: ot,
		dispatchBasinFill: st,
		getDeviceMotion: it,
		deviceMotionActive: tt.active,
		deviceMotionPermission: tt.permission,
		requestDeviceMotionPermission: at,
		simulatedTiltDeg: $e,
		setSimulatedTiltDeg: rt,
		demoMode: Se,
		commercialLicenseKey: C
	}), [
		ce,
		Pt,
		Ft,
		wn,
		z,
		Sn,
		H,
		Yt,
		qt,
		Jt,
		Zt,
		Qt.frostPower,
		Qt.glazePower,
		$t,
		tn,
		nn,
		Te,
		Tt,
		en,
		gn,
		_n.surfaceTempF,
		_n.radiativeCoolingF,
		yn,
		rn,
		De,
		Et,
		an,
		ke,
		Dt,
		je,
		Ot,
		on,
		sn,
		ln,
		bn,
		xn,
		vn,
		hn,
		Ht,
		Lt,
		It,
		Rt,
		zt,
		ae.setting,
		ae.tier,
		ae.profile,
		ae.caps,
		se,
		R,
		Cn,
		V,
		de,
		B,
		he,
		Ce,
		Wt,
		ve,
		yt,
		bt,
		xt,
		wt,
		Ct,
		St,
		Ut,
		kt,
		ht,
		_t,
		ct,
		ut,
		jt,
		At,
		pt,
		Mt,
		Re,
		ze,
		Ve,
		Ue,
		Ge,
		Xe,
		Ze,
		qe,
		Ye,
		ot,
		st,
		it,
		tt.active,
		tt.permission,
		at,
		$e,
		rt,
		Se,
		C
	]);
	return /* @__PURE__ */ Q(Hs, {
		hostLocation: Y(() => f ?? {
			name: t.name ?? "Local Weather",
			lat: t.lat,
			lon: t.lon,
			timeZone: t.timeZone
		}, [
			f,
			t.lat,
			t.lon,
			t.name,
			t.timeZone
		]),
		enableViewerLocation: p,
		proxyUrl: n,
		storagePrefix: r,
		mergeRadiusMiles: m,
		disableRemoteLookup: h ?? d,
		children: /* @__PURE__ */ Q(Js.Provider, {
			value: En,
			children: e
		})
	});
}
function rc() {
	return xs(Js);
}
function ic() {
	let e = xs(Js);
	if (!e) throw Error("useAtmosphere must be used inside <AtmosphereProvider>");
	return e;
}
// src/react/WeatherPill.tsx
function ac(e) {
	return e === "viewer" ? {
		bg: "linear-gradient(180deg, #1d3a52 0%, #0d2236 60%, #051321 100%)",
		border: "#5fbfd9",
		tabFg: "#0b2436",
		tabBg: "linear-gradient(180deg, #cfe9f8 0%, #5fbfd9 100%)",
		ribbonFg: "#5fbfd9",
		ribbonBg: "#0b2436",
		accent: "#cfe9f8",
		accent2: "#5fbfd9",
		headerBorder: "#5fbfd9",
		footerStripe: "repeating-linear-gradient(90deg, #5fbfd9 0, #5fbfd9 4px, #0b2436 4px, #0b2436 8px)"
	} : e === "glass" ? {
		bg: "linear-gradient(180deg, #1a1308 0%, #0d0a05 60%, #050402 100%)",
		border: "#d4a746",
		tabFg: "#14110a",
		tabBg: "linear-gradient(180deg, #fde68a 0%, #d4a746 100%)",
		ribbonFg: "#d4a746",
		ribbonBg: "#08080b",
		accent: "#fde68a",
		accent2: "#d4a746",
		headerBorder: "#d4a746",
		footerStripe: "repeating-linear-gradient(90deg, #d4a746 0, #d4a746 4px, #08080b 4px, #08080b 8px)"
	} : {
		bg: "linear-gradient(180deg, #3a2c10 0%, #20180a 60%, #100c05 100%)",
		border: "#d4a746",
		tabFg: "#14241a",
		tabBg: "linear-gradient(180deg, #fde68a 0%, #d4a746 100%)",
		ribbonFg: "#d4a746",
		ribbonBg: "#14241a",
		accent: "#fde68a",
		accent2: "#80c895",
		headerBorder: "#d4a746",
		footerStripe: "repeating-linear-gradient(90deg, #d4a746 0, #d4a746 4px, #14241a 4px, #14241a 8px)"
	};
}
function oc({ kind: e, gifFile: t, iconBaseUrl: n, size: r = 26 }) {
	if (n) return /* @__PURE__ */ Q("img", {
		src: `${n.replace(/\/+$/, "")}/${t}`,
		alt: "",
		width: r,
		height: r,
		style: {
			width: r,
			height: r,
			objectFit: "contain",
			imageRendering: "pixelated",
			filter: "drop-shadow(1px 1px 0 rgba(0,0,0,0.45))",
			flexShrink: 0
		}
	});
	let i = e === "clear_night" || e === "mostly_clear_night", a = e === "clear_day" || e === "mostly_clear_day" || e === "partly_cloudy", o = e === "mostly_clear_day" || e === "mostly_clear_night" || e === "partly_cloudy" || e === "cloudy" || e === "fog" || e === "shower" || e === "rain" || e === "freezing_rain" || e === "light_snow" || e === "heavy_snow" || e === "thunderstorm";
	return /* @__PURE__ */ $("svg", {
		width: r,
		height: r,
		viewBox: "0 0 32 32",
		"aria-hidden": "true",
		style: {
			width: r,
			height: r,
			flexShrink: 0,
			filter: "drop-shadow(1px 1px 0 rgba(0,0,0,0.5))"
		},
		children: [
			a && /* @__PURE__ */ $("g", { children: [/* @__PURE__ */ Q("circle", {
				cx: e === "clear_day" ? 16 : 11,
				cy: e === "clear_day" ? 16 : 12,
				r: e === "clear_day" ? 7 : 5.5,
				fill: "#fbbf24",
				stroke: "#f59e0b",
				strokeWidth: "1.2"
			}), [
				0,
				45,
				90,
				135,
				180,
				225,
				270,
				315
			].map((t) => {
				let n = t * Math.PI / 180, r = e === "clear_day" ? 16 : 11, i = e === "clear_day" ? 16 : 12, a = e === "clear_day" ? 9.5 : 7.5, o = e === "clear_day" ? 13 : 10;
				return /* @__PURE__ */ Q("line", {
					x1: r + Math.cos(n) * a,
					y1: i + Math.sin(n) * a,
					x2: r + Math.cos(n) * o,
					y2: i + Math.sin(n) * o,
					stroke: "#fde047",
					strokeWidth: "1.8",
					strokeLinecap: "round"
				}, t);
			})] }),
			i && /* @__PURE__ */ Q("path", {
				d: e === "clear_night" ? "M19 6 A9 9 0 1 0 26 21 A7 7 0 1 1 19 6 Z" : "M14 5 A6.5 6.5 0 1 0 20 15.5 A5 5 0 1 1 14 5 Z",
				fill: "#fef08a",
				stroke: "#f59e0b",
				strokeWidth: "1"
			}),
			o && /* @__PURE__ */ Q("path", {
				d: "M9 21 H23 A4.2 4.2 0 0 0 23.5 12.7 A6 6 0 0 0 12 11.2 A4.5 4.5 0 0 0 9 21 Z",
				fill: e === "thunderstorm" ? "#64748b" : "#cbd5e1",
				stroke: "#475569",
				strokeWidth: "1.2"
			}),
			e === "fog" && /* @__PURE__ */ $("g", {
				stroke: "#e2e8f0",
				strokeWidth: "1.8",
				strokeLinecap: "round",
				children: [/* @__PURE__ */ Q("line", {
					x1: "6",
					y1: "24",
					x2: "26",
					y2: "24"
				}), /* @__PURE__ */ Q("line", {
					x1: "9",
					y1: "27.5",
					x2: "23",
					y2: "27.5"
				})]
			}),
			(e === "shower" || e === "rain" || e === "freezing_rain") && /* @__PURE__ */ $("g", {
				stroke: e === "freezing_rain" ? "#bae6fd" : "#38bdf8",
				strokeWidth: "1.9",
				strokeLinecap: "round",
				children: [
					/* @__PURE__ */ Q("line", {
						x1: "11",
						y1: "23",
						x2: "9.5",
						y2: "27.5"
					}),
					/* @__PURE__ */ Q("line", {
						x1: "16",
						y1: "23",
						x2: "14.5",
						y2: "28"
					}),
					/* @__PURE__ */ Q("line", {
						x1: "21",
						y1: "23",
						x2: "19.5",
						y2: "27.5"
					})
				]
			}),
			(e === "light_snow" || e === "heavy_snow") && /* @__PURE__ */ $("g", {
				fill: "#e0f2fe",
				children: [
					/* @__PURE__ */ Q("circle", {
						cx: "11",
						cy: "25",
						r: "1.6"
					}),
					/* @__PURE__ */ Q("circle", {
						cx: "16.5",
						cy: "27",
						r: "1.8"
					}),
					/* @__PURE__ */ Q("circle", {
						cx: "21.5",
						cy: "25",
						r: "1.6"
					}),
					e === "heavy_snow" && /* @__PURE__ */ Q("circle", {
						cx: "13.5",
						cy: "29",
						r: "1.4"
					})
				]
			}),
			e === "thunderstorm" && /* @__PURE__ */ Q("polygon", {
				points: "16,19 12,25 15.5,25 13.5,30 20.5,23.5 17,23.5",
				fill: "#facc15"
			})
		]
	});
}
function sc({ palette: e }) {
	let t = Us(), [n, r] = Z(!1), [i, a] = Z(""), [o, s] = Z(!1), [c, l] = Z(null);
	if (!t) return null;
	let { viewer: u, locatingPrecise: d, preciseDenied: f, preciseError: p, requestPrecise: m, setManualLocation: h, clearViewerOverride: g } = t, _ = u?.source === "gps" ? `GPS${u.accuracyM ? ` (~${Math.round(u.accuracyM)}m)` : ""}` : u?.source === "manual" ? "Manual" : u?.source === "lan" ? "Host LAN" : u?.source === "consensus" ? "IP Consensus" : u?.uncertain ? "IP Estimate (uncertain)" : "IP Estimate", v = u?.isVpn ? `${_} · VPN` : _, y = async (e) => {
		e.preventDefault(), e.stopPropagation(), s(!0), l(null);
		let t = await h(i);
		s(!1), t.ok ? (r(!1), a("")) : l(t.error ?? "Could not find that place");
	};
	return /* @__PURE__ */ $("div", {
		className: "wfx-wp-ctrl",
		style: {
			background: e.ribbonBg,
			color: e.ribbonFg,
			borderTop: `1px dotted ${e.headerBorder}55`
		},
		onClick: (e) => e.stopPropagation(),
		children: [
			/* @__PURE__ */ $("div", {
				className: "wfx-wp-ctrl-row",
				children: [/* @__PURE__ */ $("span", {
					style: { opacity: .85 },
					children: ["Source: ", v]
				}), /* @__PURE__ */ $("div", {
					className: "wfx-wp-ctrl-btns",
					children: [
						!f && u?.source !== "gps" && u?.source !== "lan" && /* @__PURE__ */ Q("button", {
							type: "button",
							onClick: () => m(),
							disabled: d,
							className: "wfx-wp-mini-btn",
							style: {
								color: e.accent,
								borderColor: `${e.headerBorder}66`
							},
							children: d ? "Locating..." : "Use my location"
						}),
						/* @__PURE__ */ Q("button", {
							type: "button",
							onClick: () => {
								r((e) => !e), l(null);
							},
							className: "wfx-wp-mini-btn",
							style: {
								color: e.ribbonFg,
								borderColor: `${e.headerBorder}55`
							},
							children: n ? "Cancel" : "Change"
						}),
						(u?.source === "gps" || u?.source === "manual") && /* @__PURE__ */ Q("button", {
							type: "button",
							onClick: () => g(),
							className: "wfx-wp-mini-btn",
							style: {
								color: e.ribbonFg,
								borderColor: `${e.headerBorder}44`,
								opacity: .82
							},
							children: "Reset"
						})
					]
				})]
			}),
			p && /* @__PURE__ */ Q("p", {
				className: "wfx-wp-msg wfx-wp-msg--warn",
				children: p
			}),
			n && /* @__PURE__ */ $("form", {
				onSubmit: (e) => void y(e),
				className: "wfx-wp-form",
				children: [/* @__PURE__ */ Q("input", {
					type: "text",
					value: i,
					onChange: (e) => a(e.target.value),
					placeholder: "ZIP or City, ST",
					className: "wfx-wp-input",
					style: { borderColor: `${e.headerBorder}77` }
				}), /* @__PURE__ */ Q("button", {
					type: "submit",
					disabled: o,
					className: "wfx-wp-submit",
					style: {
						background: e.accent,
						color: "#14241a"
					},
					children: o ? "..." : "Set"
				})]
			}),
			c && /* @__PURE__ */ Q("p", {
				className: "wfx-wp-msg wfx-wp-msg--err",
				children: c
			})
		]
	});
}
function cc({ palette: e }) {
	let t = rc();
	return t ? /* @__PURE__ */ $("div", {
		className: "wfx-wp-ctrl",
		style: {
			background: e.ribbonBg,
			color: e.ribbonFg,
			borderTop: `1px dotted ${e.headerBorder}55`
		},
		onClick: (e) => e.stopPropagation(),
		children: [/* @__PURE__ */ $("div", {
			className: "wfx-wp-ctrl-row",
			children: [/* @__PURE__ */ $("span", { children: [
				"FX: ",
				t.enabled ? `P${t.power} ${t.tierLabel}` : "Off",
				t.activeEvents.length > 0 ? ` · ${t.activeEvents.map((e) => e.shortLabel).join(" + ")}` : ""
			] }), (t.wxOverride !== "auto" || t.powerOverride !== "auto" || !t.enabled) && /* @__PURE__ */ Q("button", {
				type: "button",
				onClick: () => t.resetOverrides(),
				className: "wfx-wp-mini-btn",
				style: {
					color: e.accent,
					borderColor: `${e.headerBorder}66`
				},
				children: "Reset"
			})]
		}), /* @__PURE__ */ $("div", {
			className: "wfx-wp-chip-row",
			children: [[
				"auto",
				1,
				2,
				3,
				4
			].map((n) => {
				let r = t.powerOverride === n;
				return /* @__PURE__ */ Q("button", {
					type: "button",
					onClick: () => t.setPowerOverride(n),
					className: "wfx-wp-mini-btn",
					style: {
						background: r ? e.accent : "rgba(0,0,0,0.28)",
						color: r ? e.ribbonBg : e.ribbonFg,
						borderColor: `${e.headerBorder}44`
					},
					children: n === "auto" ? "Auto" : `P${n}`
				}, String(n));
			}), [
				"auto",
				"snow",
				"rain",
				"clear",
				"off"
			].map((n) => {
				let r = (t.enabled ? t.wxOverride : "off") === n;
				return /* @__PURE__ */ Q("button", {
					type: "button",
					onClick: () => t.setWxOverride(n),
					className: "wfx-wp-mini-btn",
					style: {
						background: r ? e.accent2 : "rgba(0,0,0,0.28)",
						color: r ? e.ribbonBg : e.ribbonFg,
						borderColor: `${e.headerBorder}44`
					},
					children: n
				}, n);
			})]
		})]
	}) : null;
}
function lc({ loc: e, wx: t, variant: n, showRadar: r, showLocationControls: i, showAtmosphereControls: a, iconBaseUrl: o, align: s, refreshing: c, onRefresh: l, onClose: u }) {
	let [d, f] = Z("forecast"), p = rc(), m = ac(n), h = t.current, g = Dn(h.code, h.isDay), _ = !!(p && p.holidayDisplay !== "off" && (p.activeEvents.length > 0 || p.upcomingEvents.length > 0));
	return /* @__PURE__ */ $("div", {
		role: "dialog",
		"aria-label": `Weather for ${e.name}`,
		className: `wfx-wp-pop ${s === "left" ? "wfx-wp-pop--left" : "wfx-wp-pop--right"}`,
		style: {
			background: m.bg,
			borderColor: m.border
		},
		children: [
			/* @__PURE__ */ $("div", {
				className: "wfx-wp-tabs",
				style: {
					background: m.tabBg,
					borderBottomColor: m.tabFg,
					color: m.tabFg
				},
				children: [
					/* @__PURE__ */ Q("button", {
						type: "button",
						onClick: (e) => {
							e.stopPropagation(), f("forecast");
						},
						className: "wfx-wp-tab",
						style: {
							background: d === "forecast" ? "rgba(0,0,0,0.18)" : "transparent",
							borderRight: r ? `2px solid ${m.tabFg}` : void 0
						},
						children: "Forecast"
					}),
					r && /* @__PURE__ */ Q("button", {
						type: "button",
						onClick: (e) => {
							e.stopPropagation(), f("radar");
						},
						className: "wfx-wp-tab",
						style: { background: d === "radar" ? "rgba(0,0,0,0.18)" : "transparent" },
						children: "Radar"
					}),
					/* @__PURE__ */ Q("button", {
						type: "button",
						onClick: (e) => {
							e.stopPropagation(), u();
						},
						"aria-label": "Close weather screen",
						className: "wfx-wp-tab wfx-wp-tab--close",
						style: { borderLeft: `2px solid ${m.tabFg}` },
						children: "x"
					})
				]
			}),
			/* @__PURE__ */ $("div", {
				className: "wfx-wp-ribbon",
				style: {
					background: m.ribbonBg,
					color: m.ribbonFg,
					borderBottomColor: m.headerBorder
				},
				children: [/* @__PURE__ */ Q("span", {
					style: {
						overflow: "hidden",
						textOverflow: "ellipsis",
						whiteSpace: "nowrap"
					},
					children: e.name
				}), /* @__PURE__ */ Q("button", {
					type: "button",
					onClick: (e) => {
						e.stopPropagation(), l();
					},
					disabled: c,
					className: "wfx-wp-mini-btn",
					style: {
						color: m.ribbonFg,
						borderColor: `${m.headerBorder}55`
					},
					children: c ? "..." : "Refresh"
				})]
			}),
			/* @__PURE__ */ $("div", {
				className: "wfx-wp-stamp",
				style: {
					background: m.ribbonBg,
					color: `${m.ribbonFg}aa`
				},
				children: [
					"Data as of",
					" ",
					new Date(t.fetchedAt).toLocaleTimeString("en-US", {
						hour: "numeric",
						minute: "2-digit"
					}),
					h.precipMm !== void 0 && h.precipMm > .05 && ` · ${h.precipMm.toFixed(1)}mm/hr now`
				]
			}),
			d === "forecast" && /* @__PURE__ */ $(Ps, { children: [
				/* @__PURE__ */ $("div", {
					className: "wfx-wp-hero",
					style: { borderBottomColor: m.headerBorder },
					children: [/* @__PURE__ */ Q(oc, {
						kind: g.kind,
						gifFile: g.gifFile,
						iconBaseUrl: o,
						size: 72
					}), /* @__PURE__ */ $("div", {
						style: {
							minWidth: 0,
							flex: 1
						},
						children: [
							/* @__PURE__ */ $("div", {
								style: {
									display: "flex",
									alignItems: "baseline",
									gap: 10
								},
								children: [/* @__PURE__ */ $("span", {
									className: "wfx-wp-temp",
									style: { color: m.accent },
									children: [h.tempF, "°"]
								}), h.feels !== void 0 && /* @__PURE__ */ $("span", {
									style: {
										fontSize: 13,
										fontWeight: 700,
										textTransform: "uppercase",
										color: m.accent2
									},
									children: [
										"Feels ",
										h.feels,
										"°"
									]
								})]
							}),
							/* @__PURE__ */ Q("div", {
								style: {
									marginTop: 2,
									fontSize: 15,
									fontWeight: 700,
									textTransform: "uppercase",
									color: "#ffffff"
								},
								children: g.label
							}),
							/* @__PURE__ */ $("div", {
								style: {
									marginTop: 5,
									display: "flex",
									flexWrap: "wrap",
									gap: 10,
									fontSize: 12,
									fontWeight: 700,
									color: m.accent2
								},
								children: [
									h.humidity !== void 0 && /* @__PURE__ */ $("span", { children: [
										"HUM ",
										h.humidity,
										"%"
									] }),
									h.wind !== void 0 && /* @__PURE__ */ $("span", { children: [
										"WND ",
										h.wind,
										"MPH"
									] }),
									h.uv !== void 0 && /* @__PURE__ */ $("span", { children: ["UV ", Math.round(h.uv)] })
								]
							})
						]
					})]
				}),
				_ && p && /* @__PURE__ */ $("div", {
					className: "wfx-wp-holidays",
					style: {
						padding: "7px 12px",
						borderBottom: `1px dotted ${m.headerBorder}55`,
						background: "rgba(0,0,0,0.22)",
						display: "flex",
						flexDirection: "column",
						gap: 4
					},
					children: [p.activeEvents.length > 0 && /* @__PURE__ */ $("div", {
						style: {
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							gap: 5,
							fontSize: 11
						},
						children: [/* @__PURE__ */ Q("span", {
							style: {
								fontSize: 9,
								fontWeight: 900,
								letterSpacing: "0.08em",
								textTransform: "uppercase",
								color: m.accent,
								border: `1px solid ${m.accent}66`,
								borderRadius: 4,
								padding: "1px 5px"
							},
							children: p.activeEvents.length > 1 ? `${p.activeEvents.length} Active` : "Active"
						}), p.activeEvents.map((e) => /* @__PURE__ */ Q("span", {
							style: {
								fontWeight: 800,
								color: e.accent,
								background: "rgba(255,255,255,0.06)",
								borderRadius: 4,
								padding: "1px 6px"
							},
							children: e.label
						}, e.id))]
					}), p.upcomingEvents.length > 0 && /* @__PURE__ */ $("div", {
						style: {
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							gap: "3px 8px",
							fontSize: 10.5,
							color: m.accent2
						},
						children: [/* @__PURE__ */ Q("span", {
							style: {
								fontWeight: 800,
								textTransform: "uppercase",
								letterSpacing: "0.05em",
								opacity: .85
							},
							children: p.relatedEvents.length > 0 ? "Related / Soon:" : "Upcoming:"
						}), p.upcomingEvents.slice(0, 4).map((e) => /* @__PURE__ */ $("span", {
							style: { whiteSpace: "nowrap" },
							children: [
								/* @__PURE__ */ Q("strong", {
									style: {
										color: "#fff",
										fontWeight: 700
									},
									children: e.event.shortLabel
								}),
								" ",
								/* @__PURE__ */ Q("span", {
									style: { opacity: .8 },
									children: e.daysUntil === 1 ? "1d" : `${e.daysUntil}d`
								})
							]
						}, e.event.id))]
					})]
				}),
				/* @__PURE__ */ Q("div", {
					className: "wfx-wp-days",
					children: t.daily.map((e, t) => {
						let n = Dn(e.codeMax, !0);
						return /* @__PURE__ */ $("div", {
							className: "wfx-wp-day",
							style: {
								background: t % 2 == 0 ? "rgba(255,255,255,0.04)" : "transparent",
								borderBottomColor: `${m.headerBorder}33`
							},
							children: [
								/* @__PURE__ */ $("div", {
									style: {
										width: 68,
										flexShrink: 0
									},
									children: [/* @__PURE__ */ Q("div", {
										style: {
											fontSize: 15,
											fontWeight: 900,
											lineHeight: 1.1,
											color: m.accent
										},
										children: e.day
									}), /* @__PURE__ */ Q("div", {
										style: {
											fontSize: 12,
											fontWeight: 700,
											lineHeight: 1.1,
											color: m.accent2
										},
										children: e.dateShort
									})]
								}),
								/* @__PURE__ */ Q(oc, {
									kind: n.kind,
									gifFile: n.gifFile,
									iconBaseUrl: o,
									size: 40
								}),
								/* @__PURE__ */ Q("span", {
									className: "wfx-wp-day-lbl",
									children: n.label
								}),
								/* @__PURE__ */ $("div", {
									style: {
										display: "flex",
										alignItems: "baseline",
										gap: 6,
										flexShrink: 0
									},
									children: [/* @__PURE__ */ $("span", {
										style: {
											fontSize: 18,
											fontWeight: 900,
											color: m.accent
										},
										children: [e.max, "°"]
									}), /* @__PURE__ */ $("span", {
										style: {
											fontSize: 13,
											fontWeight: 700,
											color: m.accent2
										},
										children: [e.min, "°"]
									})]
								})
							]
						}, e.date);
					})
				})
			] }),
			r && d === "radar" && /* @__PURE__ */ $("div", { children: [/* @__PURE__ */ Q("iframe", {
				title: `Weather radar · ${e.name}`,
				src: `https://embed.windy.com/embed2.html?lat=${e.lat}&lon=${e.lon}&detailLat=${e.lat}&detailLon=${e.lon}&width=400&height=320&zoom=6&level=surface&overlay=radar&product=radar&menu=&message=&marker=true&calendar=now&pressure=&type=map&location=coordinates&detail=&metricWind=mph&metricTemp=%C2%B0F&radarRange=-1`,
				loading: "lazy",
				style: {
					width: "100%",
					height: 300,
					border: 0,
					display: "block",
					background: "#000"
				}
			}), /* @__PURE__ */ $("div", {
				style: {
					padding: "6px 12px",
					fontSize: 12,
					fontWeight: 700,
					textTransform: "uppercase",
					letterSpacing: "0.06em",
					color: m.accent2,
					background: "rgba(0,0,0,0.42)",
					borderTop: `1px dotted ${m.headerBorder}55`
				},
				children: ["Radar · Windy.com · ", e.name]
			})] }),
			a && /* @__PURE__ */ Q(cc, { palette: m }),
			i && n !== "host" && /* @__PURE__ */ Q(sc, { palette: m }),
			/* @__PURE__ */ Q("div", {
				className: "wfx-wp-stripe",
				style: { background: m.footerStripe }
			}),
			/* @__PURE__ */ Q("div", {
				"aria-hidden": "true",
				className: "wfx-wp-scanlines"
			})
		]
	});
}
function uc({ enabled: e = !0, displayMode: t = "both", autoMerge: n = !0, pillStyle: r = "embossed", hostLabel: i, showRadar: a = !0, showLocationControls: o = !0, showAtmosphereControls: s = !1, iconBaseUrl: c, hostLocation: l, proxyUrl: u, align: d = "right", className: f = "" } = {}) {
	let p = Us(), m = rc(), [h, g] = Z(null), _ = u ?? p?.proxyUrl;
	J(() => {
		if (!e || p || !l) return;
		let t = !0;
		return it(l, { proxyUrl: _ }).then((e) => {
			t && e && g(e);
		}), () => {
			t = !1;
		};
	}, [
		e,
		l,
		p,
		_
	]);
	let v = p?.host ?? h ?? (m ? {
		name: m.locationName,
		city: m.locationName.split(",")[0].trim(),
		region: m.locationName.includes(",") ? m.locationName.split(",")[1].trim() : "",
		country: "US",
		abbr: m.locationName.slice(0, 3).toUpperCase(),
		lat: 40.4406,
		lon: -79.9959,
		isPrecise: !0,
		isVpn: !1,
		org: "",
		source: "configured",
		confidence: "high"
	} : null), y = p?.viewer ?? null, b = e && t !== "viewer" && v !== null, x = e && t !== "host" && y !== null, S = !!(b && x && n && p?.isNearHost), [C, w] = Z(null), [T, E] = Z(null), [D, O] = Z(!1), [ee, k] = Z(!1), [A, j] = Z(!1), [M, te] = Z(null), ne = X(null), N = v?.lat, re = v?.lon;
	J(() => {
		if (!b || N == null || re == null) return;
		let e = !0, t = async () => {
			let t = await On({
				lat: N,
				lon: re,
				proxyUrl: _
			});
			e && (t ? (w(t), O(!1)) : O(!0));
		};
		t();
		let n = window.setInterval(() => void t(), 3e5);
		return () => {
			e = !1, window.clearInterval(n);
		};
	}, [
		b,
		N,
		re,
		_
	]);
	let ie = y?.lat, P = y?.lon;
	J(() => {
		if (!x || S || ie == null || P == null) return;
		let e = !0, t = async () => {
			let t = await On({
				lat: ie,
				lon: P,
				proxyUrl: _
			});
			e && t && E(t);
		};
		t();
		let n = window.setInterval(() => void t(), 3e5);
		return () => {
			e = !1, window.clearInterval(n);
		};
	}, [
		x,
		S,
		ie,
		P,
		_
	]), J(() => {
		if (!M) return;
		let e = (e) => {
			ne.current && !ne.current.contains(e.target) && te(null);
		};
		return document.addEventListener("mousedown", e), () => document.removeEventListener("mousedown", e);
	}, [M]);
	let F = q(async () => {
		if (N == null || re == null) return;
		k(!0);
		let e = await On({
			lat: N,
			lon: re,
			proxyUrl: _
		});
		e && (w(e), O(!1)), k(!1);
	}, [
		N,
		re,
		_
	]), I = q(async () => {
		if (ie == null || P == null) return;
		j(!0);
		let e = await On({
			lat: ie,
			lon: P,
			proxyUrl: _
		});
		e && E(e), j(!1);
	}, [
		ie,
		P,
		_
	]);
	if (!e) return null;
	if (!b && !x) return /* @__PURE__ */ Q("div", {
		className: `wfx-wp-wrap ${f}`.trim(),
		children: /* @__PURE__ */ Q("span", {
			className: "wfx-wp-status",
			children: "Locating weather..."
		})
	});
	let L = i || v?.shortName || v?.abbr || "HQ", R = v?.name || L, ae = y?.abbr || "YOU", oe = y?.name || ae, se = b && x && !S;
	if (!C && !T) return /* @__PURE__ */ Q("div", {
		className: `wfx-wp-wrap ${f}`.trim(),
		children: /* @__PURE__ */ $("button", {
			type: "button",
			"data-wfx-ignore": !0,
			onClick: () => void (b ? F() : I()),
			className: `wfx-wp-status ${D ? "wfx-wp-status--offline" : ""}`,
			children: [/* @__PURE__ */ Q("span", {
				className: "wfx-wp-dot",
				"aria-hidden": "true"
			}), D ? `${L} · offline · retry` : `${b ? L : ae} · loading`]
		})
	});
	if (se && v && y) {
		let e = C ? Dn(C.current.code, C.current.isDay) : null, t = T ? Dn(T.current.code, T.current.isDay) : null, n = r === "glass" ? "wfx-wp-conjoined wfx-wp-conjoined--glass" : "wfx-wp-conjoined";
		return /* @__PURE__ */ $("div", {
			ref: ne,
			className: `wfx-wp-wrap ${f}`.trim(),
			children: [
				/* @__PURE__ */ $("div", {
					className: n,
					"aria-label": `Weather: ${R} and ${oe}`,
					children: [
						/* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							disabled: !C,
							"aria-expanded": M === "host",
							onClick: () => te((e) => e === "host" ? null : "host"),
							title: e ? `${R} · ${e.label}` : R,
							className: "wfx-wp-half wfx-wp-half--host",
							children: C && e ? /* @__PURE__ */ $(Ps, { children: [
								/* @__PURE__ */ Q(oc, {
									kind: e.kind,
									gifFile: e.gifFile,
									iconBaseUrl: c,
									size: 24
								}),
								/* @__PURE__ */ $("span", {
									className: "wfx-wp-val",
									children: [C.current.tempF, "°"]
								}),
								/* @__PURE__ */ Q("span", { className: "wfx-wp-sep" }),
								/* @__PURE__ */ Q("span", {
									className: "wfx-wp-abbr",
									children: L
								}),
								/* @__PURE__ */ Q("span", {
									className: "wfx-wp-full",
									children: R
								})
							] }) : /* @__PURE__ */ Q("span", {
								className: "wfx-wp-abbr",
								children: L
							})
						}),
						/* @__PURE__ */ Q("span", {
							"aria-hidden": "true",
							className: "wfx-wp-sheen"
						}),
						/* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							disabled: !T,
							"aria-expanded": M === "viewer",
							onClick: () => te((e) => e === "viewer" ? null : "viewer"),
							title: t ? `${oe} · ${t.label}` : oe,
							className: "wfx-wp-half wfx-wp-half--viewer",
							children: T && t ? /* @__PURE__ */ $(Ps, { children: [
								/* @__PURE__ */ Q(oc, {
									kind: t.kind,
									gifFile: t.gifFile,
									iconBaseUrl: c,
									size: 24
								}),
								/* @__PURE__ */ $("span", {
									className: "wfx-wp-val",
									children: [T.current.tempF, "°"]
								}),
								/* @__PURE__ */ Q("span", { className: "wfx-wp-sep" }),
								/* @__PURE__ */ Q("span", {
									className: "wfx-wp-abbr",
									children: ae
								}),
								/* @__PURE__ */ Q("span", {
									className: "wfx-wp-full",
									children: oe
								})
							] }) : /* @__PURE__ */ Q("span", {
								className: "wfx-wp-abbr",
								children: ae
							})
						})
					]
				}),
				M === "host" && C && /* @__PURE__ */ Q(lc, {
					loc: v,
					wx: C,
					variant: r === "glass" ? "glass" : "host",
					showRadar: a,
					showLocationControls: o,
					showAtmosphereControls: s,
					iconBaseUrl: c,
					align: d,
					refreshing: ee,
					onRefresh: () => void F(),
					onClose: () => te(null)
				}),
				M === "viewer" && T && /* @__PURE__ */ Q(lc, {
					loc: y,
					wx: T,
					variant: "viewer",
					showRadar: a,
					showLocationControls: o,
					showAtmosphereControls: s,
					iconBaseUrl: c,
					align: d,
					refreshing: A,
					onRefresh: () => void I(),
					onClose: () => te(null)
				})
			]
		});
	}
	let ce = !b && x, le = ce ? y : v, z = ce ? T : C, ue = z ? Dn(z.current.code, z.current.isDay) : null, de = r === "glass" ? "wfx-wp-single wfx-wp-single--glass" : ce ? "wfx-wp-single wfx-wp-single--viewer" : "wfx-wp-single wfx-wp-single--embossed";
	return /* @__PURE__ */ $("div", {
		ref: ne,
		className: `wfx-wp-wrap ${f}`.trim(),
		children: [/* @__PURE__ */ Q("button", {
			type: "button",
			"data-wfx-ignore": !0,
			disabled: !z,
			"aria-expanded": M !== null,
			title: ue ? `${le.name} · ${ue.label}` : le.name,
			onClick: () => te((e) => e ? null : ce ? "viewer" : "host"),
			className: de,
			children: z && ue ? /* @__PURE__ */ $(Ps, { children: [
				/* @__PURE__ */ Q(oc, {
					kind: ue.kind,
					gifFile: ue.gifFile,
					iconBaseUrl: c,
					size: 24
				}),
				/* @__PURE__ */ $("span", {
					className: "wfx-wp-val",
					children: [z.current.tempF, "°F"]
				}),
				/* @__PURE__ */ Q("span", { className: "wfx-wp-sep" }),
				/* @__PURE__ */ Q("span", {
					className: "wfx-wp-abbr",
					children: ce ? ae : L
				}),
				/* @__PURE__ */ Q("span", {
					className: "wfx-wp-full",
					children: le.name
				})
			] }) : /* @__PURE__ */ Q("span", { children: le.name })
		}), M && z && /* @__PURE__ */ Q(lc, {
			loc: le,
			wx: z,
			variant: r === "glass" ? "glass" : ce ? "viewer" : S ? "merged" : "host",
			showRadar: a,
			showLocationControls: o,
			showAtmosphereControls: s,
			iconBaseUrl: c,
			align: d,
			refreshing: ce ? A : ee,
			onRefresh: () => void (ce ? I() : F()),
			onClose: () => te(null)
		})]
	});
}
// src/react/AttributionFooter.tsx
function dc({ commercialLicenseKey: e, theme: t = "auto" } = {}) {
	let n = Ks(), r = t === "auto" ? n : t === "dark", i = X(r), a = X(null);
	return J(() => {
		let t = ro({
			commercialLicenseKey: e,
			isDark: i.current
		});
		return a.current = t, () => {
			t.unregister(), a.current === t && (a.current = null);
		};
	}, [e]), J(() => {
		i.current = r, a.current?.updateTheme(r);
	}, [r]), null;
}
// src/react/AtmosphereLayer.tsx
function fc() {
	let e = [];
	for (let t = 0; t < 6; t++) {
		let n = document.createElement("canvas");
		n.width = 28, n.height = 28;
		let r = n.getContext("2d");
		if (!r) {
			e.push(n);
			continue;
		}
		r.translate(14, 14);
		let i = t % 2 == 1 ? "rgba(219,239,255,0.95)" : "rgba(255,255,255,0.96)";
		if (r.strokeStyle = i, r.fillStyle = i, r.lineCap = "round", t === 0) for (let e = 0; e < 6; e++) r.save(), r.rotate(e * Math.PI / 3), r.lineWidth = 1.2, r.beginPath(), r.moveTo(0, 0), r.lineTo(0, -11), r.stroke(), r.lineWidth = .85, r.beginPath(), r.moveTo(0, -4.5), r.lineTo(-2.6, -7), r.moveTo(0, -4.5), r.lineTo(2.6, -7), r.moveTo(0, -7.8), r.lineTo(-2, -9.8), r.moveTo(0, -7.8), r.lineTo(2, -9.8), r.stroke(), r.restore();
		else if (t === 1) {
			r.lineWidth = 1.1, r.beginPath();
			for (let e = 0; e < 6; e++) {
				let t = e * Math.PI / 3, n = Math.cos(t) * 5.2, i = Math.sin(t) * 5.2;
				e === 0 ? r.moveTo(n, i) : r.lineTo(n, i);
			}
			r.closePath(), r.stroke();
			for (let e = 0; e < 6; e++) r.save(), r.rotate(e * Math.PI / 3), r.beginPath(), r.moveTo(0, -3), r.lineTo(0, -10.5), r.moveTo(0, -7), r.lineTo(-2.2, -9), r.moveTo(0, -7), r.lineTo(2.2, -9), r.stroke(), r.restore();
		} else if (t === 2) {
			r.fillStyle = "rgba(224,242,254,0.42)", r.beginPath();
			for (let e = 0; e < 6; e++) {
				let t = e * Math.PI / 3, n = Math.cos(t) * 7.5, i = Math.sin(t) * 7.5;
				e === 0 ? r.moveTo(n, i) : r.lineTo(n, i);
			}
			r.closePath(), r.fill(), r.lineWidth = 1, r.stroke();
			for (let e = 0; e < 6; e++) {
				let t = e * Math.PI / 3;
				r.beginPath(), r.moveTo(0, 0), r.lineTo(Math.cos(t) * 9.5, Math.sin(t) * 9.5), r.stroke();
			}
		} else if (t === 3) {
			r.lineWidth = 1.3;
			for (let e = 0; e < 3; e++) r.save(), r.rotate(e * Math.PI / 3 + .25), r.beginPath(), r.moveTo(-9, 0), r.lineTo(9, 0), r.stroke(), r.restore();
		} else if (t === 4) {
			r.fillStyle = "rgba(241,245,249,0.88)";
			for (let [e, t, n] of [
				[
					-2.2,
					-1.6,
					2.7
				],
				[
					2,
					-.9,
					2.5
				],
				[
					-.6,
					2.2,
					2.8
				],
				[
					.4,
					-.2,
					2.4
				]
			]) r.beginPath(), r.arc(e, t, n, 0, Math.PI * 2), r.fill();
		} else {
			let e = r.createRadialGradient(0, 0, .5, 0, 0, 11);
			e.addColorStop(0, "rgba(255,255,255,0.95)"), e.addColorStop(.42, "rgba(224,242,254,0.52)"), e.addColorStop(1, "rgba(186,230,253,0)"), r.fillStyle = e, r.beginPath(), r.arc(0, 0, 11, 0, Math.PI * 2), r.fill();
		}
		e.push(n);
	}
	return e;
}
function pc(e, t, n, r, i = .75) {
	let a = r ?? (Math.random() < i ? "ic" : "cg"), o = e * (.14 + Math.random() * .72), s = [], c = (e, t, r, i, a, o, l) => {
		if (o <= 0) {
			s.push([
				e,
				t,
				r,
				i,
				l
			]);
			return;
		}
		let u = (e + r) * .5 + (Math.random() - .5) * a, d = (t + i) * .5 + (Math.random() - .5) * (a * .25);
		if (c(e, t, u, d, a * .55, o - 1, l), c(u, d, r, i, a * .55, o - 1, l), o >= 2 && Math.random() < .28 + n * .08) {
			let n = Math.atan2(i - t, r - e) + (Math.random() > .5 ? 1 : -1) * (.35 + Math.random() * .5), s = Math.hypot(r - e, i - t) * (.55 + Math.random() * .45);
			c(u, d, u + Math.cos(n) * s, d + Math.sin(n) * s, a * .45, o - 2, Math.max(.7, l * .55));
		}
	};
	if (a === "ic") {
		let e = t * (.06 + Math.random() * .14), r = (140 + Math.random() * 220) * (Math.random() > .5 ? 1 : -1);
		return c(o, e, o + r, e + (Math.random() - .5) * 45, 58, 4, 1.3 + n * .2), {
			kind: a,
			segments: s,
			cloudX: o + r * .45,
			cloudY: e,
			cloudRadius: 120 + n * 42,
			age: 0,
			maxAge: .34 + n * .05,
			flashStrength: .09 + n * .04
		};
	}
	let l = t * (.48 + Math.random() * .34);
	return c(o, -8, o + (Math.random() - .5) * 180, l, 95, 5, 1.8 + n * .35), {
		kind: a,
		segments: s,
		cloudX: o,
		cloudY: 20,
		cloudRadius: 95 + n * 25,
		age: 0,
		maxAge: .48 + n * .07,
		flashStrength: .14 + n * .055
	};
}
function mc({ night: e = 4 }) {
	let t = Math.max(1, Math.min(8, e));
	return /* @__PURE__ */ $("svg", {
		width: "28",
		height: "22",
		viewBox: "0 0 44 32",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: [
			/* @__PURE__ */ Q("path", {
				d: "M15 29h14M22 29V8M18 26h8",
				stroke: "#bae6fd",
				strokeWidth: "1.8",
				strokeLinecap: "round"
			}),
			/* @__PURE__ */ Q("path", {
				d: "M6 14c0 9 32 9 32 0",
				stroke: "#7dd3fc",
				strokeWidth: "1.3",
				strokeLinecap: "round"
			}),
			/* @__PURE__ */ Q("path", {
				d: "M10 14c0 6.8 24 6.8 24 0",
				stroke: "#7dd3fc",
				strokeWidth: "1.3",
				strokeLinecap: "round"
			}),
			/* @__PURE__ */ Q("path", {
				d: "M14 14c0 4.6 16 4.6 16 0",
				stroke: "#7dd3fc",
				strokeWidth: "1.3",
				strokeLinecap: "round"
			}),
			/* @__PURE__ */ Q("path", {
				d: "M18 14c0 2.4 8 2.4 8 0",
				stroke: "#7dd3fc",
				strokeWidth: "1.3",
				strokeLinecap: "round"
			}),
			/* @__PURE__ */ Q("rect", {
				x: "20.6",
				y: "7",
				width: "2.8",
				height: "3",
				rx: "0.8",
				fill: "#e0f2fe"
			}),
			/* @__PURE__ */ Q("path", {
				d: "M22 1.8c1.1 1.7 1.7 2.9 1.7 3.8a1.7 1.7 0 0 1-3.4 0c0-.9.6-2.1 1.7-3.8Z",
				fill: "#fde68a",
				className: "wfx-candle-flame"
			}),
			/* @__PURE__ */ Q("circle", {
				cx: "22",
				cy: "5.2",
				r: "3.4",
				fill: "rgba(251,191,36,0.28)"
			}),
			[
				38,
				34,
				30,
				26,
				18,
				14,
				10,
				6
			].map((e, n) => {
				let r = n < t;
				return /* @__PURE__ */ $("g", { children: [/* @__PURE__ */ Q("rect", {
					x: e - 1.2,
					y: "12.5",
					width: "2.4",
					height: "2.4",
					rx: "0.6",
					fill: "#e0f2fe"
				}), r && /* @__PURE__ */ $(Ps, { children: [/* @__PURE__ */ Q("circle", {
					cx: e,
					cy: "10.2",
					r: "2.7",
					fill: "rgba(251,191,36,0.28)"
				}), /* @__PURE__ */ Q("path", {
					d: `M${e} 7.2c.9 1.4 1.3 2.3 1.3 3a1.3 1.3 0 0 1-2.6 0c0-.7.4-1.6 1.3-3Z`,
					fill: "#fbbf24",
					className: "wfx-candle-flame",
					style: { animationDelay: `${(n * .23).toFixed(2)}s` }
				})] })] }, e);
			})
		]
	});
}
function hc({ condition: e }) {
	return e === "storm" || e === "hail" ? /* @__PURE__ */ Q("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: /* @__PURE__ */ Q("path", {
			d: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
			fill: "#facc15"
		})
	}) : e === "rain" || e === "freezing_rain" ? /* @__PURE__ */ Q("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: /* @__PURE__ */ Q("path", {
			d: "M12 2.5C8.8 7.4 6.5 11.1 6.5 14a5.5 5.5 0 0 0 11 0c0-2.9-2.3-6.6-5.5-11.5Z",
			fill: "#7dd3fc"
		})
	}) : e === "wind" ? /* @__PURE__ */ Q("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "#6ee7b7",
		strokeWidth: "2",
		strokeLinecap: "round",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: /* @__PURE__ */ Q("path", { d: "M3 8h13a2.5 2.5 0 1 0-2.5-2.5M3 12h16a2.5 2.5 0 1 1-2.5 2.5M3 16h9a2 2 0 1 1-2 2" })
	}) : /* @__PURE__ */ Q("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "#bae6fd",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: /* @__PURE__ */ Q("path", { d: "M12 2v20M4.9 6.5l14.2 11M19.1 6.5 4.9 17.5" })
	});
}
function gc({ event: e }) {
	return e.id === "hanukkah" ? /* @__PURE__ */ Q(mc, { night: e.night }) : e.motif === "tree_star" ? /* @__PURE__ */ $("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: [/* @__PURE__ */ Q("path", {
			d: "M12 2l2.1 4.9 5.2.4-3.9 3.4 1.2 5.1L12 13.1l-4.6 2.7 1.2-5.1L4.7 7.3l5.2-.4L12 2Z",
			fill: "#fde68a",
			stroke: "#f59e0b",
			strokeWidth: "1.2",
			strokeLinejoin: "round"
		}), /* @__PURE__ */ Q("path", {
			d: "M12 14v8M8.5 21h7",
			stroke: "#34d399",
			strokeWidth: "1.7",
			strokeLinecap: "round"
		})]
	}) : e.motif === "firework_burst" || e.motif === "tricolor_spark" || e.motif === "bonfire_ember" ? /* @__PURE__ */ $("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: [/* @__PURE__ */ Q("path", {
			d: "M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M19.1 4.9l-2.8 2.8M7.7 16.3l-2.8 2.8",
			stroke: e.accent,
			strokeWidth: "1.8",
			strokeLinecap: "round"
		}), /* @__PURE__ */ Q("circle", {
			cx: "12",
			cy: "12",
			r: "2.2",
			fill: "#fde68a"
		})]
	}) : e.motif === "pumpkin" || e.motif === "crescent_star" ? /* @__PURE__ */ Q("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: /* @__PURE__ */ Q("path", {
			d: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z",
			fill: "#fbbf24",
			stroke: e.accent,
			strokeWidth: "1.4",
			strokeLinejoin: "round"
		})
	}) : e.motif === "heart" ? /* @__PURE__ */ Q("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: /* @__PURE__ */ Q("path", {
			d: "M12 20.5s-7-4.5-8.8-9.2C1.9 7.8 4.4 4.5 7.8 4.5c2 0 3.4 1.1 4.2 2.4.8-1.3 2.2-2.4 4.2-2.4 3.4 0 5.9 3.3 4.6 6.8-1.8 4.7-8.8 9.2-8.8 9.2Z",
			fill: "#fb7185"
		})
	}) : e.motif === "diya_lamp" || e.motif === "candle_flame" || e.motif === "kinara" ? /* @__PURE__ */ $("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: [/* @__PURE__ */ Q("path", {
			d: "M12 4C12 4 15 7.6 15 9.8A3 3 0 1 1 9 9.8C9 7.6 12 4 12 4Z",
			fill: "#fde68a"
		}), /* @__PURE__ */ Q("path", {
			d: "M6 14.5C6 17.5 8.7 19.5 12 19.5S18 17.5 18 14.5H6Z",
			fill: e.accent
		})]
	}) : e.motif === "earth_leaf" || e.motif === "clover" || e.motif === "maple_leaf" || e.motif === "autumn_leaf" ? /* @__PURE__ */ $("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: [/* @__PURE__ */ Q("path", {
			d: "M12 3C7.5 6.5 6 10.5 6 13.5A6 6 0 0 0 18 13.5C18 10.5 16.5 6.5 12 3Z",
			fill: e.accent,
			fillOpacity: "0.88"
		}), /* @__PURE__ */ Q("path", {
			d: "M12 8v12",
			stroke: "#fde68a",
			strokeWidth: "1.4",
			strokeLinecap: "round"
		})]
	}) : /* @__PURE__ */ $("svg", {
		width: "18",
		height: "18",
		viewBox: "0 0 24 24",
		fill: "none",
		"aria-hidden": !0,
		style: { flexShrink: 0 },
		children: [/* @__PURE__ */ Q("circle", {
			cx: "12",
			cy: "12",
			r: "4.5",
			fill: e.accent
		}), /* @__PURE__ */ Q("circle", {
			cx: "12",
			cy: "12",
			r: "8",
			stroke: e.accent,
			strokeOpacity: "0.45",
			strokeWidth: "1.4"
		})]
	});
}
function _c(e, t, n, r, i = !1, a = r) {
	let o = [
		"top-left",
		"top-right",
		"left-gutter",
		"right-gutter",
		"upper-band"
	], s = o[r % o.length], c, l, u = (Math.random() - .5) * 8, d = -4 - Math.random() * 6;
	s === "top-left" ? (c = 34 + Math.random() * Math.min(160, t * .16), l = 74 + Math.random() * Math.min(120, n * .16)) : s === "top-right" ? (c = t - 34 - Math.random() * Math.min(160, t * .16), l = 74 + Math.random() * Math.min(120, n * .16)) : s === "left-gutter" ? (c = 24 + Math.random() * Math.min(90, t * .08), l = n * (.28 + Math.random() * .52), u = 4 + Math.random() * 5) : s === "right-gutter" ? (c = t - 24 - Math.random() * Math.min(90, t * .08), l = n * (.28 + Math.random() * .52), u = -(4 + Math.random() * 5)) : (c = t * (.22 + Math.random() * .56), l = 72 + Math.random() * Math.min(80, n * .11));
	let f = 7.5 + Math.random() * 5.5;
	return {
		eventId: e.id,
		variantIndex: a,
		motif: e.motif,
		accent: e.accent,
		sparkRgb: e.sparkRgb,
		night: e.night,
		zone: s,
		x: c,
		y: l,
		vx: u,
		vy: d,
		scale: .78 + Math.random() * .42,
		rot: (Math.random() - .5) * .24,
		rotSpeed: (Math.random() - .5) * .06,
		age: i ? Math.random() * f : 0,
		life: f,
		peakAlpha: .42 + Math.random() * .18,
		phase: Math.random() * Math.PI * 2
	};
}
var vc = /* @__PURE__ */ new Float32Array(65);
for (let e = 0; e <= 64; e++) vc[e] = ye(Math.max(.04, e / 64));
function yc(e) {
	return vc[Math.max(0, Math.min(64, e * 64 + .5 | 0))];
}
function bc(e, t, n, r, i = 96, a = !0) {
	let o = Math.max(0, Math.min(1, t.age / t.life)), s = Math.sin(Math.PI * o) ** .78 * t.peakAlpha * (r ? 1 : .9);
	s <= .015 || ts(e, {
		eventId: t.eventId,
		variantIndex: t.variantIndex,
		motif: t.motif,
		x: t.x,
		y: t.y,
		size: 22 * t.scale,
		alpha: s,
		timeSec: n,
		seed: t.phase,
		night: t.night,
		dark: r,
		accent: t.accent,
		sparkRgb: t.sparkRgb,
		rotation: t.rot,
		spritePx: i,
		highDetail: a
	});
}
var xc = [
	"auto",
	1,
	2,
	3,
	4
], Sc = {
	ephemeral: "Ephemeral",
	pill: "Pill",
	both: "Both",
	off: "Off"
}, Cc = [
	{
		id: "all",
		label: "All (60)"
	},
	{
		id: "us_federal",
		label: "U.S. Fed"
	},
	{
		id: "cultural_seasonal",
		label: "Cultural"
	},
	{
		id: "world_religious",
		label: "World"
	},
	{
		id: "international",
		label: "Intl"
	}
];
function wc(e, t, n, r, i = 14) {
	let a = Math.max(0, r), o = Math.max(0, -r), s = Math.max(0, n), c = Math.max(0, -n), l = a + o + s + c;
	if (l < .001) return {
		x: Math.random() * e,
		y: -i
	};
	let u = Math.random() * l;
	return u < a ? {
		x: Math.random() * e,
		y: -i - Math.random() * 18
	} : u < a + o ? {
		x: Math.random() * e,
		y: t + i + Math.random() * 18
	} : u < a + o + s ? {
		x: -i - Math.random() * 18,
		y: Math.random() * t
	} : {
		x: e + i + Math.random() * 18,
		y: Math.random() * t
	};
}
function Tc({ colliderOptions: e, locationLabel: t, showStudioBadge: n = !0, showWeatherPill: r = !1, onTelemetry: i } = {}) {
	let { season: a, slot: s, locationName: c, weather: l, condition: u, power: d, intensity: f, rarity: p, tierLabel: m, frostPower: h, frost: g, humidityPct: _, humidity: v, humidityOverride: y, setHumidityOverride: b, wetBulbF: x, surfaceTempF: S, radiativeCoolingF: C, visibilityKm: w, windDirectionDeg: T, aerosolRegime: E, aerosolOverride: O, setAerosolOverride: ee, opticsOverride: k, setOpticsOverride: A, secondaryHazards: j, solar: te, lunar: N, optics: re, thermal: ie, air: P, activeEvents: F, holidayContext: I, upcomingEvents: L, relatedEvents: R, performanceSetting: ue, performanceTier: de, performanceProfile: B, hardwareCaps: me, setPerformanceSetting: ge, performanceGovernor: _e, enabled: ye, wxOverride: Se, powerOverride: we, intensityOverride: Te, eventOverrides: Ee, setWxOverride: ke, setPowerOverride: Ae, setIntensityOverride: Me, setEventOverrides: Ne, toggleEventOverride: Pe, resetOverrides: Fe, spectralSeed: Ie, sloughSignal: Le, triggerSlough: Re, holidayDisplay: ze, setHolidayDisplay: Be, badgeDismissed: Ve, dismissBadge: He, emitBasinDeposit: Ue, basinLevel: We, setBasinLevel: Ge, basinHud: Ke, basinClearingMethod: qe, setBasinClearingMethod: Je, dispatchBasinClear: Ye, dispatchBasinFill: Xe, getDeviceMotion: Ze, deviceMotionActive: Qe, deviceMotionPermission: $e, requestDeviceMotionPermission: et, simulatedTiltDeg: tt, setSimulatedTiltDeg: nt, demoMode: rt, commercialLicenseKey: it } = ic(), at = Ks(), ot = X(null), st = X(null), ct = X(null), lt = X(null), ut = X(i), dt = X(Ue), ft = X(Ze), pt = X(te), mt = X(N), ht = X(re), gt = X(ie), _t = X(P), vt = X(x), yt = X(S), bt = X(w), xt = X(j), St = X(B), Ct = X(_e), wt = X(null), [Tt, Et] = Z(!1), [Dt, Ot] = Z("all");
	J(() => {
		ut.current = i;
	}, [i]), J(() => {
		let t = St.current.dprCap;
		St.current = B, Ct.current = _e, lt.current && lt.current.setPerformanceConfig({
			maxColliders: e?.maxColliders ?? B.maxColliders,
			colliderScanMs: B.colliderScanMs,
			occlusionSamples: B.occlusionSamples
		}), t !== B.dprCap && wt.current?.();
	}, [
		B,
		_e,
		e
	]), J(() => {
		dt.current = Ue, ft.current = Ze, pt.current = te, mt.current = N, ht.current = re, gt.current = ie, _t.current = P, vt.current = x, yt.current = S, bt.current = w, xt.current = j;
	}, [
		Ue,
		Ze,
		te,
		N,
		re,
		ie,
		P,
		x,
		S,
		w,
		j
	]);
	let kt = l.available ? l.isDay !== !1 : s !== "night" && s !== "pre-dawn" && s !== "dusk";
	J(() => {
		lt.current && e && lt.current.configure(e);
	}, [e]), J(() => {
		Le > 0 && lt.current && lt.current.triggerThermalSlough();
	}, [Le]), J(() => {
		if (typeof document > "u") return;
		let e = 0, t = () => {
			e ||= requestAnimationFrame(() => {
				e = 0, wn(at, Ie);
			});
		};
		wn(at, Ie);
		let n = typeof MutationObserver < "u" ? new MutationObserver(() => t()) : null;
		return n && document.body && n.observe(document.body, {
			childList: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: ["data-wfx-temp-frost", "data-sensor-frost"]
		}), window.addEventListener("resize", t, { passive: !0 }), () => {
			e && cancelAnimationFrame(e), n?.disconnect(), window.removeEventListener("resize", t);
		};
	}, [at, Ie]), J(() => {
		let t = ot.current, n = st.current;
		if (!t || !n) return;
		let r = t.getContext("2d", {
			alpha: !0,
			desynchronized: !0
		}) ?? t.getContext("2d"), i = n.getContext("2d", {
			alpha: !0,
			desynchronized: !0
		}) ?? n.getContext("2d");
		if (!r || !i) return;
		if (!ye || (() => {
			try {
				return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? !1;
			} catch {
				return !1;
			}
		})()) {
			r.clearRect(0, 0, t.width, t.height), i.clearRect(0, 0, n.width, n.height);
			return;
		}
		ct.current ||= fc();
		let s = ct.current;
		lt.current ? e && lt.current.configure(e) : lt.current = new xi(e);
		let c = lt.current;
		c.setPerformanceConfig({
			maxColliders: e?.maxColliders ?? St.current.maxColliders,
			colliderScanMs: St.current.colliderScanMs,
			occlusionSamples: St.current.occlusionSamples
		});
		let m = 0, y = 0, b = 0, x = 0, S = 0, C = 0, w = 0, O = 0, ee = 0, k = 1, A = window.scrollY, j = () => {
			let e = Math.min(window.devicePixelRatio || 1, St.current.dprCap);
			k = e;
			let n = t.clientWidth || document.documentElement.clientWidth || window.innerWidth || 1280, i = t.clientHeight || document.documentElement.clientHeight || window.innerHeight || 720, a = Math.round(n * e), o = Math.round(i * e);
			(t.width !== a || t.height !== o || m !== n || y !== i) && (t.width = a, t.height = o), r.setTransform(e, 0, 0, e, 0, 0), m = n, y = i;
			let s = t.getBoundingClientRect();
			O = s.left, ee = s.top;
		}, te = (e = !1) => {
			let t = Math.min(window.devicePixelRatio || 1, St.current.dprCap), r = n.clientWidth || document.documentElement.clientWidth || m || 1280, a = y || window.innerHeight || 720, o = window.scrollY;
			A = o;
			let s = o < x + 40 || o + a > x + S - 40, c = e || s || S === 0 || b !== r;
			if (e || s || S === 0) {
				let t = Math.max(a, document.documentElement.scrollHeight), r = Math.max(0, t - a);
				(x > r || e || s || S === 0) && (x = Math.max(0, Math.min(r, o - 240)), S = Math.min(t - x, a + 480), n.style.top = `${x}px`, n.style.height = `${S}px`, c = !0);
			}
			let l = Math.round(r * t), u = Math.round(S * t);
			if ((n.width !== l || n.height !== u) && (n.width = l, n.height = u, c = !0), b = r, i.setTransform(t, 0, 0, t, 0, 0), c) {
				let e = n.getBoundingClientRect();
				C = e.left + window.scrollX, w = e.top + o;
			}
		}, N = g.windMph || l.windMph || 5, re = (T - 270 + 540) % 360 - 180, ie = new o(Ie, re), P = () => {
			c.syncElementFrost(h, at, re, Ie), c.syncBounds(!1, St.current.boundsSyncMs);
			let e = C - window.scrollX, t = w - A;
			i.clearRect(0, 0, b || m, S), c.render(i, at, e, t, "document");
		}, I = () => {
			j(), te(!0), c.refreshColliders(m, y, !0), P();
		};
		wt.current = I, I(), window.addEventListener("resize", I);
		let L = null;
		typeof ResizeObserver < "u" && (L = new ResizeObserver(() => I()), L.observe(document.documentElement));
		let R = !1;
		typeof document < "u" && document.fonts?.ready && document.fonts.ready.then(() => {
			R || (gr(), c.refreshColliders(m, y, !0), P());
		});
		let ue = (e) => c.onPointerMove(e.clientX, e.clientY), de = () => c.onPointerLeave(), B = (e) => {
			if (!(e.target instanceof Element)) return;
			let t = e.target.closest("button, a[href], [role=\"button\"], [onclick], [data-wfx-wordart], h1, h2, .wfx-pill, .jb-frost-bar");
			if (!t) return;
			let n = e.relatedTarget;
			n instanceof Node && t.contains(n) || c.onElementInteraction(t, "hover", e.clientX, e.clientY);
		}, me = (e) => {
			c.onPointerMove(e.clientX, e.clientY), c.onElementInteraction(e.target, "click", e.clientX, e.clientY), c.triggerBurst(e.clientX, e.clientY, 1);
		}, ge = (e) => {
			(e.propertyName === "transform" || e.propertyName === "scale" || e.propertyName === "translate") && c.onElementInteraction(e.target, "transition");
		}, _e = () => {
			let e = window.scrollY, t = e - A;
			A = e, t !== 0 && c.shiftBoundsByScroll(t), te(!1), c.refreshColliders(m, y, !1), P();
		};
		window.addEventListener("pointermove", ue, { passive: !0 }), window.addEventListener("pointerleave", de, { passive: !0 }), window.addEventListener("pointerover", B, { passive: !0 }), window.addEventListener("pointerdown", me, { passive: !0 }), window.addEventListener("transitionstart", ge, { passive: !0 }), window.addEventListener("scroll", _e, { passive: !0 });
		let we = m < 640, Te = St.current, Ee = Math.min(1.4, (we ? .65 : 1) * Te.particleScale), ke = Math.max(.05, Math.min(1, f)), Ae = ke ** 1.45, je = Se === "auto" && l.available && l.tempF !== void 0 && l.tempF !== void 0 ? l.tempF : u === "snow" || u === "freezing_rain" || u === "sleet" ? 31 - ke * 26 : u === "frost" || u === "freezing_fog" ? 44 - ke * 52 : u === "heat" ? 84 + ke * 22 : 54, Me = _, Ne = D(je), Pe = l.available && typeof l.cloudCover == "number" ? l.cloudCover : 25, Fe = l.available && typeof l.shortwaveWm2 == "number" ? l.shortwaveWm2 : kt ? 220 : 0, Le = _t.current.pressureHpa, Re = M(je, Me, {
			cloudCoverPct: Pe,
			windMph: N,
			shortwaveWm2: Fe,
			isDay: kt
		}), Be = he(Ne, Me, N, Fe), Ve = ae(Ne, Me), He = ne(Ne), Ue = u === "storm" ? 1.5 + Ae * 38 : u === "hail" ? 2 + Ae * 26 : u === "freezing_rain" ? .4 + Ae * 9 : .2 + Ae * 24, { medianDropMm: We } = ce(Ue), Ge = ve(l.available && typeof l.capeJKg == "number" ? l.capeJKg : 0, Ue, ke), Ke = [
			.28,
			.56,
			.72,
			.34,
			.82,
			.24
		], qe = [
			.14,
			.22,
			.34,
			.12,
			.68,
			.28
		], Je = [
			3.6,
			2.4,
			2.1,
			2.8,
			2.2,
			4.4
		], Ye = 0, Xe = u === "snow" || u === "sleet", Ze = u === "frost" || u === "freezing_fog";
		u === "snow" ? Ye = Math.round((8 + Ae * 332) * Ee) : u === "sleet" ? Ye = Math.round((6 + Ae * 64) * Ee) : Ze && (Ye = Math.round((5 + Ae * 115) * Ee));
		let Qe = Array.from({ length: Ye }, () => {
			let e = .22 + Math.random() * .78, t = oe(Ve.weights, Math.random()), n = Ke[t], r = qe[t] * (.65 + e * .75), i = se(Je[t] * (.7 + e * .6), n, r, Ne, Le, Me), a = Ze ? 10 + i * 16 * (.45 + ke * .6) : 14 + i * 34 * (.55 + ke * .65);
			return {
				x: Math.random() * m,
				y: Math.random() * y,
				vx: 0,
				vy: a,
				vtMs: Math.max(.18, i),
				r: Ze ? .6 + e * 1.4 : .9 + e * (1.5 + ke * 1.1),
				depth: e,
				fallSpeedPx: a,
				phase: Math.random() * Math.PI * 2,
				swayFreq: .7 + Math.random() * 1.1,
				swayAmp: (Xe ? 9 : 4) + e * (u === "snow" ? 10 + ke * 22 : 12),
				rot: Math.random() * Math.PI * 2,
				rotSpeed: (Math.random() - .5) * (t === 0 ? 1.1 : 1.7),
				variant: t,
				iceBlue: Math.random() > .62
			};
		}), $e = 0;
		u === "rain" || u === "freezing_rain" ? $e = Math.round((14 + Ae * 346) * Ee) : u === "storm" ? $e = Math.round((24 + Ae * 356) * Ee) : u === "sleet" ? $e = Math.round((12 + Ae * 158) * Ee) : u === "hail" && ($e = Math.round((8 + Ae * 92) * Ee));
		let et = u === "hail" || u === "sleet", tt = re * Math.PI / 180, nt = Math.cos(tt) * Math.min(.42, N / 45 * .34 + (u === "storm" || u === "hail" ? .08 : .03)), rt = Array.from({ length: $e }, () => {
			let e = .32 + Math.random() * .68, t = u === "hail" ? 6 + Ae * 26 + e * 14 : le(Ue, Math.random()), n = u === "hail" ? fe(t) : z(t, Le, Ne), r = n * (u === "hail" ? 38 : 74) * (.55 + e * .55), i = u === "hail" ? (1.8 + Math.sqrt(t) * .65) * (.65 + e * .45) : u === "sleet" ? 1.2 + e * 1.1 : .75 + t * .25;
			return {
				x: Math.random() * (m + 160) - 80,
				y: Math.random() * y,
				vy: r,
				vx: r * nt,
				baseVy: r,
				diameterMm: t,
				len: 7 + n / 9.2 * (10 + e * (10 + ke * 14)),
				r: i,
				depth: e,
				alpha: .1 + e * (.12 + ke * .28),
				spin: Math.random() * Math.PI * 2,
				bounces: 0
			};
		}), it = [], Tt = u === "wind" ? Math.round((2 + Ae * 22) * (we ? .7 : 1)) : 0, Et = Array.from({ length: Tt }, () => ({
			x: Math.random() * m,
			y: 40 + Math.random() * (y - 80),
			len: 95 + Math.random() * (120 + ke * 200),
			speed: 190 + ke * 540 + Math.random() * 140,
			amp: 4 + Math.random() * (6 + ke * 16),
			freq: .018 + Math.random() * .015,
			phase: Math.random() * Math.PI * 2,
			alpha: .05 + ke * .18 + Math.random() * .05
		})), Dt = [];
		for (let e of F) for (let t of e.sparkRgb) Dt.includes(t) || Dt.push(t);
		let Ot = ze !== "off" && F.some((e) => !!e.fireworks), At = xt.current.includes("blowing_snow"), jt = 0;
		u === "wind" ? jt = Math.round((5 + Ae * 58) * Ee) : u === "heat" ? jt = Math.round((6 + Ae * 56) * Ee) : u === "haze" ? jt = Math.round((8 + Ae * 64) * Ee) : u === "fog" && (jt = Math.round((6 + Ae * 48) * Ee)), E === "wildfire_smoke" || E === "blowing_dust" || E === "pollen" ? jt = Math.max(jt, Math.round((24 + Ae * 38) * Ee)) : At && (jt = Math.max(jt, Math.round(28 * Ee)));
		let Mt = u === "haze" || u === "fog" || u === "heat" || E === "wildfire_smoke" || E === "urban_haze" || E === "pollen", Nt = Array.from({ length: jt }, (e, t) => ({
			x: Math.random() * m,
			y: E === "blowing_dust" || At ? y * (.55 + Math.random() * .43) : Math.random() * y,
			vy: u === "heat" ? -(6 + Math.random() * 10) : E === "wildfire_smoke" ? 2 + Math.random() * 6 : E === "pollen" ? (Math.random() - .5) * 6 : (Math.random() - .5) * 8,
			vx: u === "wind" || E === "blowing_dust" || At ? (Math.cos(tt) || 1) * (150 + d * 65 + Math.random() * 90) : Mt ? (Math.cos(tt) || 1) * (8 + Math.random() * 14) : (Math.random() - .5) * 10,
			r: u === "wind" ? 2.6 + Math.random() * 2.4 : E === "pollen" ? 1.2 + Math.random() * 1.4 : 1 + Math.random() * 1.6,
			phase: Math.random() * Math.PI * 2,
			freq: Mt && u !== "wind" ? .22 + Math.random() * .35 : .9 + Math.random() * 1.6,
			colorIdx: t % 5,
			rot: Math.random() * Math.PI * 2,
			rotSpeed: (Math.random() - .5) * 4.5,
			pitch: Math.random() * Math.PI * 2,
			pitchSpeed: (Math.random() - .5) * 6.5,
			species: or(t, a === "spring"),
			leaf: u === "wind" && a === "fall",
			petal: u === "wind" && a === "spring"
		})), V = ze === "off" ? [] : Dt, Pt = (ze === "ephemeral" || ze === "both") && F.length > 0, Ft = V.length > 0 ? Math.round((Ot ? 26 : Pt ? 24 : 16) * (F.length > 1 ? 1.25 : 1) * Ee) : 0, It = Array.from({ length: Ft }, (e, t) => ({
			x: Math.random() * m,
			y: Math.random() * y,
			vy: -(6 + Math.random() * 14),
			vx: (Math.random() - .5) * 8,
			r: 1 + Math.random() * 1.9,
			phase: Math.random() * Math.PI * 2,
			freq: .8 + Math.random() * 1.4,
			colorIdx: t % Math.max(1, V.length),
			rot: 0,
			rotSpeed: 0
		})), Lt = /* @__PURE__ */ new Map(), Rt = (e) => {
			let t = Lt.get(e) ?? 0;
			return Lt.set(e, t + 1), t;
		}, zt = Pt ? F.flatMap((e, t) => {
			let n = we ? 2 : 3;
			return Array.from({ length: n }, (n, r) => _c(e, m, y, t * 2 + r, !0, Rt(e.id)));
		}) : [], Bt = v.condensationIndex >= .14 && je > 38 && h === 0, Vt = Bt ? Array.from({ length: Math.round((3 + v.vaporDensity * 10) * Ee) }, (e, t) => ({
			x: Math.random() * m,
			y: Math.random() * y,
			vx: (t % 2 == 0 ? 1 : -1) * (4 + Math.random() * 10 + N * .4),
			vy: (Math.random() - .5) * 3,
			rx: 56 + Math.random() * 88,
			ry: 16 + Math.random() * 24,
			phase: Math.random() * Math.PI * 2,
			alpha: (.045 + v.vaporDensity * .095) * (at ? 1 : .72)
		})) : [], Ht = Bt ? Array.from({ length: Math.round((8 + v.condensationIndex * 26) * Ee) }, (e, t) => {
			let n = 1.4 + v.condensationIndex * (1.8 + Math.random() * 1.9);
			return {
				xFrac: .04 + Math.random() * .92,
				topOffset: Math.random() * 6,
				colliderIdx: t,
				r: n * (.4 + Math.random() * .6),
				maxR: n,
				dripY: 0,
				creepSpeed: Me >= 86 ? 4 + Math.random() * 7 : 0,
				phase: Math.random() * Math.PI * 2
			};
		}) : [], Ut = u === "clear" && !kt ? Math.round(([
			18,
			30,
			46,
			68
		][d - 1] ?? 30) * Ee) : 0, Wt = Array.from({ length: Ut }, () => ({
			x: Math.random() * m,
			y: y * .48 * Math.random(),
			r: .7 + Math.random() * 1.3,
			phase: Math.random() * Math.PI * 2,
			freq: .8 + Math.random() * 1.8
		})), Gt = [], Kt = [], H = [], qt = u === "storm" ? Ge.meanIntervalMs : 999999, Jt = u === "storm" ? performance.now() + 900 : 1e400, Yt = ht.current.meteorShower ? performance.now() + 2800 : 1e400, Xt = 0, Zt = Ot ? performance.now() + 1800 : 1e400, Qt = 0, $t = (e) => {
			dt.current(e);
		}, en = 0, tn = 0, nn = 0, rn = 0, an = Math.max(60, Ct.current.getDisplayHz()), on = 1, sn = 0, cn = [], ln = [], un = [], dn = [], fn = [], pn = [], mn = (e) => {
			if (document.hidden) {
				en = 0, nn = 0;
				return;
			}
			let t = nn ? e - nn : 16.67;
			nn = e, Ct.current.observeRafTick(t);
			let n = St.current, o = Ct.current.getSnapshot(), l = Math.max(60, Ct.current.getEffectiveTargetFps("main")), f = tn ? e - tn : t;
			if (!So(e, tn, l, o.displayHz)) {
				en = requestAnimationFrame(mn);
				return;
			}
			let g = Math.min(.1, Math.max(.002, f / 1e3));
			tn = e, rn += g, an = an * .88 + Math.min(480, 1 / Math.max(.002, g)) * .12;
			let _ = performance.now(), x = Math.max(.12, Te.particleScale), D = Math.min(1, n.particleScale * (o.setting === "auto" ? o.dynamicScale : 1) / x), j = at;
			r.clearRect(0, 0, m, y), c.refreshColliders(m, y, !1), c.syncElementFrost(h, j, re, Ie), c.syncBounds(!1, n.boundsSyncMs);
			let M = ie.sample(m * .5, y * .5, rn, N, d), ne = ft.current(), P = Yn(ne), I = P.active, L = P.gx, R = P.gy, ae = -R, oe = L, se = 9.80665 * Math.max(.22, P.inPlaneMag);
			c.setDeviceMotion(ne);
			let ce = [];
			c.step(g, u, d, a, N, ce, {
				tempF: je,
				humidity: Me,
				intensity: ke,
				isDay: kt,
				windDirectionDeg: T,
				cloudCoverPct: Pe,
				shortwaveWm2: Fe,
				pressureHpa: Le,
				vpdHpa: Be.vpdHpa,
				precipMmH: Ue,
				aerosolRegime: E,
				onBasinDeposit: $t
			});
			for (let e = 0; e < ce.length; e++) {
				let t = ce[e];
				Nt.length < 90 && Nt.push({
					x: t.x,
					y: t.y,
					vx: t.vx,
					vy: t.vy,
					r: t.r,
					phase: Math.random() * Math.PI * 2,
					freq: 1.5,
					colorIdx: t.colorIdx,
					rot: t.rot,
					rotSpeed: t.rotSpeed,
					pitch: .3,
					pitchSpeed: (Math.random() - .5) * 8,
					species: t.species ?? or(t.colorIdx, !!t.isPetal),
					leaf: !t.isPetal,
					petal: t.isPetal
				});
			}
			if (u === "snow" && ke >= .78) {
				let e = pe(Math.max(.18, 1.4 - (ke - .78) * 5.2), .08) * .42, t = r.createLinearGradient(0, 0, 0, y);
				t.addColorStop(0, j ? `rgba(203, 213, 225, ${e.toFixed(3)})` : `rgba(241, 245, 249, ${(e * 1.4).toFixed(3)})`), t.addColorStop(1, j ? `rgba(148, 163, 184, ${(e * .4).toFixed(3)})` : `rgba(226, 232, 240, ${(e * .55).toFixed(3)})`), r.fillStyle = t, r.fillRect(0, 0, m, y);
			}
			if (Wt.length > 0) {
				let e = Math.max(.35, 1 - mt.current.illumination * .48);
				for (let t = 0; t < Wt.length; t++) {
					let n = Wt[t];
					n.phase += g * n.freq;
					let i = (.22 + .78 * (.5 + .5 * Math.sin(n.phase))) * e;
					r.fillStyle = j ? `rgba(248, 250, 252, ${(i * .68).toFixed(3)})` : `rgba(255, 255, 255, ${(i * .55).toFixed(3)})`, r.beginPath(), r.arc(n.x, n.y, n.r, 0, Math.PI * 2), r.fill();
				}
			}
			ht.current.meteorShower && e >= Yt && (H.push({
				x: m * (.15 + Math.random() * .7),
				y: y * (.04 + Math.random() * .2),
				vx: (Math.random() > .5 ? 1 : -1) * (340 + Math.random() * 240),
				vy: 160 + Math.random() * 140,
				len: 42 + Math.random() * 44,
				age: 0,
				maxAge: .48 + Math.random() * .25
			}), Yt = e + 2600 + Math.random() * 4500);
			for (let e = H.length - 1; e >= 0; e--) {
				let t = H[e];
				if (t.age += g, t.age >= t.maxAge) {
					H.splice(e, 1);
					continue;
				}
				t.x += t.vx * g, t.y += t.vy * g;
				let n = Math.sin(t.age / t.maxAge * Math.PI) * .85, i = Math.max(1, Math.hypot(t.vx, t.vy)), a = t.x - t.vx / i * t.len, o = t.y - t.vy / i * t.len, s = r.createLinearGradient(a, o, t.x, t.y);
				s.addColorStop(0, "rgba(255,255,255,0)"), s.addColorStop(1, `rgba(248,250,252,${n.toFixed(3)})`), r.strokeStyle = s, r.lineWidth = 1.4, r.beginPath(), r.moveTo(a, o), r.lineTo(t.x, t.y), r.stroke();
			}
			if (Qe.length > 0) {
				let t = Math.min(Qe.length, Math.max(6, Math.round(Qe.length * D))), i = 1 / Math.max(1, y);
				cn.length = 0, ln.length = 0, un.length = 0;
				for (let a = 0; a < t; a++) {
					let t = Qe[a], o = ie.sample(t.x, t.y, rn, N, d), l = De(.0045 + t.depth * .004, Math.max(.25, t.vtMs), .2);
					t.phase += g * Math.max(t.swayFreq, l * .35), t.rot += (t.rotSpeed + (I ? P.omegaZ * .6 : 0)) * g;
					let u = yc(Math.max(.04, 1 - t.y * i)), f = c.applyAirForce(t, g, 1), p = Math.sin(t.phase) * t.swayAmp * .55, h = t.fallSpeedPx * (.75 + t.depth * .45) * (.35 + .65 * Math.max(.15, P.inPlaneMag)), _ = t.vx - o.vx * t.depth * u, v = t.vy - o.vy * .22 * t.depth * u, b = Oe(t.rotSpeed, _, v, .035), x = h * L + p * ae + o.vx * t.depth * u + (I ? P.ix * 360 + P.omegaZ * (t.y - y * .5) * .08 : 0), S = h * R + p * oe + o.vy * .22 * t.depth * u + (I ? P.iy * 360 - P.omegaZ * (t.x - m * .5) * .08 : 0), C = be(t.vtMs * .7 + .3, se), w = 1 - Math.exp(-g / C);
					if (t.vx += (x - t.vx) * w + (f.dvx * 16 + b.ax * g), t.vy += (S - t.vy) * w + (f.dvy * 12 + b.ay * g), t.x += t.vx * g, t.y += t.vy * g, Xe && R > .12 && c.tryDepositSnowflake(t.x, t.y, t.r, d, t.iceBlue)) {
						let e = wc(m, y, h * L + o.vx, h * R, 12);
						t.x = e.x, t.y = e.y, t.vx = h * L + o.vx * .5, t.vy = h * R;
					}
					if (t.y > y + 14 && R > .2) {
						Xe && e - Qt > 48 && Math.random() < .22 && (Qt = e, $t({
							kind: "snow",
							xNorm: Math.max(.01, Math.min(.99, t.x / Math.max(1, m))),
							mass: .45 + t.depth * .4,
							velocityY: Math.hypot(t.vx, t.vy),
							radius: t.r
						}));
						let n = wc(m, y, h * L + o.vx, h * R, 12);
						t.x = n.x, t.y = n.y, t.vx = h * L + o.vx * .5, t.vy = h * R;
					} else if (t.y < -18 || t.y > y + 18 || t.x < -18 || t.x > m + 18) {
						let e = wc(m, y, h * L + o.vx, h * R, 12);
						t.x = e.x, t.y = e.y, t.vx = h * L + o.vx * .5, t.vy = h * R;
					}
					let T = (.24 + t.depth * .62) * Math.min(1, .5 + d * .14);
					if (Ze) {
						let e = .45 + .55 * Math.sin(t.phase * 2.1), i = T * e;
						r.fillStyle = t.iceBlue ? `rgba(${j ? "186,230,253" : "125,211,252"},${i.toFixed(3)})` : `rgba(255,255,255,${i.toFixed(3)})`, r.beginPath(), r.arc(t.x, t.y, t.r, 0, Math.PI * 2), r.fill(), t.depth > .72 && e > .78 && n.tier !== "potato" && (r.strokeStyle = `rgba(240,249,255,${(i * .75).toFixed(3)})`, r.lineWidth = .7, r.beginPath(), r.moveTo(t.x - t.r * 2.2, t.y), r.lineTo(t.x + t.r * 2.2, t.y), r.moveTo(t.x, t.y - t.r * 2.2), r.lineTo(t.x, t.y + t.r * 2.2), r.stroke());
					} else if (t.depth > .52 && s[t.variant] && n.tier !== "potato") {
						let e = 6 + t.depth * (6.5 + d * 1.4), n = Math.cos(t.rot), i = Math.sin(t.rot);
						r.globalAlpha = Math.min(.92, T), r.setTransform(k * n, k * i, -k * i, k * n, k * t.x, k * t.y), r.drawImage(s[t.variant], -e * .5, -e * .5, e, e);
					} else t.iceBlue ? un.push(t.x, t.y, t.r) : T > .52 ? ln.push(t.x, t.y, t.r) : cn.push(t.x, t.y, t.r);
				}
				if (r.setTransform(k, 0, 0, k, 0, 0), r.globalAlpha = 1, cn.length > 0) {
					r.fillStyle = "rgba(248,250,252,0.42)", r.beginPath();
					for (let e = 0; e < cn.length; e += 3) {
						let t = cn[e], n = cn[e + 1], i = cn[e + 2];
						r.moveTo(t + i, n), r.arc(t, n, i, 0, Math.PI * 2);
					}
					r.fill();
				}
				if (ln.length > 0) {
					r.fillStyle = "rgba(248,250,252,0.74)", r.beginPath();
					for (let e = 0; e < ln.length; e += 3) {
						let t = ln[e], n = ln[e + 1], i = ln[e + 2];
						r.moveTo(t + i, n), r.arc(t, n, i, 0, Math.PI * 2);
					}
					r.fill();
				}
				if (un.length > 0) {
					r.fillStyle = j ? "rgba(186,230,253,0.68)" : "rgba(125,211,252,0.68)", r.beginPath();
					for (let e = 0; e < un.length; e += 3) {
						let t = un[e], n = un[e + 1], i = un[e + 2];
						r.moveTo(t + i, n), r.arc(t, n, i, 0, Math.PI * 2);
					}
					r.fill();
				}
			}
			if (rt.length > 0) {
				let t = Math.min(rt.length, Math.max(8, Math.round(rt.length * D))), n = 1 / Math.max(1, y);
				r.lineCap = "round";
				let i = u === "freezing_rain" || u === "sleet";
				dn.length = 0, fn.length = 0, pn.length = 0;
				for (let a = 0; a < t; a++) {
					let t = rt[a], o = t.y, s = yc(Math.max(.04, 1 - t.y * n)), l = ie.sample(t.x, t.y, rn, N, d);
					et && (t.vx += (980 * L + (I ? P.ix * 420 : 0)) * g, t.vy += (980 * R + (I ? P.iy * 420 : 0)) * g);
					let f = c.applyAirForce(t, g, .32), p = t.baseVy * nt * s, h = t.baseVy * (.35 + .65 * Math.max(.18, P.inPlaneMag)), _ = h * L + p + l.vx * (.45 + t.depth * .55) * s + (I ? P.ix * 360 : 0), v = h * R + (I ? P.iy * 360 : 0) + l.vy * .16 * s, b = be(t.baseVy / 74, se), x = 1 - Math.exp(-g / b);
					et ? t.vx += f.dvx * 2.5 : (t.vx += (_ - t.vx) * Math.max(.14, x) + f.dvx * 2.5, t.vy += (v - t.vy) * Math.max(.14, x) + f.dvy * 2), t.y += t.vy * g, t.x += t.vx * g, t.spin += (4.5 + (I ? Math.abs(P.omegaZ) : 0)) * g;
					let S = R > .25 && t.vy > 40 ? t.vx / t.vy : 0, C = !et && R > .25 && c.isInPrecipShadow(t.x, t.y, S), w = !et && Be.virgaEvapFactor > .2 ? Math.max(.28, 1 - t.y / Math.max(1, y) * Be.virgaEvapFactor * .72) : 1, T = t.vy > 0 && R > .15 ? c.tryCollideDrop(t.x, t.y, o, i) : null;
					if (T) {
						if (et && t.bounces < 1) {
							t.y = T.hitY - 1, t.vy = -Math.abs(t.vy) * (u === "hail" ? .38 : .24), t.vx += (Math.random() - .5) * 150, t.bounces++, it.length < 56 && it.push({
								x: t.x,
								y: T.hitY,
								age: 0,
								maxAge: .24,
								maxR: u === "hail" ? 10 + d * 1.5 : 5.5
							});
							continue;
						}
						it.length < 56 && Math.random() < .45 && it.push({
							x: t.x,
							y: T.hitY,
							age: 0,
							maxAge: .22,
							maxR: 4.5 + d * 1.2
						});
						let e = wc(m, y, h * L + p, h * R, 24);
						t.x = e.x, t.y = e.y, t.vx = h * L + p, t.vy = h * R, t.bounces = 0;
					} else {
						if (t.y >= y - 3 && R > .2) {
							if (et && t.bounces < 1) {
								t.y = y - 3, t.vy = -Math.abs(t.vy) * (u === "hail" ? .36 : .25), t.vx += (Math.random() - .5) * 140, t.bounces++, it.length < 48 && it.push({
									x: t.x,
									y: y - 2,
									age: 0,
									maxAge: .28,
									maxR: u === "hail" ? 12 + d * 2 : 7
								});
								continue;
							}
							e - Qt > 42 && Math.random() < .3 && (Qt = e, $t({
								kind: u === "hail" ? "hail" : "rain",
								xNorm: Math.max(.01, Math.min(.99, t.x / Math.max(1, m))),
								mass: u === "hail" ? .7 + t.depth * .6 : .3 + t.diameterMm * .14,
								velocityY: Math.hypot(t.vx, t.vy),
								radius: t.r
							})), !et && Math.random() < .25 && it.length < 42 && it.push({
								x: t.x,
								y: y - 2,
								age: 0,
								maxAge: .24,
								maxR: 5 + d * 1.4
							});
							let n = wc(m, y, h * L + p, h * R, 24);
							t.x = n.x, t.y = n.y, t.vx = h * L + p, t.vy = h * R, t.bounces = 0;
						} else if (t.x > m + 90 || t.x < -90 || t.y > y + 32 || t.y < -42) {
							let e = wc(m, y, h * L + p, h * R, 24);
							t.x = e.x, t.y = e.y, t.vx = h * L + p, t.vy = h * R, t.bounces = 0;
						}
						if (!C) {
							if (u === "hail") {
								r.save(), r.translate(t.x, t.y), r.rotate(t.spin), r.beginPath();
								for (let e = 0; e < 5; e++) {
									let n = e / 5 * Math.PI * 2, i = Math.cos(n) * t.r, a = Math.sin(n) * t.r * .9;
									e === 0 ? r.moveTo(i, a) : r.lineTo(i, a);
								}
								r.closePath(), r.fillStyle = j ? `rgba(224,242,254,${Math.min(.92, t.alpha + .42).toFixed(3)})` : `rgba(186,230,253,${Math.min(.92, t.alpha + .48).toFixed(3)})`, r.fill(), r.strokeStyle = "rgba(255,255,255,0.85)", r.lineWidth = .8, r.stroke(), r.restore();
							} else if (u === "sleet") r.beginPath(), r.arc(t.x, t.y, t.r, 0, Math.PI * 2), r.fillStyle = `rgba(224,242,254,${Math.min(.88, t.alpha + .35).toFixed(3)})`, r.fill();
							else {
								let e = 1 + (1 - xe(t.diameterMm)) * .22, n = t.len * w * e, r = Math.max(.001, Math.hypot(t.vx, t.vy)), i = t.vx / r, a = t.vy / r;
								t.depth < .55 ? dn.push(t.x, t.y, t.x - n * i, t.y - n * a) : t.depth < .82 ? fn.push(t.x, t.y, t.x - n * i, t.y - n * a) : pn.push(t.x, t.y, t.x - n * i, t.y - n * a);
							}
						}
					}
				}
				let a = u === "freezing_rain" ? "224,242,254" : j ? "186,230,253" : "14,116,144";
				if (dn.length > 0) {
					r.lineWidth = .85, r.strokeStyle = `rgba(${a},${(.24 * Math.min(1, .55 + d * .14)).toFixed(3)})`, r.beginPath();
					for (let e = 0; e < dn.length; e += 4) r.moveTo(dn[e], dn[e + 1]), r.lineTo(dn[e + 2], dn[e + 3]);
					r.stroke();
				}
				if (fn.length > 0) {
					r.lineWidth = 1.2, r.strokeStyle = `rgba(${a},${(.4 * Math.min(1, .55 + d * .14)).toFixed(3)})`, r.beginPath();
					for (let e = 0; e < fn.length; e += 4) r.moveTo(fn[e], fn[e + 1]), r.lineTo(fn[e + 2], fn[e + 3]);
					r.stroke();
				}
				if (pn.length > 0) {
					r.lineWidth = 1.65, r.strokeStyle = `rgba(${a},${(.58 * Math.min(1, .55 + d * .14)).toFixed(3)})`, r.beginPath();
					for (let e = 0; e < pn.length; e += 4) r.moveTo(pn[e], pn[e + 1]), r.lineTo(pn[e + 2], pn[e + 3]);
					r.stroke();
				}
				for (let e = it.length - 1; e >= 0; e--) {
					let t = it[e];
					if (t.age += g, t.age >= t.maxAge) {
						it.splice(e, 1);
						continue;
					}
					let n = t.age / t.maxAge, i = 2 + n * t.maxR, a = (1 - n) * .48;
					r.beginPath(), r.ellipse(t.x, t.y, i, i * .3, 0, 0, Math.PI * 2), r.strokeStyle = `rgba(224,242,254,${a.toFixed(3)})`, r.lineWidth = .85, r.stroke();
				}
			}
			if (u === "storm") {
				if (e >= Jt) {
					let t = pc(m, y, d, void 0, Ge.icFraction);
					Gt.push(t), Xt = t.flashStrength, Jt = e + qt * (.55 + Math.random() * .9);
				}
				if (Xt > .002) {
					let e = r.createLinearGradient(0, 0, 0, y * .65);
					e.addColorStop(0, `rgba(224,231,255,${Xt.toFixed(3)})`), e.addColorStop(1, "rgba(224,231,255,0)"), r.fillStyle = e, r.fillRect(0, 0, m, y * .65), Xt *= .83;
				}
				for (let e = Gt.length - 1; e >= 0; e--) {
					let t = Gt[e];
					if (t.age += g, t.age >= t.maxAge) {
						Gt.splice(e, 1);
						continue;
					}
					let n = t.age / t.maxAge, i = n < .22 ? 1 : n < .36 ? .25 : n < .5 ? .85 : Math.max(0, 1 - (n - .5) * 2);
					if (i <= .02) continue;
					if (t.kind === "ic") {
						let e = r.createRadialGradient(t.cloudX, t.cloudY, 8, t.cloudX, t.cloudY, t.cloudRadius);
						e.addColorStop(0, `rgba(224,231,255,${(i * .38).toFixed(3)})`), e.addColorStop(.55, `rgba(165,180,252,${(i * .16).toFixed(3)})`), e.addColorStop(1, "rgba(165,180,252,0)"), r.fillStyle = e, r.beginPath(), r.arc(t.cloudX, t.cloudY, t.cloudRadius, 0, Math.PI * 2), r.fill();
					}
					let a = t.kind === "cg" && n < .14 ? Math.max(1, Math.ceil(n / .14 * t.segments.length)) : t.segments.length;
					r.lineCap = "round", r.lineJoin = "round", r.strokeStyle = `rgba(165,180,252,${(i * (t.kind === "ic" ? .28 : .42)).toFixed(3)})`, r.beginPath();
					for (let e = 0; e < a; e++) {
						let n = t.segments[e];
						r.moveTo(n[0], n[1]), r.lineTo(n[2], n[3]);
					}
					r.lineWidth = t.kind === "ic" ? 4 + d * .8 : 6 + d, r.stroke(), r.strokeStyle = `rgba(255,255,255,${(i * (t.kind === "ic" ? .65 : .95)).toFixed(3)})`;
					for (let e = 0; e < a; e++) {
						let n = t.segments[e];
						r.beginPath(), r.moveTo(n[0], n[1]), r.lineTo(n[2], n[3]), r.lineWidth = n[4], r.stroke();
					}
				}
			}
			if (Et.length > 0) {
				r.lineCap = "round";
				for (let e = 0; e < Et.length; e++) {
					let t = Et[e];
					t.x += t.speed * g, t.phase += g * 3.5, t.x - t.len > m + 40 && (t.x = -40, t.y = 40 + Math.random() * (y - 80));
					let n = r.createLinearGradient(t.x - t.len, t.y, t.x, t.y), i = j ? "224,242,254" : "21,128,61";
					n.addColorStop(0, `rgba(${i},0)`), n.addColorStop(.55, `rgba(${i},${t.alpha.toFixed(3)})`), n.addColorStop(1, `rgba(${i},0)`), r.strokeStyle = n, r.lineWidth = 1.2 + d * .25, r.beginPath();
					for (let e = 0; e <= 10; e++) {
						let n = t.x - t.len + t.len * e / 10, i = t.y + Math.sin(n * t.freq + t.phase) * t.amp;
						e === 0 ? r.moveTo(n, i) : r.lineTo(n, i);
					}
					r.stroke();
				}
			}
			if (Nt.length > 0) for (let e = 0; e < Nt.length; e++) {
				let t = Nt[e];
				t.phase += g * t.freq, t.rot += t.rotSpeed * g;
				let n = ie.sample(t.x, t.y, rn, N, d), i = c.applyAirForce(t, g, 1.35), a = !!(t.leaf || t.petal), o = a ? 68 : 18, s = a ? Oe(t.rotSpeed, t.vx - n.vx * .48, t.vy - n.vy * .36, .04) : {
					ax: 0,
					ay: 0
				}, l = a ? .48 : .16, f = a ? .36 : .12, p = a ? 10 : 3.2, h = a ? 10 : 2.4, _ = I && Math.abs(P.ix) > .08 ? P.ix * (a ? 220 : 95) : 0, v = I && Math.abs(P.iy) > .08 ? P.iy * (a ? 220 : 95) : 0;
				if (t.x += (t.vx + n.vx * l + Math.sin(t.phase) * p + (I ? L * o : 0) + _ + s.ax) * g + i.dvx * g * (a ? 18 : 6), t.y += (t.vy + n.vy * f + Math.cos(t.phase * .8) * h + (I ? R * o : 0) + v + s.ay) * g + i.dvy * g * (a ? 14 : 5), (t.leaf || t.petal) && R > .15 && c.trySettleLeaf(t.x, t.y, t.r, t.colorIdx, !!t.petal)) {
					let e = wc(m, y, t.vx + L * o, t.vy + R * o, 14);
					t.x = e.x, t.y = e.y;
				}
				if (t.x > m + 16 || t.x < -16 || t.y < -16 || t.y > y + 16) {
					let e = wc(m, y, t.vx + (I ? L * o : 0), t.vy + (I ? R * o : 0), 12);
					t.x = e.x, t.y = e.y;
				}
				if (t.leaf || t.petal) t.pitch = (t.pitch ?? .25) + (t.pitchSpeed ?? 3.6) * g, dr(r, t.x, t.y, {
					species: t.species ?? or(t.colorIdx + e, !!t.petal),
					paletteIdx: t.colorIdx,
					size: Math.max(4.4, t.r * 1.45),
					rot: t.rot,
					pitch: t.pitch,
					roll: Math.sin(t.phase * 1.3) * .4,
					alpha: .92,
					isDark: at,
					shadow: !1
				});
				else {
					let e = E === "wildfire_smoke" ? t.colorIdx === 0 ? "226,232,240" : t.colorIdx === 1 ? "251,146,60" : "148,163,184" : E === "blowing_dust" ? "214,168,104" : E === "pollen" ? "250,204,21" : At ? "241,245,249" : u === "heat" ? "253,224,71" : u === "haze" ? "217,119,6" : "226,232,240", n = (.2 + .12 * (.5 + .5 * Math.sin(t.phase))) * (.55 + d * .12);
					r.beginPath(), r.arc(t.x, t.y, t.r, 0, Math.PI * 2), r.fillStyle = `rgba(${e},${n.toFixed(3)})`, r.fill();
				}
			}
			if (Vt.length > 0) for (let e = 0; e < Vt.length; e++) {
				let t = Vt[e];
				t.phase += g * .75, t.x += (t.vx + M.vx * .18) * g, t.y += (t.vy + Math.sin(t.phase) * 4) * g, t.x > m + t.rx ? t.x = -t.rx : t.x < -t.rx && (t.x = m + t.rx), t.y < -t.ry ? t.y = y + t.ry : t.y > y + t.ry && (t.y = -t.ry);
				let n = t.alpha * (.7 + .3 * Math.sin(t.phase)), i = r.createRadialGradient(t.x, t.y, t.ry * .15, t.x, t.y, t.rx);
				i.addColorStop(0, `rgba(186, 230, 253, ${n.toFixed(3)})`), i.addColorStop(.55, `rgba(224, 242, 254, ${(n * .45).toFixed(3)})`), i.addColorStop(1, "rgba(186, 230, 253, 0)"), r.fillStyle = i, r.beginPath(), r.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, Math.PI * 2), r.fill();
			}
			if (Ht.length > 0 && c.colliders.length > 0) for (let e = 0; e < Ht.length; e++) {
				let t = Ht[e], n = c.colliders[t.colliderIdx % c.colliders.length];
				if (!n || n.fixed) continue;
				t.phase += g * 1.4;
				let i = I && Ce(t.r * 1.5, Math.hypot(L + P.ix, R + P.iy) * 9.80665), a = I && (P.shakeG > .6 || i) && t.r > t.maxR * .55;
				if (t.creepSpeed > 0 && t.r > t.maxR * .85 || a) {
					let e = Math.max(14, t.creepSpeed) * Math.max(.28, P.inPlaneMag);
					t.dripY += R * e * g, I && Math.abs(L) > .06 && (t.xFrac = Math.max(.06, Math.min(.94, t.xFrac + L * Math.max(.18, e / Math.max(32, n.width)) * g))), (Math.abs(t.dripY) > Math.min(36, n.height * .45) || R < -.2 && t.dripY < -2) && (t.dripY = 0, t.r = t.maxR * .45);
				} else t.r = Math.min(t.maxR, t.r + g * .12 * v.condensationIndex);
				let o = n.left + t.xFrac * n.width, s = n.top + t.topOffset + t.dripY;
				if (s < -10 || s > y + 10) continue;
				t.dripY > 2 && (r.strokeStyle = j ? "rgba(186, 230, 253, 0.18)" : "rgba(14, 116, 144, 0.16)", r.lineWidth = Math.max(.7, t.r * .35), r.beginPath(), r.moveTo(o, n.top + t.topOffset), r.lineTo(o, s), r.stroke());
				let l = .28 + v.condensationIndex * .42;
				r.fillStyle = j ? `rgba(186, 230, 253, ${(l * .65).toFixed(3)})` : `rgba(56, 189, 248, ${(l * .5).toFixed(3)})`, r.beginPath(), r.arc(o, s, t.r, 0, Math.PI * 2), r.fill(), r.fillStyle = `rgba(255, 255, 255, ${Math.min(.85, l * 1.25).toFixed(3)})`, r.beginPath(), r.arc(o - t.r * .32, s - t.r * .32, Math.max(.55, t.r * .34), 0, Math.PI * 2), r.fill();
			}
			if (zt.length > 0) for (let e = 0; e < zt.length; e++) {
				let t = zt[e];
				if (t.age += g, t.age >= t.life) {
					let n = F.find((e) => e.id === t.eventId) ?? F[0];
					if (n) {
						zt[e] = _c(n, m, y, e + Math.floor(Math.random() * 5), !1, Rt(n.id));
						continue;
					}
				}
				let i = ie.sample(t.x, t.y, rn, N, d);
				t.x += (t.vx + i.vx * .14) * g, t.y += (t.vy + i.vy * .1) * g, t.rot += t.rotSpeed * g, bc(r, t, rn, j, n.motifSpritePx, n.tier !== "potato");
			}
			if (V.length > 0 && It.length > 0) {
				for (let e = 0; e < It.length; e++) {
					let t = It[e];
					t.phase += g * t.freq;
					let n = c.applyAirForce(t, g, .9);
					t.y += t.vy * g + n.dvy * g * 10, t.x += (t.vx + Math.sin(t.phase) * 7) * g + n.dvx * g * 12, t.y < -12 && (t.y = y + 10, t.x = Math.random() * m), t.x > m + 12 ? t.x = -8 : t.x < -12 && (t.x = m + 8);
					let i = (.35 + .65 * (.5 + .5 * Math.sin(t.phase * 1.4))) * (j ? .54 : .42), a = V[t.colorIdx % V.length] ?? V[0];
					r.beginPath(), r.arc(t.x, t.y, t.r * 2.2, 0, Math.PI * 2), r.fillStyle = `rgba(${a},${(i * .26).toFixed(3)})`, r.fill(), r.beginPath(), r.arc(t.x, t.y, t.r, 0, Math.PI * 2), r.fillStyle = `rgba(${a},${i.toFixed(3)})`, r.fill();
				}
				Ot && e >= Zt && (Kt.push({
					x: m * (.18 + Math.random() * .64),
					y: y * (.12 + Math.random() * .24),
					age: 0,
					maxAge: 1.5,
					color: V[Math.floor(Math.random() * V.length)] ?? V[0]
				}), Zt = e + 4200 + Math.random() * 4500);
				for (let e = Kt.length - 1; e >= 0; e--) {
					let t = Kt[e];
					if (t.age += g, t.age >= t.maxAge) {
						Kt.splice(e, 1);
						continue;
					}
					let n = t.age / t.maxAge, i = 8 + n * 52, a = (1 - n) * .45;
					for (let e = 0; e < 12; e++) {
						let o = e / 12 * Math.PI * 2, s = t.x + Math.cos(o) * i, c = t.y + Math.sin(o) * i + n * n * 14;
						r.beginPath(), r.arc(s, c, 1.4 * (1 - n * .5), 0, Math.PI * 2), r.fillStyle = `rgba(${t.color},${a.toFixed(3)})`, r.fill();
					}
				}
			}
			te(!1);
			let le = C - window.scrollX, z = w - A;
			i.clearRect(0, 0, b || m, S), c.render(i, j, le, z, "document"), c.render(r, j, O, ee, "fixed");
			let ue = performance.now() - _;
			if (on = on * .88 + ue * .12, Ct.current.recordFrame(f, ue), ut.current && e - sn >= 240) {
				sn = e;
				let t = [];
				ht.current.rainbowStrength >= .08 && t.push("Rainbow"), ht.current.iceHaloStrength >= .08 && t.push("22° Halo"), ht.current.auroraStrength >= .08 && t.push("Aurora"), ht.current.meteorShower && t.push(ht.current.meteorShower.name), ut.current({
					fps: Math.round(an),
					windMph: Math.round(Math.hypot(M.vx, M.vy) * .42),
					windAngleDeg: Math.round(M.angleRad * 180 / Math.PI),
					gustFactor: Number(M.gustFactor.toFixed(2)),
					colliderCount: c.colliders.length,
					particleCount: Qe.length + rt.length + Nt.length + Et.length + c.iceShards.length + c.sloughChunks.length,
					spectralSeed: Ie,
					intensity: ke,
					rarity: p,
					dominantHabit: Ve.dominantHabitLabel,
					snowDensityKgM3: Math.round(He),
					frostPointF: Re.frostPointF,
					sloughEvents: c.totalSloughEvents,
					medianDropMm: We,
					humidityPct: v.rhPct,
					dewPointF: v.dewPointF,
					dewDepressionF: v.dewDepressionF,
					kohlerGrowthFactor: v.kohlerGrowthFactor,
					condensationIndex: v.condensationIndex,
					humidityRegimeLabel: v.regimeLabel,
					wetBulbF: vt.current,
					surfaceTempF: yt.current,
					pressureHpa: _t.current.pressureHpa,
					airDensityKgM3: _t.current.densityKgM3,
					visibilityKm: bt.current,
					solarElevationDeg: pt.current.elevationDeg,
					lunarIllumination: mt.current.illumination,
					aerosolRegime: E,
					secondaryHazards: xt.current,
					activeOptics: t,
					heatIndexF: gt.current.heatIndexF,
					windChillF: gt.current.windChillF,
					perfTier: o.tier,
					perfLabel: o.profile.shortLabel,
					displayHz: o.displayHz,
					frameWorkMs: Number(on.toFixed(2)),
					dynamicScale: Number(o.dynamicScale.toFixed(2))
				});
			}
			en = requestAnimationFrame(mn);
		}, hn = () => {
			document.hidden ? en &&= (cancelAnimationFrame(en), 0) : en ||= (tn = 0, nn = 0, requestAnimationFrame(mn));
		};
		return document.addEventListener("visibilitychange", hn), en = requestAnimationFrame(mn), () => {
			R = !0, en && cancelAnimationFrame(en), wt.current = null, L && L.disconnect(), window.removeEventListener("resize", I), window.removeEventListener("pointermove", ue), window.removeEventListener("pointerleave", de), window.removeEventListener("pointerover", B), window.removeEventListener("pointerdown", me), window.removeEventListener("transitionstart", ge), window.removeEventListener("scroll", _e), document.removeEventListener("visibilitychange", hn);
		};
	}, [
		ye,
		u,
		d,
		f,
		p,
		h,
		Ie,
		kt,
		a,
		g.windMph,
		T,
		E,
		_,
		v.condensationIndex,
		v.vaporDensity,
		v.dewPointF,
		v.dewDepressionF,
		v.kohlerGrowthFactor,
		v.regimeLabel,
		v.rhPct,
		Se,
		l.available,
		l.tempF,
		l.humidity,
		l.windMph,
		l.cloudCover,
		l.shortwaveWm2,
		l.capeJKg,
		F,
		ze,
		at,
		e,
		ue
	]);
	let At = !!(ye && F.length > 0 && (ze === "ephemeral" || ze === "both")), jt = n && !Ve && !!(rt || ye && (ze === "pill" || ze === "both")), Nt = Ke?.mode ?? "dry", Pt = Ti(Nt), Ft = F[0]?.glow, It = t ?? c, Lt = F[0]?.glow ?? "rgba(56, 189, 248, 0.25)", Rt = F[1]?.glow ?? F[0]?.accentSoft ?? "rgba(251, 191, 36, 0.2)";
	return /* @__PURE__ */ $(Ps, { children: [
		At && /* @__PURE__ */ Q("div", {
			"aria-hidden": "true",
			className: "wfx-holiday-aura",
			style: { background: `radial-gradient(55% 28% at 10% 0%, ${Lt} 0%, transparent 72%), radial-gradient(55% 28% at 90% 0%, ${Rt} 0%, transparent 72%), radial-gradient(35% 40% at 0% 55%, ${Lt} 0%, transparent 70%), radial-gradient(35% 40% at 100% 55%, ${Rt} 0%, transparent 70%)` }
		}),
		/* @__PURE__ */ Q("canvas", {
			ref: st,
			"aria-hidden": "true",
			className: "wfx-surface-canvas"
		}),
		/* @__PURE__ */ Q("canvas", {
			ref: ot,
			"aria-hidden": "true",
			className: "wfx-air-canvas"
		}),
		r && /* @__PURE__ */ Q("div", {
			className: "wfx-floating-pill-wrap",
			children: /* @__PURE__ */ Q(uc, { ...typeof r == "object" ? r : {} })
		}),
		jt && /* @__PURE__ */ $("div", {
			className: "wfx-badge-wrap",
			children: [Tt && /* @__PURE__ */ $("div", {
				role: "dialog",
				"aria-label": "Atmosphere, weather power level, and special event controls",
				className: "wfx-studio wfx-pill",
				children: [
					/* @__PURE__ */ $("div", {
						className: "wfx-studio-head",
						children: [/* @__PURE__ */ Q("span", {
							className: "wfx-studio-title",
							children: "Atmosphere Studio"
						}), /* @__PURE__ */ Q("button", {
							type: "button",
							onClick: () => Fe(),
							className: "wfx-studio-reset",
							children: "Reset Auto"
						})]
					}),
					/* @__PURE__ */ $("p", {
						className: "wfx-studio-meta",
						children: [
							It,
							":",
							" ",
							l.available && l.tempF !== void 0 ? `${l.tempF}°F` : "Live",
							" · P",
							d,
							" ",
							m,
							" · ",
							v.rhPct,
							"% RH (",
							v.regimeLabel,
							")"
						]
					}),
					/* @__PURE__ */ $("p", {
						className: "wfx-studio-meta",
						style: {
							fontSize: 10,
							opacity: .72,
							marginTop: 2
						},
						children: [
							"Td ",
							v.dewPointF,
							"°F · Tw ",
							x,
							"°F · Sfc ",
							S,
							"°F (",
							C > 0 ? `-${C}°F rad` : "day",
							") · ",
							P.pressureHpa,
							" hPa"
						]
					}),
					/* @__PURE__ */ $("p", {
						className: "wfx-studio-section",
						children: [
							"Humidity (",
							_,
							"% RH",
							y === "auto" ? " · Auto" : "",
							")"
						]
					}),
					/* @__PURE__ */ $("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 6,
							marginTop: 4
						},
						children: [/* @__PURE__ */ Q("input", {
							type: "range",
							min: 20,
							max: 100,
							value: _,
							onChange: (e) => b(Number(e.target.value)),
							style: {
								flex: 1,
								accentColor: "#38bdf8"
							}
						}), /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => b("auto"),
							className: `wfx-studio-chip ${y === "auto" ? "wfx-studio-chip--active" : ""}`,
							children: "Auto"
						})]
					}),
					/* @__PURE__ */ Q("div", {
						className: "wfx-studio-grid",
						children: [
							{
								rh: 35,
								label: "Dry 35%"
							},
							{
								rh: 78,
								label: "Humid 78%"
							},
							{
								rh: 95,
								label: "Fog-Bank 95%"
							}
						].map((e) => /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => b(e.rh),
							className: `wfx-studio-chip ${y === e.rh ? "wfx-studio-chip--active" : ""}`,
							children: e.label
						}, e.rh))
					}),
					/* @__PURE__ */ Q("p", {
						className: "wfx-studio-section",
						children: "Power Level"
					}),
					/* @__PURE__ */ Q("div", {
						className: "wfx-studio-grid",
						children: xc.map((e) => /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => Ae(e),
							className: `wfx-studio-chip wfx-studio-chip--power ${we === e ? "wfx-studio-chip--active" : ""}`,
							children: e === "auto" ? "Auto" : `P${e}`
						}, String(e)))
					}),
					/* @__PURE__ */ $("p", {
						className: "wfx-studio-section",
						children: [
							"Intensity Range (",
							Math.round(f * 100),
							"% · ",
							p,
							")"
						]
					}),
					/* @__PURE__ */ $("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 6,
							marginTop: 4
						},
						children: [
							/* @__PURE__ */ Q("input", {
								type: "range",
								min: 5,
								max: 100,
								value: Math.round(f * 100),
								onChange: (e) => Me(Number(e.target.value) / 100),
								style: {
									flex: 1,
									accentColor: "#38bdf8"
								}
							}),
							/* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => Me("auto"),
								className: `wfx-studio-chip ${Te === "auto" ? "wfx-studio-chip--active" : ""}`,
								children: "Auto"
							}),
							/* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => Re(),
								className: "wfx-studio-chip",
								title: "Spike thaw LWC to trigger wet snow sloughing",
								children: "Slough"
							})
						]
					}),
					/* @__PURE__ */ $("p", {
						className: "wfx-studio-section",
						children: ["Basin Height & Clearing", Qe ? " · Motion Active" : ""]
					}),
					/* @__PURE__ */ $("div", {
						className: "wfx-studio-grid",
						children: [da.map((e) => /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => Ge(e.id),
							className: `wfx-studio-chip wfx-studio-chip--power ${We === e.id ? "wfx-studio-chip--active" : ""}`,
							title: `Hold up to ${e.maxDepthPx}px before plow/drain`,
							children: e.shortLabel
						}, e.id)), $e === "prompt" && /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => void et(),
							className: "wfx-studio-chip",
							children: "Enable Motion"
						})]
					}),
					(rt || tt !== null) && /* @__PURE__ */ $("div", {
						className: "wfx-studio-grid",
						style: {
							alignItems: "center",
							marginTop: 6
						},
						children: [
							/* @__PURE__ */ $("span", {
								className: "wfx-studio-meta",
								style: { margin: 0 },
								children: ["Tilt Test: ", tt === null ? "Live Sensor" : `${tt}°`]
							}),
							/* @__PURE__ */ Q("input", {
								type: "range",
								"data-wfx-ignore": !0,
								"aria-label": "Simulated device tilt angle",
								min: -180,
								max: 180,
								step: 5,
								value: tt ?? 0,
								onChange: (e) => nt(Number(e.target.value)),
								style: {
									flex: 1,
									minWidth: 80
								}
							}),
							tt !== null && /* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => nt(null),
								className: "wfx-studio-chip",
								children: "Reset"
							})
						]
					}),
					(Ke || rt) && /* @__PURE__ */ $(Ps, { children: [
						/* @__PURE__ */ $("div", {
							className: "wfx-studio-basin-row",
							children: [/* @__PURE__ */ Q("span", {
								className: "wfx-studio-meta",
								style: {
									margin: 0,
									flex: 1
								},
								children: Ke?.clearing && Ke.stageLabel ? Ke.stageLabel : Ke?.depthLabel ?? "Basin Ready"
							}), /* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								"data-wfx-basin-clear": !0,
								disabled: !!Ke?.clearing,
								onClick: () => Ye(qe === "auto" ? void 0 : qe),
								className: "wfx-studio-cta",
								children: Ke?.clearing ? "Clearing..." : Ke?.buttonLabel ?? "Dispatch Clear"
							})]
						}),
						rt && /* @__PURE__ */ Q("div", {
							className: "wfx-studio-grid",
							children: [
								{
									id: "snow",
									label: "Pile Snow"
								},
								{
									id: "water",
									label: "Pool Rain"
								},
								{
									id: "ice",
									label: "Freeze Ice"
								},
								{
									id: "leaves",
									label: "Drift Leaves"
								},
								{
									id: "mist",
									label: "Bank Mist"
								}
							].map((e) => /* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => Xe(e.id),
								className: `wfx-studio-chip ${Ke?.mode === e.id && Ke.hasContent ? "wfx-studio-chip--active" : ""}`,
								children: e.label
							}, e.id))
						}),
						/* @__PURE__ */ $("p", {
							className: "wfx-studio-section",
							children: [
								"Clearing Method (",
								Pt.length,
								" Options · ",
								Nt === "dry" ? "snow" : Nt,
								")"
							]
						}),
						/* @__PURE__ */ $("select", {
							"aria-label": "Clearing method",
							"data-wfx-ignore": !0,
							value: qe !== "auto" && Pt.some((e) => e.id === qe) ? qe : "auto",
							onChange: (e) => {
								let t = e.target.value;
								Je(t === "auto" ? "auto" : t);
							},
							className: "wfx-studio-select",
							children: [/* @__PURE__ */ Q("option", {
								value: "auto",
								children: "Auto (Rotate All 10 Methods)"
							}), Pt.map((e) => /* @__PURE__ */ $("option", {
								value: e.id,
								children: [
									e.name,
									" [",
									e.category,
									"]"
								]
							}, e.id))]
						})
					] }),
					/* @__PURE__ */ Q("p", {
						className: "wfx-studio-section",
						children: "Weather Condition"
					}),
					/* @__PURE__ */ Q("div", {
						className: "wfx-studio-grid",
						children: [
							{
								id: "auto",
								label: "Auto"
							},
							...je.map((e) => ({
								id: e.id,
								label: e.shortLabel
							})),
							{
								id: "off",
								label: "Off"
							}
						].map((e) => /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => ke(e.id),
							className: `wfx-studio-chip ${(ye ? Se : "off") === e.id ? "wfx-studio-chip--active" : ""}`,
							children: e.label
						}, e.id))
					}),
					/* @__PURE__ */ Q("p", {
						className: "wfx-studio-section",
						children: "Aerosol & Sky Optics"
					}),
					/* @__PURE__ */ $("div", {
						className: "wfx-studio-grid",
						children: [[
							{
								id: "auto",
								label: "Auto"
							},
							{
								id: "wildfire_smoke",
								label: "Smoke"
							},
							{
								id: "blowing_dust",
								label: "Dust"
							},
							{
								id: "pollen",
								label: "Pollen"
							}
						].map((e) => /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => ee(e.id),
							className: `wfx-studio-chip ${O === e.id ? "wfx-studio-chip--active" : ""}`,
							children: e.label
						}, e.id)), [
							{
								id: "rainbow",
								label: "Rainbow"
							},
							{
								id: "halo",
								label: "Halo"
							},
							{
								id: "aurora",
								label: "Aurora"
							}
						].map((e) => /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => A(k === e.id ? "auto" : e.id),
							className: `wfx-studio-chip ${k === e.id ? "wfx-studio-chip--active" : ""}`,
							children: e.label
						}, e.id))]
					}),
					/* @__PURE__ */ $("p", {
						className: "wfx-studio-section",
						children: [
							"Performance Tier (",
							B.shortLabel,
							" · ",
							me.displayHz,
							"Hz · ",
							me.cores,
							"c)"
						]
					}),
					/* @__PURE__ */ Q("div", {
						className: "wfx-studio-grid",
						children: ["auto", ...io].map((e) => {
							let t = e === "auto" ? `Auto (${de})` : e === "potato" ? "Pi / Min" : e.charAt(0).toUpperCase() + e.slice(1);
							return /* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => ge(e),
								className: `wfx-studio-chip ${ue === e ? "wfx-studio-chip--active" : ""}`,
								children: t
							}, e);
						})
					}),
					/* @__PURE__ */ $("p", {
						className: "wfx-studio-section",
						children: [
							"Active & Upcoming Holidays (",
							F.length,
							" Active · ",
							L.length,
							" Soon)"
						]
					}),
					F.length > 0 && /* @__PURE__ */ $("div", {
						style: {
							marginTop: 4,
							display: "flex",
							flexDirection: "column",
							gap: 3
						},
						children: [/* @__PURE__ */ $("div", {
							style: {
								fontSize: 10,
								fontWeight: 700,
								opacity: .72,
								textTransform: "uppercase"
							},
							children: [
								"Active Now (",
								F.length,
								")"
							]
						}), F.map((e) => /* @__PURE__ */ $("div", {
							className: "wfx-studio-meta",
							style: {
								display: "flex",
								alignItems: "center",
								gap: 6,
								margin: 0,
								padding: "3px 6px",
								borderRadius: 6,
								background: "rgba(255,255,255,0.06)"
							},
							children: [
								/* @__PURE__ */ Q(gc, { event: e }),
								/* @__PURE__ */ Q("span", {
									style: {
										fontWeight: 700,
										color: e.accent
									},
									children: e.label
								}),
								/* @__PURE__ */ Q("span", {
									style: {
										fontSize: 10,
										opacity: .7,
										marginLeft: "auto"
									},
									children: e.dateRule
								})
							]
						}, e.id))]
					}),
					L.length > 0 && /* @__PURE__ */ $("div", {
						style: {
							marginTop: 6,
							display: "flex",
							flexDirection: "column",
							gap: 3
						},
						children: [/* @__PURE__ */ $("div", {
							style: {
								fontSize: 10,
								fontWeight: 700,
								opacity: .72,
								textTransform: "uppercase"
							},
							children: ["Upcoming / Related · ", I.seasonLabel || "Next 28 Days"]
						}), L.slice(0, 5).map((e) => /* @__PURE__ */ $("div", {
							className: "wfx-studio-meta",
							style: {
								display: "flex",
								alignItems: "center",
								gap: 6,
								margin: 0,
								fontSize: 11
							},
							children: [
								/* @__PURE__ */ Q("span", {
									style: { fontWeight: 600 },
									children: e.event.label
								}),
								e.isRelatedToActive && /* @__PURE__ */ Q("span", {
									style: {
										fontSize: 9,
										padding: "1px 5px",
										borderRadius: 999,
										background: "rgba(56,189,248,0.18)",
										color: "#7dd3fc"
									},
									children: "Related"
								}),
								/* @__PURE__ */ Q("span", {
									style: {
										opacity: .7,
										marginLeft: "auto"
									},
									children: e.daysUntil === 1 ? "1d" : `${e.daysUntil}d`
								})
							]
						}, e.event.id))]
					}),
					/* @__PURE__ */ Q("p", {
						className: "wfx-studio-section",
						children: "Special Events (Stackable · 60 Holidays)"
					}),
					/* @__PURE__ */ Q("div", {
						className: "wfx-studio-grid",
						style: { marginBottom: 4 },
						children: Cc.map((e) => /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => Ot(e.id),
							className: `wfx-studio-chip ${Dt === e.id ? "wfx-studio-chip--active" : ""}`,
							children: e.label
						}, e.id))
					}),
					/* @__PURE__ */ $("div", {
						className: "wfx-studio-grid",
						style: {
							maxHeight: 112,
							overflowY: "auto",
							paddingRight: 2
						},
						children: [
							/* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => Ne("auto"),
								className: `wfx-studio-chip ${Ee === "auto" ? "wfx-studio-chip--event" : ""}`,
								children: "Auto"
							}),
							V.filter((e) => Dt === "all" || e.category === Dt).map((e) => /* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => Pe(e.id),
								className: `wfx-studio-chip ${Ee !== "none" && (Array.isArray(Ee) ? Ee.includes(e.id) : F.some((t) => t.id === e.id)) ? "wfx-studio-chip--event" : ""}`,
								children: e.label
							}, e.id)),
							/* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => Ne("none"),
								className: `wfx-studio-chip ${Ee === "none" ? "wfx-studio-chip--event" : ""}`,
								children: "None"
							})
						]
					}),
					F[0] && /* @__PURE__ */ $("p", {
						className: "wfx-studio-meta",
						style: {
							fontSize: 10,
							opacity: .78,
							marginTop: 6
						},
						children: [
							F[0].label,
							" (",
							F[0].dateRule,
							"): ",
							F[0].history
						]
					}),
					/* @__PURE__ */ Q("p", {
						className: "wfx-studio-section",
						children: "Holiday Display"
					}),
					/* @__PURE__ */ Q("div", {
						className: "wfx-studio-grid",
						children: Mt.map((e) => /* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							onClick: () => Be(e),
							className: `wfx-studio-chip ${ze === e ? "wfx-studio-chip--active" : ""}`,
							children: Sc[e]
						}, e))
					})
				]
			}), /* @__PURE__ */ $("div", {
				className: "wfx-badge wfx-pill",
				style: { boxShadow: Ft ? `0 8px 28px rgba(0,0,0,0.45), 0 0 18px ${Ft}` : "0 8px 28px rgba(0,0,0,0.45)" },
				children: [/* @__PURE__ */ $("button", {
					type: "button",
					"data-wfx-ignore": !0,
					onClick: () => Et((e) => !e),
					"aria-expanded": Tt,
					className: "wfx-badge-btn",
					title: "Open Atmosphere Studio",
					children: [
						F.length > 0 ? /* @__PURE__ */ Q("span", {
							style: {
								display: "inline-flex",
								alignItems: "center",
								gap: 4
							},
							children: F.map((e) => /* @__PURE__ */ Q(gc, { event: e }, e.id))
						}) : /* @__PURE__ */ Q(hc, { condition: u }),
						/* @__PURE__ */ Q("span", { children: F.length > 0 ? F.map((e) => e.shortLabel).join(" + ") : m }),
						/* @__PURE__ */ $("span", {
							className: "wfx-badge-tier",
							children: [
								"P",
								d,
								" ·",
								" ",
								F.length > 0 ? `${m}${R.length > 0 ? ` (+${R.length} soon)` : ""}` : u.replace("_", " ")
							]
						})
					]
				}), /* @__PURE__ */ Q("button", {
					type: "button",
					"data-wfx-ignore": !0,
					onClick: () => {
						Et(!1), He();
					},
					"aria-label": "Hide atmosphere badge for this session",
					className: "wfx-badge-close",
					children: "×"
				})]
			})]
		}),
		/* @__PURE__ */ Q(dc, { commercialLicenseKey: it })
	] });
}
// src/react/AtmosphereWebGL.tsx
function Ec(e, t, n, r, i, a, o) {
	if (o) return "solar";
	switch (e) {
		case "rain":
		case "freezing_rain":
		case "storm":
		case "hail": return "drops";
		case "fog":
		case "freezing_fog":
		case "haze":
		case "cloudy": return i === "wildfire_smoke" || i === "blowing_dust" ? "mist" : (e === "cloudy" || e === "haze") && r >= .42 && t === 0 ? "humid" : "mist";
		case "frost":
		case "snow": return t >= .45 ? "frostglass" : a ? "solar" : "none";
		case "heat": return r >= .35 ? "humid" : "solar";
		case "clear":
		case "wind": return i === "wildfire_smoke" || i === "blowing_dust" ? "mist" : t === 0 && r >= .18 ? "humid" : e === "clear" && n || a ? "solar" : "none";
		default: return a ? "solar" : "none";
	}
}
var Dc = "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }", Oc = "\nprecision highp float;\nuniform float u_time;\nuniform vec2 u_res;\nuniform float u_power;\nuniform float u_icy;\nuniform float u_storm;\nuniform float u_dark;\nuniform vec2 u_wind_vec;\nuniform vec2 u_sun_pos;\nuniform float u_rainbow;\nuniform vec2 u_mouse;\nuniform float u_mouse_power;\nuniform float u_quality;\nuniform vec2 u_gravity;\n\nvec2 hash22(vec2 p) {\n  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));\n  p3 += dot(p3, p3.yzx + 33.33);\n  return fract((p3.xx + p3.yz) * p3.zy);\n}\nfloat hash21(vec2 p) {\n  p = fract(p * vec2(123.34, 456.21));\n  p += dot(p, p + 45.32);\n  return fract(p.x * p.y);\n}\n\nvec3 dropLayer(vec2 uv, float scale, float speed, float t, float windSkew) {\n  vec2 skewed = vec2(uv.x - uv.y * windSkew * 0.25, uv.y);\n  vec2 st = skewed * vec2(scale, scale * 0.42);\n  float colShift = hash21(vec2(floor(st.x), 7.0));\n  st.y += t * speed + colShift * 5.0;\n  vec2 id = floor(st);\n  vec2 gv = fract(st) - 0.5;\n\n  vec2 n = hash22(id);\n  float activeCell = step(n.x, mix(0.28, 0.74, u_power));\n\n  // Furmidge stick-slip motion: drops pause while coalescing, then surge downward\n  float rawPhase = fract(t * (0.22 + n.y * 0.42) + n.x * 6.28);\n  float stickSlip = smoothstep(0.0, 0.35, rawPhase) * 0.22 + smoothstep(0.35, 1.0, rawPhase) * 0.78;\n  float wiggle = sin(st.y * 1.4 + sin(st.y * 0.5) * 2.0 + n.y * 6.28) * 0.12;\n  vec2 dropPos = vec2((n.x - 0.5) * 0.48 + wiggle, (stickSlip - 0.5) * 0.64);\n\n  vec2 d = gv - dropPos;\n  d.x *= 1.35;\n  float r = mix(0.11, 0.20, n.y);\n  float dist = length(d);\n  float mask = smoothstep(r, r * 0.40, dist) * activeCell;\n\n  // Coalescing trail beads left behind sliding drop\n  float trailX = abs(gv.x - dropPos.x);\n  float trailMask = smoothstep(r * 0.50, 0.0, trailX) *\n    smoothstep(dropPos.y - 0.05, dropPos.y + 0.38, gv.y) *\n    smoothstep(0.56, 0.05, gv.y - dropPos.y);\n  float trailBeads = smoothstep(0.28, 0.86, sin(gv.y * 30.0 + n.y * 12.0));\n  float trail = trailMask * (0.28 + 0.44 * trailBeads) * activeCell;\n\n  vec2 normal = dist < r ? (d / max(0.001, r)) * activeCell : vec2(0.0);\n  return vec3(normal * mask, max(mask, trail * 0.65));\n}\n\nvec3 spectrumColor(float t) {\n  vec3 c = clamp(abs(mod(t * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);\n  return c * c * (3.0 - 2.0 * c);\n}\n\nvoid main() {\n  vec2 uv = gl_FragCoord.xy / u_res.y;\n  vec2 screenUv = gl_FragCoord.xy / u_res.xy;\n  float t = u_time;\n  float windSkew = clamp(u_wind_vec.x * 0.65, -0.55, 0.55);\n  vec2 gLen = length(u_gravity) > 0.01 ? normalize(u_gravity) : vec2(0.0, 1.0);\n  vec2 gRight = vec2(gLen.y, gLen.x);\n  vec2 gUp = vec2(-gLen.x, gLen.y);\n  vec2 aspCenter = vec2(0.5 * (u_res.x / max(1.0, u_res.y)), 0.5);\n  vec2 dUv = uv - aspCenter;\n  vec2 uvGrav = vec2(dot(dUv, gRight), dot(dUv, gUp)) + aspCenter;\n\n  vec2 st0 = uvGrav * mix(20.0, 28.0, u_power);\n  vec2 id0 = floor(st0);\n  vec2 gv0 = fract(st0) - 0.5;\n  vec2 r0 = hash22(id0);\n  float bActive = step(r0.x, mix(0.28, 0.62, u_power));\n  float bDist = length(gv0 - (r0 - 0.5) * 0.52);\n  float bRad = mix(0.06, 0.13, r0.y);\n  float bead = smoothstep(bRad, bRad * 0.32, bDist) * bActive;\n  vec2 bNorm = bDist < bRad ? ((gv0 - (r0 - 0.5) * 0.52) / max(0.001, bRad)) * bActive : vec2(0.0);\n\n  vec3 l1 = dropLayer(uvGrav, 7.5, mix(0.32, 0.72, u_power), t, windSkew);\n  vec3 l2 = dropLayer(uvGrav + vec2(0.37, 0.11), 12.5, mix(0.22, 0.55, u_power), t * 1.15, windSkew);\n\n  vec2 norm = l1.xy + l2.xy * 0.75 + bNorm * 0.42;\n  float wipeDist = length((gl_FragCoord.xy - u_mouse * u_res.xy) / max(1.0, u_res.y));\n  float wipeMask = mix(1.0, smoothstep(0.06, 0.20, wipeDist), clamp(u_mouse_power, 0.0, 1.0) * 0.88);\n  float alphaMask = clamp((l1.z * 0.72 + l2.z * 0.52 + bead * 0.36) * wipeMask, 0.0, 1.0);\n\n  float spec = pow(clamp(dot(normalize(vec3(-norm.x, -norm.y, 0.65)), normalize(vec3(-0.55, 0.75, 0.6))), 0.0, 1.0), 8.0) * alphaMask;\n  float rim = smoothstep(0.35, 0.9, length(norm)) * alphaMask;\n\n  vec3 icyCol = mix(vec3(0.76, 0.92, 1.0), vec3(0.88, 0.96, 1.0), u_icy);\n  vec3 shadeCol = mix(vec3(0.08, 0.22, 0.34), vec3(0.03, 0.08, 0.14), u_dark);\n\n  float anvil = u_storm * smoothstep(0.55, 1.0, screenUv.y) * (0.14 + 0.16 * u_power);\n  vec3 anvilCol = vec3(0.04, 0.07, 0.11) * anvil;\n  float edgeCond = smoothstep(0.38, 1.0, length((screenUv - 0.5) * vec2(1.15, 1.35))) * wipeMask * 0.08 * (0.25 + u_power);\n  vec3 dropCol = mix(shadeCol, icyCol, clamp(spec * 1.35 + rim * 0.45, 0.0, 1.0));\n  float dropA = clamp(alphaMask * (0.06 + 0.24 * u_power) + spec * (0.12 + 0.24 * u_power) + edgeCond, 0.0, 0.52);\n\n  // Primary 42-deg rainbow arc during rain + sunbreaks\n  vec3 rainbowCol = vec3(0.0);\n  float rainbowA = 0.0;\n  if (u_rainbow > 0.04) {\n    vec2 antiSun = vec2(1.0 - u_sun_pos.x, max(0.05, 0.32 - (u_sun_pos.y - 0.5) * 0.35));\n    vec2 asp = vec2(u_res.x / max(1.0, u_res.y), 1.0);\n    float rDist = length((screenUv - antiSun) * asp);\n    float band1 = exp(-pow((rDist - 0.58) / 0.052, 2.0));\n    float band2 = exp(-pow((rDist - 0.71) / 0.038, 2.0)) * 0.42;\n    float specT1 = clamp((rDist - 0.52) / 0.12, 0.0, 1.0);\n    float specT2 = clamp(1.0 - (rDist - 0.67) / 0.08, 0.0, 1.0);\n    float arcVis = smoothstep(0.10, 0.32, screenUv.y) * u_rainbow;\n    rainbowCol = spectrumColor(specT1) * band1 + spectrumColor(specT2) * band2;\n    rainbowA = clamp((band1 + band2) * arcVis * 0.20, 0.0, 0.22);\n  }\n\n  vec3 premul = dropCol * dropA + anvilCol + rainbowCol * rainbowA;\n  float outA = clamp(dropA + anvil * (1.0 - dropA) + rainbowA * (1.0 - dropA), 0.0, 0.58);\n\n  gl_FragColor = vec4(premul, outA);\n}\n", kc = "\nprecision highp float;\nuniform float u_time;\nuniform vec2 u_res;\nuniform float u_power;\nuniform float u_dark;\nuniform vec2 u_mouse;\nuniform float u_mouse_power;\nuniform float u_quality;\nuniform vec2 u_gravity;\n\nfloat hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }\nfloat noise(vec2 p){\n  vec2 i = floor(p);\n  vec2 f = fract(p);\n  f = f * f * (3.0 - 2.0 * f);\n  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);\n}\nfloat fbm(vec2 p){\n  float v = 0.0;\n  float a = 0.5;\n  float maxOct = mix(2.0, 4.0, clamp(u_quality, 0.0, 1.0));\n  for (int i = 0; i < 4; i++) {\n    if (float(i) >= maxOct) break;\n    v += a * noise(p);\n    p *= 2.15;\n    a *= 0.5;\n  }\n  return v;\n}\n\nvoid main() {\n  vec2 uv = gl_FragCoord.xy / u_res.xy;\n  vec2 aspect = vec2(u_res.x / max(1.0, u_res.y), 1.0);\n  vec2 centered = (uv - 0.5) * 2.0;\n  float rimDist = max(abs(centered.x) * 0.92, abs(centered.y));\n  float n = fbm(uv * aspect * 7.5 + vec2(u_time * 0.015, -u_time * 0.01));\n  float fine = fbm(uv * aspect * 22.0);\n  float crystal = smoothstep(0.45, 0.85, n * 0.65 + fine * 0.35);\n\n  float rimBand = smoothstep(0.68 - u_power * 0.18, 1.04, rimDist + (n - 0.5) * 0.28);\n  float meltDist = length((gl_FragCoord.xy - u_mouse * u_res.xy) / max(1.0, u_res.y));\n  float meltMask = mix(1.0, smoothstep(0.08, 0.24, meltDist), clamp(u_mouse_power, 0.0, 1.0) * 0.92);\n\n  float glint = smoothstep(0.76, 0.96, fine) * rimBand;\n  vec3 col = mix(vec3(0.76, 0.91, 1.0), vec3(0.95, 0.98, 1.0), glint + (1.0 - u_dark) * 0.25);\n  float alpha = clamp((rimBand * crystal * (0.03 + u_power * 0.22) + glint * (0.03 + u_power * 0.09)) * meltMask, 0.0, 0.34);\n  gl_FragColor = vec4(col * alpha, alpha);\n}\n", Ac = "\nprecision highp float;\nuniform float u_time;\nuniform vec2 u_res;\nuniform float u_power;\nuniform float u_kind;\nuniform float u_dark;\nuniform float u_humidity;\nuniform vec2 u_wind_vec;\nuniform float u_aerosol_kind;\nuniform float u_vis_alpha;\nuniform vec2 u_mouse;\nuniform float u_mouse_power;\nuniform float u_quality;\nuniform vec2 u_gravity;\n\nvec2 hash22(vec2 p) {\n  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));\n  p3 += dot(p3, p3.yzx + 33.33);\n  return fract((p3.xx + p3.yz) * p3.zy);\n}\nfloat hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }\nfloat noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);\n  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }\nfloat fbm3(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<3;i++){ v+=a*noise(p); p*=2.02; a*=0.5; } return v; }\nfloat fbm4(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.02; a*=0.5; } return v; }\n\nvoid main() {\n  vec2 uv = gl_FragCoord.xy / u_res.xy;\n  vec2 p = vec2(uv.x * (u_res.x / max(1.0, u_res.y)), uv.y);\n  float t = u_time * 0.036;\n  vec2 advect = u_wind_vec * t * 1.15;\n\n  // Coherent unidirectional wind advection avoids standing-wave boiling between noise octaves\n  vec2 q = vec2(fbm3(p * 1.35 - advect * 0.45 + vec2(t * 0.35, 0.0)), fbm3(p * 1.35 - advect * 0.45 + vec2(3.1, -t * 0.22)));\n  float n = fbm4(p * 1.85 + q * 0.85 - advect * 0.78 + vec2(t * 0.14, t * 0.09));\n  float fine = fbm3(p * 2.85 - advect * 1.05);\n  float mist = smoothstep(0.24 - u_power * 0.08, 0.85, n * 0.74 + fine * 0.26);\n\n  vec3 fogCol = u_dark > 0.5 ? vec3(0.76, 0.84, 0.91) : vec3(0.92, 0.96, 0.98);\n  vec3 rimeCol = vec3(0.84, 0.94, 1.0);\n  vec3 hazeCol = vec3(0.89, 0.68, 0.36);\n  vec3 smokeCol = vec3(0.74, 0.36, 0.16);\n  vec3 dustCol = vec3(0.82, 0.64, 0.38);\n  vec3 cloudCol = u_dark > 0.5 ? vec3(0.18, 0.24, 0.31) : vec3(0.45, 0.53, 0.60);\n\n  vec3 col = fogCol;\n  float mask = mist;\n  float baseAlpha = 0.0;\n  vec2 gM = length(u_gravity) > 0.01 ? normalize(u_gravity) : vec2(0.0, 1.0);\n  float upProj = clamp(dot(uv - 0.5, vec2(-gM.x, gM.y)) + 0.5, 0.0, 1.0);\n  float crossProj = dot(uv - 0.5, vec2(gM.y, gM.x));\n\n  if (u_aerosol_kind > 1.5 && u_aerosol_kind < 2.5) {\n    // Wildfire smoke: deep warm-reddish Mie scattering + upper inversion band\n    float band = mix(0.65, 1.0, smoothstep(0.12, 0.88, upProj));\n    col = smokeCol;\n    baseAlpha = mask * band * max(0.08 + u_power * 0.22, u_vis_alpha * 0.55);\n  } else if (u_aerosol_kind >= 2.5) {\n    // Blowing dust / haboob saltation denser near ground\n    float groundBias = mix(1.0, 0.42, smoothstep(0.0, 0.82, upProj));\n    col = dustCol;\n    baseAlpha = mask * groundBias * max(0.08 + u_power * 0.22, u_vis_alpha * 0.55);\n  } else if (u_kind < 0.5) {\n    // Stratification: calm conditions pool radiation fog near tilted ground; windy advection rolls across frame\n    float windSpeed = length(u_wind_vec);\n    float calmWeight = clamp(1.0 - windSpeed * 0.7, 0.0, 1.0);\n    float radGroundPool = smoothstep(0.66, 0.04, upProj);\n    float advectSheet = mix(0.42, 1.0, smoothstep(0.74, 0.08, upProj) * 0.55 + abs(crossProj) * 0.85);\n    float edgeWeight = mix(advectSheet, radGroundPool, calmWeight * 0.65);\n    col = fogCol;\n    baseAlpha = mask * edgeWeight * max(0.05 + u_power * 0.28, u_vis_alpha * 0.62);\n\n    // Subtle Beysens coastal lens beads along viewport margins during humid fog-bank states\n    vec2 centered = (uv - 0.5) * vec2(1.12, 1.32);\n    float rimZone = smoothstep(0.44, 0.96, length(centered));\n    vec2 st = p * 28.0;\n    vec2 gid = floor(st);\n    vec2 gv = fract(st) - 0.5;\n    vec2 rn = hash22(gid);\n    float bActive = step(rn.x, u_humidity * 0.62);\n    float bDist = length(gv - (rn - 0.5) * 0.5);\n    float bRad = mix(0.08, 0.22, rn.y);\n    float bead = smoothstep(bRad, bRad * 0.35, bDist) * bActive * rimZone;\n    float wipeDist = length((gl_FragCoord.xy - u_mouse * u_res.xy) / max(1.0, u_res.y));\n    float wipeMask = mix(1.0, smoothstep(0.06, 0.22, wipeDist), clamp(u_mouse_power, 0.0, 1.0) * 0.92);\n    baseAlpha = clamp(baseAlpha + bead * 0.14 * u_humidity * wipeMask, 0.0, 0.52);\n    col = mix(col, vec3(0.86, 0.95, 1.0), bead * 0.35 * u_humidity);\n  } else if (u_kind < 1.5) {\n    float glint = smoothstep(0.84, 0.97, fine) * mist;\n    col = mix(rimeCol, vec3(1.0), glint);\n    baseAlpha = mask * (0.05 + u_power * 0.26) + glint * (0.04 + u_power * 0.12);\n  } else if (u_kind < 2.5) {\n    col = hazeCol;\n    baseAlpha = mask * (0.04 + u_power * 0.22);\n  } else {\n    float topBand = smoothstep(0.32, 1.0, upProj);\n    col = cloudCol;\n    baseAlpha = mask * topBand * (0.06 + u_power * 0.25);\n  }\n\n  float dither = (hash(gl_FragCoord.xy) - 0.5) / 255.0;\n  float outA = clamp(baseAlpha + dither, 0.0, 0.52);\n  gl_FragColor = vec4(col * outA, outA);\n}\n", jc = "\nprecision highp float;\nuniform float u_time;\nuniform vec2 u_res;\nuniform float u_humidity;\nuniform float u_mie;\nuniform float u_dark;\nuniform vec2 u_mouse;\nuniform float u_mouse_power;\nuniform float u_quality;\nuniform vec2 u_gravity;\n\nvec2 hash22(vec2 p) {\n  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));\n  p3 += dot(p3, p3.yzx + 33.33);\n  return fract((p3.xx + p3.yz) * p3.zy);\n}\nfloat hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }\nfloat noise(vec2 p){\n  vec2 i = floor(p);\n  vec2 f = fract(p);\n  f = f * f * (3.0 - 2.0 * f);\n  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);\n}\nfloat fbm(vec2 p){\n  float v = 0.0;\n  float a = 0.5;\n  float maxOct = mix(2.0, 4.0, clamp(u_quality, 0.0, 1.0));\n  for (int i = 0; i < 4; i++) {\n    if (float(i) >= maxOct) break;\n    v += a * noise(p);\n    p *= 2.08;\n    a *= 0.5;\n  }\n  return v;\n}\n\nvec3 cellBeads(vec2 uvAsp, float scale, float thresh) {\n  vec2 st = uvAsp * scale;\n  vec2 id = floor(st);\n  vec2 gv = fract(st) - 0.5;\n  vec2 rn = hash22(id);\n  float active = step(rn.x, thresh);\n  vec2 offset = (rn - 0.5) * 0.48;\n  vec2 d = gv - offset;\n  float r = mix(0.08, 0.24, rn.y);\n  float dist = length(d);\n  float mask = smoothstep(r, r * 0.34, dist) * active;\n  vec2 norm = dist < r ? (d / max(0.001, r)) * active : vec2(0.0);\n  return vec3(norm * mask, mask);\n}\n\nvoid main() {\n  vec2 uv = gl_FragCoord.xy / u_res.xy;\n  vec2 aspect = uv * vec2(u_res.x / max(1.0, u_res.y), 1.0);\n  vec2 centered = (uv - 0.5) * vec2(1.08, 1.24);\n  float rimDist = length(centered);\n\n  float n = fbm(aspect * 3.1 + vec2(u_time * 0.02, -u_time * 0.012));\n  float breathZone = smoothstep(0.42 - u_humidity * 0.16, 1.04, rimDist + (n - 0.5) * 0.24);\n\n  vec3 coarse = cellBeads(aspect, 18.0, 0.24 + u_humidity * 0.52);\n  vec3 fine = cellBeads(aspect + vec2(0.41, 0.19), 34.0, 0.35 + u_humidity * 0.55);\n\n  float wipeDist = length((gl_FragCoord.xy - u_mouse * u_res.xy) / max(1.0, u_res.y));\n  float wipeMask = mix(1.0, smoothstep(0.06, 0.23, wipeDist), clamp(u_mouse_power, 0.0, 1.0) * 0.92);\n\n  vec2 norm = coarse.xy + fine.xy * 0.65;\n  float dropMask = clamp((coarse.z * 0.72 + fine.z * 0.45) * breathZone * wipeMask, 0.0, 1.0);\n  float spec = pow(clamp(dot(normalize(vec3(-norm.x, -norm.y, 0.72)), normalize(vec3(-0.5, 0.76, 0.62))), 0.0, 1.0), 7.0) * dropMask;\n\n  float mieVeil = n * (0.04 + u_mie * 0.14) * mix(0.45, 1.0, breathZone) * wipeMask;\n  float filmAlpha = breathZone * (0.03 + u_humidity * 0.14) * wipeMask;\n  float alpha = clamp(filmAlpha + dropMask * (0.06 + u_humidity * 0.20) + spec * 0.22 + mieVeil, 0.0, 0.42);\n\n  vec3 vaporCol = u_dark > 0.5 ? vec3(0.68, 0.83, 0.93) : vec3(0.88, 0.95, 0.99);\n  vec3 dropCol = mix(vaporCol, vec3(0.95, 0.99, 1.0), clamp(spec * 1.4, 0.0, 1.0));\n  gl_FragColor = vec4(dropCol * alpha, alpha);\n}\n", Mc = "\nprecision highp float;\nuniform float u_time;\nuniform vec2 u_res;\nuniform float u_power;\nuniform float u_heat;\nuniform vec2 u_sun_pos;\nuniform float u_sun_elev;\nuniform float u_shimmer;\nuniform float u_rainbow;\nuniform float u_halo;\nuniform float u_aurora;\nuniform float u_quality;\nuniform vec2 u_gravity;\nuniform float u_mie_g;\n\nfloat hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }\nfloat noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);\n  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }\nfloat solarFbm(vec2 p){\n  float v = 0.0;\n  float a = 0.5;\n  float maxOct = mix(2.0, 4.0, clamp(u_quality, 0.0, 1.0));\n  for (int i = 0; i < 4; i++) {\n    if (float(i) >= maxOct) break;\n    v += a * noise(p);\n    p = p * 2.07 + vec2(1.7, 9.2);\n    a *= 0.5;\n  }\n  return v;\n}\n\nvec3 spectrumColor(float t) {\n  vec3 c = clamp(abs(mod(t * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);\n  return c * c * (3.0 - 2.0 * c);\n}\n\nvoid main() {\n  vec2 uv = gl_FragCoord.xy / u_res.xy;\n  vec2 asp = vec2(u_res.x / max(1.0, u_res.y), 1.0);\n  // Anchor solar core along the upper sky rim behind fixed headers so light pours down cleanly\n  vec2 src = vec2(\n    clamp(u_sun_pos.x, 0.12, 0.88),\n    mix(0.94, 1.03, clamp(0.65 - u_sun_elev / 120.0, 0.0, 1.0))\n  );\n  vec2 d = (uv - src) * asp;\n  float dist = length(d);\n  vec2 rayDir = d / max(0.0005, dist);\n\n  float dayMask = smoothstep(-4.0, 8.0, u_sun_elev);\n  float lowSunWarmth = clamp(1.0 - u_sun_elev / 28.0, 0.0, 1.0);\n\n  // Henyey-Greenstein Mie forward scattering aureole + atmospheric horizon dome\n  float gMie = clamp(u_mie_g, 0.1, 0.92);\n  float cosMu = clamp(1.0 - dist * 1.15, -1.0, 1.0);\n  float hgDenom = max(0.06, 1.0 + gMie * gMie - 2.0 * gMie * cosMu);\n  float hgPhase = ((1.0 - gMie * gMie) / (hgDenom * sqrt(hgDenom))) * 0.085;\n  float coreGlow = exp(-dist * 5.2);\n  float mieBloom = mix(exp(-dist * 1.48), hgPhase, 0.45);\n  float upperWash = smoothstep(0.28, 1.02, uv.y) * exp(-abs(uv.x - src.x) * 1.85);\n\n  // Organic asymmetric downward crepuscular shafts aligned with true gravity vector\n  vec2 downG = length(u_gravity) > 0.01 ? normalize(vec2(u_gravity.x * 0.45, -max(0.35, abs(u_gravity.y)))) : vec2(0.0, -1.0);\n  float downMask = smoothstep(-0.18, 0.42, dot(rayDir, downG));\n  float shaftMacro = solarFbm(vec2(rayDir.x * 3.8 + u_time * 0.015, rayDir.x * 1.4 - u_time * 0.009));\n  float shaftFine = solarFbm(vec2(rayDir.x * 9.5 - u_time * 0.022, dist * 0.55 + u_time * 0.012));\n  float shafts = pow(clamp(shaftMacro * 0.65 + shaftFine * 0.35, 0.0, 1.0), 2.15)\n    * exp(-dist * 1.65)\n    * downMask\n    * mix(0.45, 1.0, clamp(u_quality, 0.0, 1.0));\n\n  // Soft anamorphic optical streak along upper sky rim (enabled on high/ultra)\n  float anamorphic = smoothstep(0.55, 0.92, u_quality)\n    * exp(-abs(d.y) * 28.0)\n    * exp(-abs(d.x) * 3.6)\n    * 0.18;\n\n  // Gentle rising thermal convection plumes without high-frequency stripe strobing\n  float shimmerWeight = max(u_heat, u_shimmer);\n  float mirage = shimmerWeight * (0.5 + 0.5 * sin(uv.y * 16.0 - u_time * 1.15 + noise(uv * 5.0 - vec2(0.0, u_time * 0.28)) * 2.1))\n    * smoothstep(0.42, 0.0, uv.y) * 0.065 * max(0.35, u_power);\n\n  vec3 coreCol = vec3(1.0, 0.96, 0.84);\n  vec3 warmCol = mix(vec3(1.0, 0.88, 0.62), vec3(1.0, 0.54, 0.24), max(u_heat * 0.65, lowSunWarmth * 0.58));\n  float solarEnergy = (coreGlow * 0.42 + mieBloom * 0.34 + upperWash * 0.16 + shafts * 0.34 + anamorphic) * dayMask;\n  float a = clamp(solarEnergy * (0.045 + u_power * 0.11) + mirage * 0.9, 0.0, 0.28);\n  vec3 col = mix(warmCol, coreCol, clamp(coreGlow * 0.85, 0.0, 1.0));\n  vec3 premul = col * a;\n\n  // 42-deg primary + 51-deg secondary rainbow arcs\n  if (u_rainbow > 0.04) {\n    vec2 antiSun = vec2(1.0 - src.x, max(0.10, 0.34 - (src.y - 0.5) * 0.25));\n    float rDist = length((uv - antiSun) * asp);\n    float band1 = exp(-pow((rDist - 0.56) / 0.05, 2.0));\n    float band2 = exp(-pow((rDist - 0.70) / 0.038, 2.0)) * 0.42;\n    float specT1 = clamp((rDist - 0.50) / 0.12, 0.0, 1.0);\n    float specT2 = clamp(1.0 - (rDist - 0.66) / 0.08, 0.0, 1.0);\n    vec3 rCol = spectrumColor(specT1) * band1 + spectrumColor(specT2) * band2;\n    float rA = clamp((band1 + band2) * smoothstep(0.08, 0.32, uv.y) * u_rainbow * 0.26, 0.0, 0.26);\n    premul += rCol * rA;\n    a = clamp(a + rA, 0.0, 0.36);\n  }\n\n  // 22-deg ice crystal halo + lateral sundogs (parhelia)\n  if (u_halo > 0.04) {\n    float ring22 = exp(-pow((dist - 0.34) / 0.026, 2.0));\n    float parheliaL = exp(-pow(length((uv - (src + vec2(-0.34 / asp.x, 0.0))) * asp) / 0.055, 2.0));\n    float parheliaR = exp(-pow(length((uv - (src + vec2(0.34 / asp.x, 0.0))) * asp) / 0.055, 2.0));\n    float haloT = clamp((dist - 0.31) / 0.06, 0.0, 1.0);\n    vec3 haloCol = mix(vec3(1.0, 0.85, 0.68), vec3(0.84, 0.94, 1.0), haloT);\n    float hA = clamp((ring22 * 0.22 + (parheliaL + parheliaR) * 0.26) * u_halo, 0.0, 0.28);\n    premul += haloCol * hA;\n    a = clamp(a + hA, 0.0, 0.36);\n  }\n\n  // Geomagnetic aurora curtains across upper night sky\n  if (u_aurora > 0.04) {\n    float wave = sin(uv.x * 6.2 + u_time * 0.28 + noise(vec2(uv.x * 3.2, u_time * 0.15)) * 3.0);\n    float curtain = smoothstep(0.46, 0.96, uv.y + wave * 0.08) *\n      smoothstep(1.02, 0.72, uv.y) *\n      (0.55 + 0.45 * noise(vec2(uv.x * 9.0 - u_time * 0.22, uv.y * 2.4)));\n    float bandShift = clamp((uv.y - 0.52) * 2.2, 0.0, 1.0);\n    vec3 aurCol = mix(vec3(0.18, 0.92, 0.56), vec3(0.58, 0.36, 0.95), bandShift);\n    float auA = clamp(curtain * u_aurora * 0.34, 0.0, 0.34);\n    premul += aurCol * auA;\n    a = clamp(a + auA, 0.0, 0.40);\n  }\n\n  gl_FragColor = vec4(premul, a);\n}\n";
function Nc() {
	let { enabled: e, condition: t, intensity: n, frost: r, humidity: i, weather: a, slot: o, solar: s, windDirectionDeg: c, aerosolRegime: l, optics: u, opticsOverride: d, thermal: f, visibilityKm: p, getDeviceMotion: m, performanceProfile: h, performanceGovernor: g } = ic(), _ = Ks(), v = X(null), y = a.available ? a.isDay !== !1 : o !== "night" && o !== "pre-dawn" && o !== "dusk", b = u.rainbowStrength >= .08 || u.iceHaloStrength >= .08 || u.auroraStrength >= .08, x = d === "rainbow" || d === "halo" || d === "aurora", S = e && h.webglEnabled ? Ec(t, r.level, y, i.condensationIndex, l, b, x) : "none", C = X(h), w = X(g), T = X(m), E = X(null), D = X(n), O = X(t), ee = X(_), k = X(i.condensationIndex), A = X(i.mieBloom), j = X([s.screenX, 1 - s.screenY]), M = X(s.elevationDeg), te = X([.2, 0]), ne = X(f.shimmerIndex), N = X(u.rainbowStrength), re = X(u.iceHaloStrength), ie = X(u.auroraStrength), P = X(0), F = X(0), I = X([0, 1]);
	return J(() => {
		D.current = n, O.current = t, ee.current = _, k.current = i.condensationIndex, A.current = i.mieBloom, j.current = [s.screenX, 1 - s.screenY], M.current = s.elevationDeg;
		let e = c * Math.PI / 180, a = Math.min(1.5, (r.windMph || 4) / 25);
		te.current = [Math.sin(e) * a, -Math.cos(e) * a * .4], ne.current = f.shimmerIndex, N.current = u.rainbowStrength, re.current = u.iceHaloStrength, ie.current = u.auroraStrength, P.current = l === "wildfire_smoke" ? 2 : l === "blowing_dust" ? 3 : +(l === "urban_haze"), F.current = Math.max(0, Math.min(.85, 1 - Math.exp(-.22 / Math.max(.08, p))));
		let o = C.current.webglScale, d = C.current.dprCap;
		C.current = h, w.current = g, T.current = m, (o !== h.webglScale || d !== h.dprCap) && E.current?.();
	}, [
		n,
		t,
		_,
		i.condensationIndex,
		i.mieBloom,
		s.screenX,
		s.screenY,
		s.elevationDeg,
		c,
		r.windMph,
		f.shimmerIndex,
		u.rainbowStrength,
		u.iceHaloStrength,
		u.auroraStrength,
		l,
		p,
		m,
		h,
		g
	]), J(() => {
		let e = v.current;
		if (!e || S === "none") return;
		let t = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? !1, n = e.getContext("webgl", {
			antialias: !1,
			alpha: !0,
			premultipliedAlpha: !0,
			powerPreference: "high-performance",
			desynchronized: !0
		});
		if (!n) return;
		let r = S === "drops" ? Oc : S === "mist" ? Ac : S === "frostglass" ? kc : S === "humid" ? jc : Mc, i = (e, t) => {
			let r = n.createShader(e);
			return r ? (n.shaderSource(r, t), n.compileShader(r), n.getShaderParameter(r, n.COMPILE_STATUS) ? r : (console.warn("[weather-fx WebGL] shader compile error", n.getShaderInfoLog(r)), n.deleteShader(r), null)) : null;
		}, a = i(n.VERTEX_SHADER, Dc), o = i(n.FRAGMENT_SHADER, r);
		if (!a || !o) return;
		let s = n.createProgram();
		if (!s) return;
		if (n.attachShader(s, a), n.attachShader(s, o), n.linkProgram(s), !n.getProgramParameter(s, n.LINK_STATUS)) {
			n.deleteProgram(s);
			return;
		}
		n.useProgram(s);
		let c = n.createBuffer();
		n.bindBuffer(n.ARRAY_BUFFER, c), n.bufferData(n.ARRAY_BUFFER, new Float32Array([
			-1,
			-1,
			3,
			-1,
			-1,
			3
		]), n.STATIC_DRAW);
		let l = n.getAttribLocation(s, "p");
		n.enableVertexAttribArray(l), n.vertexAttribPointer(l, 2, n.FLOAT, !1, 0, 0);
		let u = {
			time: n.getUniformLocation(s, "u_time"),
			res: n.getUniformLocation(s, "u_res"),
			power: n.getUniformLocation(s, "u_power"),
			icy: n.getUniformLocation(s, "u_icy"),
			storm: n.getUniformLocation(s, "u_storm"),
			dark: n.getUniformLocation(s, "u_dark"),
			kind: n.getUniformLocation(s, "u_kind"),
			heat: n.getUniformLocation(s, "u_heat"),
			humidity: n.getUniformLocation(s, "u_humidity"),
			mie: n.getUniformLocation(s, "u_mie"),
			sunPos: n.getUniformLocation(s, "u_sun_pos"),
			sunElev: n.getUniformLocation(s, "u_sun_elev"),
			windVec: n.getUniformLocation(s, "u_wind_vec"),
			shimmer: n.getUniformLocation(s, "u_shimmer"),
			rainbow: n.getUniformLocation(s, "u_rainbow"),
			halo: n.getUniformLocation(s, "u_halo"),
			aurora: n.getUniformLocation(s, "u_aurora"),
			aerosolKind: n.getUniformLocation(s, "u_aerosol_kind"),
			visAlpha: n.getUniformLocation(s, "u_vis_alpha"),
			mouse: n.getUniformLocation(s, "u_mouse"),
			mousePower: n.getUniformLocation(s, "u_mouse_power"),
			quality: n.getUniformLocation(s, "u_quality"),
			gravity: n.getUniformLocation(s, "u_gravity"),
			mieG: n.getUniformLocation(s, "u_mie_g")
		}, d = {
			x: -1,
			y: -1,
			power: 0,
			lastAt: 0
		}, f = (e) => {
			let t = Math.max(1, window.innerWidth || 1280), n = Math.max(1, window.innerHeight || 720);
			d.x = e.clientX / t, d.y = 1 - e.clientY / n, d.power = 1, d.lastAt = performance.now();
		}, p = () => {
			d.power = 0;
		};
		window.addEventListener("pointermove", f, { passive: !0 }), window.addEventListener("pointerleave", p, { passive: !0 });
		let m = () => {
			let t = C.current, r = t.webglScale > 0 ? t.webglScale : .55, i = Math.min(window.devicePixelRatio || 1, t.dprCap) * r, a = Math.max(1, Math.floor((window.innerWidth || 1280) * i)), o = Math.max(1, Math.floor((window.innerHeight || 720) * i));
			(e.width !== a || e.height !== o) && (e.width = a, e.height = o, n.viewport(0, 0, a, o));
		};
		E.current = m, m(), window.addEventListener("resize", m);
		let h = (t, r) => {
			let i = O.current, a = .06 + Math.max(0, Math.min(1, D.current)) ** 1.05 * 1.19, o = +!!ee.current;
			if (n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), n.uniform1f(u.time, t), n.uniform2f(u.res, e.width, e.height), n.uniform1f(u.power, a), u.dark && n.uniform1f(u.dark, o), u.icy && n.uniform1f(u.icy, +(i === "freezing_rain" || i === "hail")), u.storm && n.uniform1f(u.storm, +(i === "storm" || i === "hail")), u.kind) {
				let e = i === "fog" ? 0 : i === "freezing_fog" ? 1 : i === "haze" ? 2 : 3;
				n.uniform1f(u.kind, e);
			}
			if (u.heat && n.uniform1f(u.heat, +(i === "heat")), u.humidity && n.uniform1f(u.humidity, k.current), u.mie && n.uniform1f(u.mie, A.current), u.sunPos && n.uniform2f(u.sunPos, j.current[0], j.current[1]), u.sunElev && n.uniform1f(u.sunElev, M.current), u.windVec && n.uniform2f(u.windVec, te.current[0], te.current[1]), u.shimmer && n.uniform1f(u.shimmer, ne.current), u.rainbow && n.uniform1f(u.rainbow, N.current), u.halo && n.uniform1f(u.halo, re.current), u.aurora && n.uniform1f(u.aurora, ie.current), u.aerosolKind && n.uniform1f(u.aerosolKind, P.current), u.visAlpha && n.uniform1f(u.visAlpha, F.current), d.power > .005 && performance.now() - d.lastAt > 90 && (d.power = Math.max(0, d.power - .032)), u.mouse && n.uniform2f(u.mouse, d.x, d.y), u.mousePower && n.uniform1f(u.mousePower, d.power), u.quality && n.uniform1f(u.quality, C.current.webglQuality), u.gravity) {
				let e = Yn(T.current()), t = 1 - Math.exp(-Math.max(.001, r) * 5.5), i = I.current[0] + (e.gx - I.current[0]) * t, a = I.current[1] + (e.gy - I.current[1]) * t;
				I.current[0] = i, I.current[1] = a, n.uniform2f(u.gravity, i, a);
			}
			u.mieG && n.uniform1f(u.mieG, .72 + Math.min(.16, A.current * .14)), n.drawArrays(n.TRIANGLES, 0, 3);
		};
		if (t) return h(1.5, .016), () => {
			window.removeEventListener("resize", m), window.removeEventListener("pointermove", f), window.removeEventListener("pointerleave", p), n.deleteProgram(s), n.deleteShader(a), n.deleteShader(o), n.deleteBuffer(c);
		};
		let g = 0, _ = performance.now(), y = 0, b = (e) => {
			g = requestAnimationFrame(b);
			let t = w.current, n = Math.max(60, t ? t.getEffectiveTargetFps("webgl") : C.current.webglFps || 60), r = t ? t.getDisplayHz() : n;
			if (document.hidden || !So(e, _, n, r)) return;
			let i = Math.min(e - _, 50);
			_ = e, y += i * .001, h(y, i * .001);
		};
		return g = requestAnimationFrame(b), () => {
			cancelAnimationFrame(g), E.current = null, window.removeEventListener("resize", m), window.removeEventListener("pointermove", f), window.removeEventListener("pointerleave", p), n.deleteProgram(s), n.deleteShader(a), n.deleteShader(o), n.deleteBuffer(c);
		};
	}, [S]), S === "none" ? null : /* @__PURE__ */ Q("canvas", {
		ref: v,
		"aria-hidden": "true",
		className: "wfx-webgl-canvas"
	});
}
// src/react/FooterBasin.tsx
var Pc = {
	mode: "dry",
	fillPct: 0,
	fillLevel: "low",
	targetDepthPx: 150,
	depthLabel: "Basin Dry",
	buttonLabel: "Dispatch Mack Plow",
	clearing: !1,
	stageLabel: "",
	hasContent: !1,
	activeMethodId: "snow_mack_granite_plow",
	activeMethodName: "Mack Granite 6x4 Plow",
	activeMethodModel: "Mack Granite 6x4 Municipal Plow",
	activeMethodCategory: "vehicle"
}, Fc = [
	{
		id: "snow",
		label: "Pile Snow"
	},
	{
		id: "water",
		label: "Pool Rain"
	},
	{
		id: "ice",
		label: "Freeze Ice"
	},
	{
		id: "leaves",
		label: "Drift Leaves"
	},
	{
		id: "mist",
		label: "Bank Mist"
	}
];
function Ic({ brand: e, height: t = 156, fillLevel: n, defaultFillLevel: r, onFillLevelChange: i, showLevelGuide: a, demo: o, showDemoFills: s, autoClear: c, showBasinBar: l = !1, className: u = "" } = {}) {
	let { enabled: d, condition: f, power: p, season: m, frost: h, weather: g, effectiveTempF: _, humidityPct: v, registerBasinSink: y, registerBasinEngine: b, notifyBasinHud: x, basinClearingMethod: S, basinLevel: C, setBasinLevel: w, getDeviceMotion: T, deviceMotionActive: E, deviceMotionPermission: D, requestDeviceMotionPermission: O, simulatedTiltDeg: ee, performanceProfile: k, performanceGovernor: A, demoMode: j, commercialLicenseKey: M } = ic(), te = Ks(), ne = X(null), N = X(null), re = X(te), ie = X(e), P = X(T), F = X(k), I = X(A), L = X(null), R = !!(o ?? s ?? j), ae = n ?? C ?? r ?? "low", oe = pa(ae), [se, ce] = Z(() => typeof window < "u" && window.innerHeight || 900);
	J(() => {
		if (typeof window > "u") return;
		let e = () => ce(window.innerHeight || 900);
		return window.addEventListener("resize", e, { passive: !0 }), () => window.removeEventListener("resize", e);
	}, []);
	let le = Math.max(t, Math.min(oe.canvasHeightPx, Math.max(200, Math.round(se * .84)))), z = Math.max(60, Math.min(oe.maxDepthPx, le - 48)), ue = d && (c ?? !0), de = X(ue), [fe, B] = Z(Pc);
	if (J(() => {
		re.current = te;
	}, [te]), J(() => {
		P.current = T;
	}, [T]), J(() => {
		let e = F.current.dprCap;
		F.current = k, I.current = A, e !== k.dprCap && L.current?.();
	}, [k, A]), J(() => {
		ie.current = e, N.current && e && N.current.setBrand(e);
	}, [e]), J(() => {
		let e = ne.current;
		if (!e) return;
		let n = e.getContext("2d", {
			alpha: !0,
			desynchronized: !0
		}) ?? e.getContext("2d");
		if (!n) return;
		let r = new ga(ie.current);
		r.setAutoClear({ enabled: de.current }), N.current = r, globalThis.__WFX_BASIN_ENGINE__ = r, b(r), r.onHudChange((e) => {
			B(e), x(e);
		}), y((e) => {
			r.receiveDeposit(e), m();
		});
		let i = 0, a = 0, o = 0, s = 0, c = /* @__PURE__ */ new Set(), l = () => {
			for (let e of c) e.removeAttribute("data-wfx-basin-wrapped"), e.removeAttribute("data-wfx-basin-pseudo"), e.getAttribute("data-wfx-pos-rel") === "1" && e.removeAttribute("data-wfx-pos-rel");
			c.clear();
		}, u = (e) => {
			let t = e;
			for (; t && t.nodeType === 1;) {
				if (t.hasAttribute("hidden") || t.getAttribute("aria-hidden") === "true") return !1;
				let e = window.getComputedStyle(t);
				if (e.display === "none" || e.visibility === "hidden" || parseFloat(e.opacity || "1") < .12) return !1;
				if (t === document.body) break;
				t = t.parentElement;
			}
			return !0;
		}, d = (t = !1) => {
			let n = performance.now();
			if (!t && n - s < 360) return;
			s = n;
			let i = r.getHudState();
			if (!i.hasContent) {
				r.getControlCutouts().length > 0 && r.setControlCutouts([]), c.size > 0 && l();
				return;
			}
			let a = e.getBoundingClientRect();
			if (a.width <= 0 || a.height <= 0 || !document.body) {
				r.setControlCutouts([]), l();
				return;
			}
			let o = document.documentElement.clientWidth || window.innerWidth || 1200, d = i.hasContent && i.fillPct > 4 && (i.mode === "snow" || i.mode === "ice" || i.mode === "water"), f = [], p = /* @__PURE__ */ new Set(), m = document.body.querySelectorAll("button, a[href], input:not([type=\"hidden\"]), select, [role=\"button\"]");
			for (let e = 0; e < m.length; e++) {
				let t = m[e];
				if (t.closest(".wfx-basin, .wfx-basin-pill, .wfx-studio, .wfx-pill-dock, .wfx-wp-wrap, #wfxHeaderWeatherSlot, [data-wfx-ignore]")) continue;
				let n = t.getBoundingClientRect();
				if (n.width < 16 || n.height < 12 || n.width >= o * .65 || n.bottom <= a.top + 2 || n.top >= a.bottom - 2 || n.right <= a.left + 2 || n.left >= a.right - 2 || !u(t)) continue;
				let s = window.getComputedStyle(t), c = Math.min(n.height * .5, parseFloat(s.borderTopLeftRadius || s.borderRadius || "8") || 8);
				f.push({
					id: t.id || `wfx-ctrl-${e}`,
					x: n.left - a.left,
					y: n.top - a.top,
					width: n.width,
					height: n.height,
					borderRadius: c
				});
				let l = i.fillPct / 100 * r.getTargetDepthPx(), h = a.height - l;
				if (d && n.bottom - a.top > h + 3 && (p.add(t), !t.hasAttribute("data-wfx-basin-wrapped") && (t.setAttribute("data-wfx-basin-wrapped", "1"), s.position === "static" && t.setAttribute("data-wfx-pos-rel", "1"), !t.hasAttribute("data-wfx-frosted")))) {
					let e = window.getComputedStyle(t, "::after").content;
					e && e !== "none" || t.setAttribute("data-wfx-basin-pseudo", "1");
				}
			}
			for (let e of c) p.has(e) || (e.removeAttribute("data-wfx-basin-wrapped"), e.removeAttribute("data-wfx-basin-pseudo"), e.getAttribute("data-wfx-pos-rel") === "1" && e.removeAttribute("data-wfx-pos-rel"));
			c.clear();
			for (let e of p) c.add(e);
			r.setControlCutouts(f);
		}, f = () => {
			let i = Math.min(window.devicePixelRatio || 1, F.current.dprCap), a = e.getBoundingClientRect(), o = Math.max(120, Math.round(a.width || document.documentElement.clientWidth || 1200)), s = Math.max(100, Math.round(a.height || t)), c = Math.round(o * i), l = Math.round(s * i);
			(e.width !== c || e.height !== l) && (e.width = c, e.height = l), n.setTransform(i, 0, 0, i, 0, 0), r.resize(o, s);
		}, p = (e) => {
			if (document.hidden) {
				i = 0;
				return;
			}
			let t = I.current, s = Math.max(60, t ? t.getEffectiveTargetFps("basin") : F.current.basinFps || 60), c = t ? t.getDisplayHz() : s, l = a ? e - a : 16.67;
			if (!So(e, a, s, c)) {
				i = requestAnimationFrame(p);
				return;
			}
			let u = Math.min(.08, Math.max(.002, l / 1e3));
			if (a = e, r.setDeviceMotion(P.current()), d(!1), r.step(u), r.render(n, re.current), r.isIdle()) {
				if (o += 1, o >= 12) {
					i = 0;
					return;
				}
			} else o = 0;
			i = requestAnimationFrame(p);
		}, m = () => {
			o = 0, !document.hidden && !i && (a = 0, i = requestAnimationFrame(p));
		};
		L.current = m, f(), d(!0);
		let h = () => {
			f(), d(!0), m();
		}, g = () => {
			d(!0);
		};
		window.addEventListener("resize", h), window.addEventListener("scroll", g, { passive: !0 });
		let _ = null;
		typeof ResizeObserver < "u" && (_ = new ResizeObserver(() => {
			f(), m();
		}), _.observe(e));
		let v = (e) => e instanceof Element && !!e.closest("button, a, input, select, textarea, [data-wfx-ignore]"), S = (t) => {
			let n = e.getBoundingClientRect();
			if (n.width <= 0 || n.height <= 0) return;
			let i = t.clientX - n.left, a = t.clientY - n.top;
			i >= 0 && i <= n.width && a >= 0 && a <= n.height + 16 ? (r.onPointerMove(i, a), m()) : r.onPointerLeave();
		}, C = (t) => {
			if (v(t.target)) return;
			let n = e.getBoundingClientRect();
			n.width > 0 && n.height > 0 && t.clientX >= n.left && t.clientX <= n.right && t.clientY >= n.top && t.clientY <= n.bottom && (r.onPointerDown(t.clientX - n.left, t.clientY - n.top), m());
		}, w = () => r.onPointerLeave();
		window.addEventListener("pointermove", S, { passive: !0 }), window.addEventListener("pointerdown", C, { passive: !0 }), window.addEventListener("pointerleave", w, { passive: !0 });
		let T = () => m();
		window.addEventListener("devicemotion", T, { passive: !0 }), window.addEventListener("deviceorientation", T, { passive: !0 });
		let E = () => {
			document.hidden && i ? (cancelAnimationFrame(i), i = 0) : !document.hidden && !i && (a = 0, i = requestAnimationFrame(p));
		};
		return document.addEventListener("visibilitychange", E), i = requestAnimationFrame(p), () => {
			y(null), b(null), x(null), L.current = null, l(), globalThis.__WFX_BASIN_ENGINE__ === r && delete globalThis.__WFX_BASIN_ENGINE__, N.current === r && (N.current = null), i && cancelAnimationFrame(i), _ && _.disconnect(), window.removeEventListener("resize", h), window.removeEventListener("scroll", g), window.removeEventListener("pointermove", S), window.removeEventListener("pointerdown", C), window.removeEventListener("pointerleave", w), window.removeEventListener("devicemotion", T), window.removeEventListener("deviceorientation", T), document.removeEventListener("visibilitychange", E);
		};
	}, [
		d,
		t,
		y,
		b,
		x
	]), J(() => {
		L.current?.();
	}, [E, ee]), J(() => {
		let e = N.current;
		if (e) {
			if (S === "auto") e.setPreferredClearingMethod(e.getHudState().mode, "auto");
			else {
				let t = Ei(S);
				t && e.setPreferredClearingMethod(t.mode, t.id);
			}
		}
	}, [S]), J(() => {
		L.current?.();
	}, [E, ee]), J(() => {
		let e = N.current;
		e && (e.setShowLevelGuide(a ?? R), e.setFillLevel(ae, z), L.current?.());
	}, [
		ae,
		z,
		a,
		R
	]), J(() => {
		let e = h.windMph || g.windMph || 6;
		N.current?.setWeather(d, f, p, m, e, _, v), L.current?.();
	}, [
		d,
		f,
		p,
		m,
		h.windMph,
		g.windMph,
		_,
		v
	]), J(() => {
		de.current = ue;
		let e = N.current;
		if (!e) return;
		let t = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? !1;
		if (e.setReducedMotion(t()), e.setAutoClear({ enabled: ue }), !ue) return;
		let n = () => {
			let n = document.documentElement;
			n.scrollHeight - window.innerHeight > 80 && window.scrollY + window.innerHeight >= n.scrollHeight - 48 && e.notifyScrollAtBottom(t());
		};
		return window.addEventListener("scroll", n, { passive: !0 }), window.addEventListener("resize", n, { passive: !0 }), () => {
			window.removeEventListener("scroll", n), window.removeEventListener("resize", n);
		};
	}, [ue]), !d) return /* @__PURE__ */ Q(dc, { commercialLicenseKey: M });
	let pe = () => {
		D === "prompt" && O();
	}, me = () => {
		pe(), L.current?.(), window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? !1 ? N.current?.clearInstantReducedMotion() : N.current?.triggerClear();
	}, he = (e) => {
		pe(), i ? i(e) : w(e);
	}, ge = !!((s ?? o ?? j) && R), _e = !!l, ve = R || f === "snow" || f === "sleet" || f === "rain" || f === "freezing_rain" || f === "storm" || f === "hail" || fe.hasContent || fe.clearing;
	return /* @__PURE__ */ $("div", {
		"data-wfx-footer-basin": !0,
		"data-wfx-basin-level": ae,
		className: `wfx-basin ${u}`.trim(),
		style: { height: ve ? `${t}px` : "0px" },
		children: [
			/* @__PURE__ */ Q("canvas", {
				ref: ne,
				"aria-hidden": "true",
				className: "wfx-basin-canvas",
				style: { height: ve ? `${le}px` : "0px" }
			}),
			_e && /* @__PURE__ */ Q("div", {
				className: "wfx-basin-bar",
				children: /* @__PURE__ */ $("div", {
					className: "wfx-basin-pill",
					children: [
						/* @__PURE__ */ $("span", {
							className: "wfx-basin-status",
							children: [/* @__PURE__ */ Q("span", {
								"aria-hidden": !0,
								className: `wfx-basin-dot ${fe.clearing ? "wfx-basin-dot--clearing" : fe.hasContent ? "wfx-basin-dot--active" : ""}`
							}), fe.clearing && fe.stageLabel ? /* @__PURE__ */ Q("span", {
								className: "wfx-basin-stage",
								children: fe.stageLabel
							}) : /* @__PURE__ */ Q("span", { children: fe.depthLabel })]
						}),
						/* @__PURE__ */ Q("button", {
							type: "button",
							"data-wfx-ignore": !0,
							"data-wfx-basin-clear": !0,
							disabled: fe.clearing,
							onClick: me,
							className: "wfx-basin-btn",
							children: fe.clearing ? "Clearing..." : fe.buttonLabel
						}),
						/* @__PURE__ */ $("div", {
							className: "wfx-basin-levels",
							role: "group",
							"aria-label": "Basin fill height before auto-clear",
							children: [/* @__PURE__ */ Q("span", {
								className: "wfx-basin-lvl-label",
								children: "LVL"
							}), da.map((e) => /* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => he(e.id),
								title: `Fill height before auto-plow/drain: ${e.label} (${e.maxDepthPx}px)`,
								className: `wfx-basin-lvl-btn ${ae === e.id ? "wfx-basin-lvl-btn--active" : ""}`,
								children: e.shortLabel
							}, e.id))]
						}),
						ge && !fe.clearing && /* @__PURE__ */ Q("div", {
							className: "wfx-basin-fills",
							children: Fc.map((e) => /* @__PURE__ */ Q("button", {
								type: "button",
								"data-wfx-ignore": !0,
								onClick: () => {
									pe(), N.current?.triggerDemoFill(e.id);
								},
								className: `wfx-basin-fill-btn ${fe.mode === e.id && fe.hasContent ? "wfx-basin-fill-btn--active" : ""}`,
								children: e.label
							}, e.id))
						})
					]
				})
			}),
			/* @__PURE__ */ Q(dc, { commercialLicenseKey: M })
		]
	});
}
// src/react/WeatherFxBrandMark.tsx
function Lc({ size: e = "md", px: t, showWordmark: n = !1, theme: r = "auto", className: i = "" }) {
	let a = Ks(), o = r === "auto" ? a : r === "dark", s = ws().replace(/:/g, ""), c = o ? "#38bdf8" : "#0284c7", l = o ? "#bae6fd" : "#0369a1", u = o ? "#fbbf24" : "#d97706", d = o ? "rgba(186,230,253,0.26)" : "rgba(15,23,42,0.22)", f = o ? "#0b131e" : "#f8fafc", p = o ? "#f8fafc" : "#0f172a", m = o ? "#94a3b8" : "#475569", h = t ?? (e === "sm" ? 20 : e === "md" ? 40 : 88), g = () => {
		if (e === "sm") return /* @__PURE__ */ $("svg", {
			width: h,
			height: h,
			viewBox: "0 0 24 24",
			fill: "none",
			"aria-hidden": "true",
			style: {
				flexShrink: 0,
				display: "block"
			},
			children: [
				/* @__PURE__ */ Q("path", {
					d: "M4.5 15.5A8 8 0 0 1 18.2 7.2",
					stroke: l,
					strokeWidth: "1.8",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ Q("path", {
					d: "M5 13.5L13.2 6.2L19.8 8.4L12.6 11.4L17.4 13.2L8.4 17.5Z",
					fill: c,
					fillOpacity: "0.92"
				}),
				/* @__PURE__ */ Q("path", {
					d: "M18.2 13.6C18.2 13.6 20.5 16.4 20.5 17.9A2.3 2.3 0 1 1 15.9 17.9C15.9 16.4 18.2 13.6 18.2 13.6Z",
					fill: u
				})
			]
		});
		if (e === "md") {
			let e = `wfx-md-${s}`;
			return /* @__PURE__ */ $("svg", {
				width: h,
				height: h,
				viewBox: "0 0 48 48",
				fill: "none",
				"aria-hidden": "true",
				style: {
					flexShrink: 0,
					display: "block"
				},
				children: [
					/* @__PURE__ */ Q("defs", { children: /* @__PURE__ */ $("linearGradient", {
						id: e,
						x1: "8",
						y1: "12",
						x2: "39",
						y2: "34",
						gradientUnits: "userSpaceOnUse",
						children: [
							/* @__PURE__ */ Q("stop", {
								offset: "0%",
								stopColor: l
							}),
							/* @__PURE__ */ Q("stop", {
								offset: "55%",
								stopColor: c
							}),
							/* @__PURE__ */ Q("stop", {
								offset: "100%",
								stopColor: u
							})
						]
					}) }),
					/* @__PURE__ */ Q("circle", {
						cx: "24",
						cy: "24",
						r: "20.5",
						fill: f,
						stroke: d,
						strokeWidth: "1.4"
					}),
					/* @__PURE__ */ Q("path", {
						d: "M9.5 30A15.5 15.5 0 1 1 38.5 30",
						stroke: l,
						strokeOpacity: "0.65",
						strokeWidth: "1.6",
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ Q("path", {
						d: "M24 6.5V9.5M12.5 11.5L14.5 13.5M35.5 11.5L33.5 13.5M7.5 23.5H10.5M40.5 23.5H37.5",
						stroke: u,
						strokeWidth: "1.4",
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ Q("path", {
						d: "M10.5 27.5L26 12L38 15.5L25 22L34.5 25L19 33L10.5 27.5Z",
						fill: `url(#${e})`
					}),
					/* @__PURE__ */ Q("path", {
						d: "M13 28.5L23.5 23L19.5 31.2",
						stroke: f,
						strokeOpacity: "0.7",
						strokeWidth: "1.3",
						strokeLinecap: "round",
						strokeLinejoin: "round"
					}),
					/* @__PURE__ */ Q("path", {
						d: "M35.5 27.5C35.5 27.5 39 31.5 39 33.7A3.5 3.5 0 1 1 32 33.7C32 31.5 35.5 27.5 35.5 27.5Z",
						fill: u
					}),
					/* @__PURE__ */ Q("polygon", {
						points: "12,13.5 14.2,14.8 14.2,17.2 12,18.5 9.8,17.2 9.8,14.8",
						stroke: l,
						strokeWidth: "1.15",
						fill: c,
						fillOpacity: "0.22"
					})
				]
			});
		}
		let t = `wfx-lg-glow-${s}`, n = `wfx-lg-wing-${s}`;
		return /* @__PURE__ */ $("svg", {
			width: h,
			height: h,
			viewBox: "0 0 96 96",
			fill: "none",
			"aria-hidden": "true",
			style: {
				flexShrink: 0,
				display: "block"
			},
			children: [
				/* @__PURE__ */ $("defs", { children: [/* @__PURE__ */ $("radialGradient", {
					id: t,
					cx: "48",
					cy: "44",
					r: "44",
					gradientUnits: "userSpaceOnUse",
					children: [
						/* @__PURE__ */ Q("stop", {
							offset: "0%",
							stopColor: c,
							stopOpacity: "0.22"
						}),
						/* @__PURE__ */ Q("stop", {
							offset: "70%",
							stopColor: f,
							stopOpacity: "0.96"
						}),
						/* @__PURE__ */ Q("stop", {
							offset: "100%",
							stopColor: f
						})
					]
				}), /* @__PURE__ */ $("linearGradient", {
					id: n,
					x1: "18",
					y1: "26",
					x2: "78",
					y2: "62",
					gradientUnits: "userSpaceOnUse",
					children: [
						/* @__PURE__ */ Q("stop", {
							offset: "0%",
							stopColor: l
						}),
						/* @__PURE__ */ Q("stop", {
							offset: "50%",
							stopColor: c
						}),
						/* @__PURE__ */ Q("stop", {
							offset: "100%",
							stopColor: u
						})
					]
				})] }),
				/* @__PURE__ */ Q("circle", {
					cx: "48",
					cy: "48",
					r: "45.5",
					fill: `url(#${t})`,
					stroke: d,
					strokeWidth: "1.5"
				}),
				/* @__PURE__ */ Q("circle", {
					cx: "48",
					cy: "48",
					r: "37",
					stroke: c,
					strokeOpacity: "0.28",
					strokeWidth: "1",
					strokeDasharray: "3 3"
				}),
				Array.from({ length: 24 }, (e, t) => {
					let n = (t * 15 - 90) * Math.PI / 180, r = t % 3 == 0, i = r ? 39 : 41, a = 44.5;
					return /* @__PURE__ */ Q("line", {
						x1: (48 + Math.cos(n) * i).toFixed(1),
						y1: (48 + Math.sin(n) * i).toFixed(1),
						x2: (48 + Math.cos(n) * a).toFixed(1),
						y2: (48 + Math.sin(n) * a).toFixed(1),
						stroke: r ? u : l,
						strokeOpacity: r ? .88 : .42,
						strokeWidth: r ? 1.6 : 1,
						strokeLinecap: "round"
					}, t);
				}),
				/* @__PURE__ */ Q("path", {
					d: "M22 65.5C27.5 60 32.5 70.5 38 65.5C43.5 60.5 48.5 70.5 54 65.5C59.5 60.5 64.5 70 70 65.5",
					stroke: c,
					strokeOpacity: "0.72",
					strokeWidth: "1.7",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ Q("path", {
					d: "M26 70.5C32 67 37 74.5 43 70.5C49 66.5 54 74 60 70.5C64.5 67.8 68.5 71.5 72 69.5",
					stroke: l,
					strokeOpacity: "0.45",
					strokeWidth: "1.2",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ Q("path", {
					d: "M21 53.5L51.5 24L75.5 30.5L51.5 41.5L70 46.5L47.5 54.5L60.5 57.5L36.5 62L21 53.5Z",
					fill: `url(#${n})`
				}),
				/* @__PURE__ */ Q("path", {
					d: "M25.5 54L47 42.5M31 57.5L48 49.5M48 48L59.5 34.5",
					stroke: f,
					strokeOpacity: "0.65",
					strokeWidth: "1.6",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ Q("circle", {
					cx: "48",
					cy: "48",
					r: "3",
					fill: f,
					stroke: u,
					strokeWidth: "1.5"
				}),
				/* @__PURE__ */ Q("path", {
					d: "M48 48L62 32",
					stroke: u,
					strokeWidth: "1.8",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ Q("polygon", {
					points: "24,25 27.5,27 27.5,31 24,33 20.5,31 20.5,27",
					stroke: l,
					strokeWidth: "1.3",
					fill: c,
					fillOpacity: "0.22"
				}),
				/* @__PURE__ */ Q("path", {
					d: "M72 52.5C72 52.5 76.5 58 76.5 61A4.5 4.5 0 1 1 67.5 61C67.5 58 72 52.5 72 52.5Z",
					fill: u,
					fillOpacity: "0.95"
				})
			]
		});
	};
	return n ? /* @__PURE__ */ $("span", {
		className: i,
		style: {
			display: "inline-flex",
			alignItems: "center",
			gap: e === "sm" ? 7 : e === "md" ? 10 : 14
		},
		children: [g(), /* @__PURE__ */ $("span", {
			style: {
				display: "flex",
				flexDirection: "column",
				lineHeight: 1.15
			},
			children: [/* @__PURE__ */ Q("span", {
				style: {
					fontWeight: 800,
					letterSpacing: "-0.02em",
					fontSize: e === "sm" ? 12 : e === "md" ? 15 : 22,
					color: p
				},
				children: Ga
			}), /* @__PURE__ */ Q("span", {
				style: {
					fontWeight: 600,
					letterSpacing: "0.06em",
					textTransform: "uppercase",
					fontSize: e === "sm" ? 8.5 : e === "md" ? 9.5 : 11.5,
					color: m
				},
				children: qa
			})]
		})]
	}) : i ? /* @__PURE__ */ Q("span", {
		className: i,
		style: { display: "inline-flex" },
		children: g()
	}) : g();
}
// src/runtimeEntry.ts
var Rc = "1.14.2", zc = "58c453332be36dd2986cdb13e83d9d57bd0a89af";
export { Pr as AUTO_DISCOVER_SELECTOR, tr as AUTUMN_LEAF_SPECIES, Co as AdaptivePerformanceGovernor, Tc as AtmosphereLayer, nc as AtmosphereProvider, Nc as AtmosphereWebGL, dc as AttributionFooter, da as BASIN_FILL_LEVELS, Ar as BIN_WIDTH, Si as CLEARING_METHODS, Me as CONDITION_MAP, o as CurlWindField, To as DEFAULT_CDN_HOLIDAY_ASSET_BASE_URL, jr as DEFAULT_COLLIDER_SELECTOR, wo as DEFAULT_LOCAL_HOLIDAY_ASSET_BASE_URL, zn as DEFAULT_MOTION_STATE, ba as DEFAULT_UPDATE_POLICY, er as DeviceMotionController, V as EVENT_CATALOG, Ic as FooterBasin, ga as FooterBasinEngine, vt as HANUKKAH_FIRST_EVE, at as HOLIDAY_CATEGORY_LABELS, ot as HOLIDAY_DATASET, Mt as HOLIDAY_DISPLAY_MODES, st as HOLIDAY_MAP, Eo as HOLIDAY_PHOTO_SPRITE_COUNTS, Nr as INTERACTIVE_BUTTON_SELECTOR, yt as LUNAR_NEW_YEAR, Hs as LocationProvider, ao as PERFORMANCE_PROFILES, Ut as SEASONAL_HOLIDAY_CLUSTERS, nr as SPRING_PETAL_SPECIES, xi as SurfacePhysicsEngine, io as TIER_ORDER, ya as UPDATE_CHANNELS, _a as UPDATE_MODES, va as UPDATE_TRIGGERS, je as WEATHER_CATALOG, zc as WEATHER_FX_COMMIT_SHA, Rc as WEATHER_FX_VERSION, qa as WFX_BRAND_ADDENDUM, Ja as WFX_BRAND_FULL, Ga as WFX_BRAND_NAME, Ya as WFX_BRAND_URL, Za as WFX_LICENSE_SPDX, Xa as WFX_REPO_URL, Ka as WFX_VERSION, Mr as WORDART_DISCOVER_SELECTOR, Lc as WeatherFxBrandMark, uc as WeatherPill, Ye as abbreviateCity, ut as addCalendarDays, pn as applyElementFrostVariation, fn as applyProceduralSurfaceAssets, Pn as brandGradient, Tr as buildContourFromAlpha, Er as buildSyntheticGlyphProfile, za as buildUnifiedAttributionMarkup, O as celsiusToFahrenheit, Rr as classifyElementGeometry, yo as classifyHardwareTier, A as classifyPrecipPhase, Fe as classifyRarity, Ca as classifySemverBump, jn as classifyWeather, mn as clearElementFrostVariation, No as clearHolidayPhotoSpriteCache, Lo as clearHolidaySpriteCache, Cn as clearRuntimeSensorFrost, gr as clearWordartContourCache, Wr as colliderBottomYAt, Ur as colliderTopYAt, Fa as compareAttributionSemver, Sa as compareSemver, ee as computeAirProperties, w as computeAngstromOpticalDepth, _t as computeAstronomicalSeasonDates, Se as computeBondNumber, to as computeCommercialLicenseSignature, ve as computeConvectiveLightningRate, Ae as computeCoulombSlipAccelMs2, he as computeEvaporationRate, mt as computeGoodFriday, pt as computeGregorianEaster, me as computeHumidityAtmosphere, T as computeIceHaloMinDeviationDeg, we as computeIcicleFlexuralStressPa, ht as computeInaugurationDate, Ee as computeLogWindProfileFactor, _ as computeLunarPosition, Oe as computeMagnusAcceleration, ke as computeMaterialFriction, S as computeOpticalPhenomena, Qn as computeOrientationGravity3D, $n as computeOrientationTilt, Nn as computeOverrideSurface, be as computeParticleRelaxationTimeSec, y as computePhysicalSkyPalette, M as computePsychrometrics, xe as computeRaindropAspectRatio, Zn as computeScreenMotionSample, ie as computeSnowThermalConductivity, g as computeSolarPosition, De as computeStrouhalFlutterHz, j as computeSurfaceRadiativeCooling, _e as computeThermalIndices, ni as computeTopClearances, k as computeWetBulbC, P as computeWindDriftMassFlux, Mn as conditionToKind, t as createSeededRng, lt as dateFromUtcDayNumber, Br as defaultClassifyElement, Ie as defaultIntensityForPower, Be as deriveLiveWeatherAndPower, Dn as describeWmoCode, Ia as detectAttributionDarkMode, Kt as detectHolidayContext, et as detectHostLan, x as detectMeteorShower, ci as detectSolidOuterRingSpreadPx, Ht as detectSpecialEvent, Vt as detectSpecialEvents, tt as detectViewerIpLocation, dr as drawBotanicalLeaf, ts as drawPhotorealisticHolidayMotif, N as estimateLiquidWaterContent, yi as estimateRingAngleDeltaRad, R as evaluateMohrCoulombSlough, Da as evaluateUpdateDecision, _i as extractPolarRingSignature, kr as extractWordartContour, D as fahrenheitToCelsius, On as fetchForecastWeather, Tn as fetchLiveWeather, r as fft1d, wr as finalizeWordartProfile, Je as formatCityRegion, ne as freshSnowDensityKgM3, de as furmidgeCriticalRadiusMm, Xn as fuseImuMotionSample, a as generateSpectralField2D, i as generateTurbulenceSeries1D, rt as geocodePlaceQuery, pa as getBasinFillPreset, Qa as getBrandIconDimensions, $a as getBrandIconSvg, Ei as getClearingMethodById, Ti as getClearingMethodsForMode, Ao as getHolidayAssetBaseUrl, $o as getHolidayMotifSprite, jo as getHolidayPhotoSpriteCount, Mo as getHolidayPhotoSpriteUrl, Ro as getHolidaySpriteCacheSize, jt as getHolidaysForYear, oo as getPerformanceProfile, kn as getSeason, vn as getSensorFrostStyle, _n as getSensorFrostStyleForPower, Pe as getTierLabel, An as getTimeSlot, pi as getTriangleOccluderPolygon, It as getZonedDateParts, fe as hailTerminalVelocityMs, Ir as hasVisualSurfaceStyle, e as hashSeed, He as haversineKm, Ue as haversineMiles, C as henyeyGreensteinPhase, se as heymsfieldWestbrookFallSpeedMs, Kn as isAppleMobileDevice, ei as isElementVisibleAndUnclipped, Gn as isLikelyMobileDevice, $r as isTransformCollapsedOrClipped, Ea as isTriggerPermitted, fa as isValidBasinFillLevel, Di as isValidClearingMethodId, Nt as isValidHolidayDisplayMode, zt as isValidSpecialEventId, Ne as isValidWeatherCondition, Ta as isWithinMaintenanceWindow, Cr as isWordartCandidate, pe as koschmiederOpticalAlpha, ft as lastWeekdayOfMonth, ye as logWindProfileFactor, Ge as looksLikeVpn, B as makkonenFreezingFraction, ha as mapConditionToBasinMode, ce as marshallPalmerLambda, Kr as maxSnowDepthAtBin, Or as measureWordartCharBoxes, qn as needsMotionPermission, wa as normalizeUpdatePolicy, dt as nthWeekdayOfMonth, Fr as parseCssAlpha, Lr as parseCssBorderRadiusPx, di as parseCssRotationRad, xa as parseSemver, Bt as parseSpecialEventParam, or as pickLeafSpecies, vo as probeHardwareCapabilities, _o as probeWebGlRenderer, ue as raindropAxisRatio, z as raindropTerminalVelocityMs, Wa as registerFtAttribution, ro as registerWeatherFxAttribution, ua as renderClearingEffect, fr as renderLeafMound, Ze as resolveGeoConsensus, At as resolveHolidayDatesForYear, it as resolveHostLocation, Yn as resolveMotionPhysics, nt as reverseGeocodeCoords, go as runCpuMicroBench, re as saltationThresholdMph, Gr as sampleBottomAttachX, oe as sampleCrystalHabit, le as sampleRaindropDiameterMm, ae as selectCrystalHabitWeights, gn as sensorFreezeBadgeLabel, hn as sensorFrostPower, cn as setFrostVariantCap, ko as setHolidayAssetBaseUrl, Te as shouldIcicleSnap, Qe as shouldMergeHostAndViewer, Ce as shouldPendantDropDetach, So as shouldRunRafFrame, xo as snapDisplayHz, F as snowNeckSinterFactor, I as stepSnowCompaction, ge as stepSnowpackEnergy, L as stepStefanIceThicknessMm, ze as surfacePowerForCondition, wn as syncSensorFrostElements, Xe as timezoneMismatch, Rn as tintGradientForHour, ic as useAtmosphere, Ks as useIsDark, Ws as useWeatherLocation, ct as utcDayNumber, Ve as validCoords, no as verifyCommercialLicenseKey };
