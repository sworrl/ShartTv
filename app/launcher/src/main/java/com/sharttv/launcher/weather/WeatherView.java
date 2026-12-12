package com.sharttv.launcher.weather;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.RectF;
import android.graphics.Shader;
import android.view.View;
import android.view.ViewGroup;
import java.util.Random;

/**
 * Animated weather + time-of-day backdrop. Sits BEHIND the shelves. Draws, per live condition:
 *   clear/night  - faint vignette, a few slow stars at night
 *   cloudy/overcast/fog - drifting translucent veils
 *   drizzle - sparse thin streaks + light bottom sheen (wet/dripy)
 *   rain - more/faster streaks + stronger sheen
 *   heavy_rain/storm - dense wind-slanted streaks, rising "flood" sheen, rare lightning
 *   snow - slow drifting flakes; blizzard - dense wind-slanted flakes + white vignette
 *   freezing (<=1C) - frost crystals from the edges + cyan chill (frozen look), over any category
 *
 * Perf: ~20 fps, preallocated particle arrays capped and scaled by intensity, simple primitives,
 * self-pauses when not visible. Never touches the network or the shelf render path.
 */
public class WeatherView extends View {

    private static final int FPS_MS = 50;        // ~20 fps
    private static final int MAX_DROPS = 90;
    private static final int MAX_FLAKES = 70;
    private static final int MAX_STARS = 40;

    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Random rnd = new Random();

    private Wx wx;
    private int tint = Color.parseColor("#0B0E14");
    private boolean running;

    // particles: x,y,speed,len
    private final float[][] drops = new float[MAX_DROPS][4];
    private final float[][] flakes = new float[MAX_FLAKES][4];
    private final float[][] stars = new float[MAX_STARS][3];
    private int nDrops, nFlakes, nStars;
    private float wind = 0f;           // horizontal slant
    private float flood = 0f;          // rising accumulation 0..1
    private float flashAlpha = 0f;     // lightning
    private long lastFlash = 0;
    private float frost = 0f;          // 0..1 frost growth
    private boolean backdropOnly;      // Weather-FX draws the particles; this keeps only sky/veils
    private int mode;                  // 0 = weather sky, 1 = aurora, 2 = starfield
    private final float[][] bgStars = new float[180][3];   // x, y, twinkle phase
    private final Path ribbon = new Path();
    private float mx, my, mvx, mvy, ml;                     // shooting star
    private int bgW, bgH;
    private Shader auroraSkyShader, auroraGlowShader, starSkyShader, starNebulaA, starNebulaB, backdropVignette;

    // Soft cloud banks: pre-rendered lobe sprites, each cloud drifting independently (parallax).
    private Bitmap[] cloudSprites;
    private Cloud[] clouds;
    private int cloudW, cloudH, cloudTint;
    private PorterDuffColorFilter cloudFilter;
    private final RectF cloudDst = new RectF();

    private static final class Cloud {
        int sprite;
        float startFrac, yFrac, scale, speed, phase, alpha;
    }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!running) return;
            advance();
            invalidate();
            postDelayed(this, FPS_MS);
        }
    };

    public WeatherView(Context c) { super(c); setFocusable(false); setClickable(false); }

    public void setWeather(Wx w) {
        this.wx = w;
        reseed();
    }
    public void setTint(int t) { this.tint = t; }

    /** Keep the sky/sun/clouds but hand precipitation, frost and lightning to Weather-FX. */
    public void setBackdropOnly(boolean b) {
        if (backdropOnly == b) return;
        backdropOnly = b;
        reseed();
    }

    /** 0 = the live weather sky, 1 = animated aurora, 2 = deep starfield. */
    public void setBackdropMode(int m) {
        int next = Math.max(0, Math.min(2, m));
        if (next == mode) return;
        mode = next;
        reseed();
        invalidate();
    }

    public void startAnim() { if (running) return; running = true; post(tick); }
    public void stopAnim() { running = false; removeCallbacks(tick); }

    @Override protected void onVisibilityChanged(View v, int vis) {
        super.onVisibilityChanged(v, vis);
        if (vis == VISIBLE) startAnim(); else stopAnim();
    }
    @Override protected void onSizeChanged(int w, int h, int ow, int oh) {
        super.onSizeChanged(w, h, ow, oh);
        if (mode != 0) seedBgStars(w, h); else reseed();
    }
    @Override protected void onDetachedFromWindow() { stopAnim(); super.onDetachedFromWindow(); }

    private void reseed() {
        if (mode != 0) {
            nDrops = 0; nFlakes = 0; nStars = 0;
            frost = 0f; flood = 0f; flashAlpha = 0f;
            seedBgStars(getWidth() > 0 ? getWidth() : 1920, getHeight() > 0 ? getHeight() : 1080);
            return;
        }
        float in = wx == null ? 0f : wx.intensity;
        String cat = wx == null ? "clear" : wx.category;
        boolean rainy = cat.equals("drizzle") || cat.equals("rain") || cat.equals("heavy_rain") || cat.equals("storm");
        boolean snowy = cat.equals("snow") || cat.equals("blizzard");
        boolean night = cat.equals("clear_night") || cat.equals("cloudy_night");

        nDrops = rainy ? (int) (18 + in * (MAX_DROPS - 18)) : 0;
        nFlakes = snowy ? (int) (15 + in * (MAX_FLAKES - 15)) : 0;
        nStars = (night || cat.equals("clear_night")) ? MAX_STARS : 0;
        wind = (wx != null ? (float) Math.min(1.0, wx.windKmh / 60.0) : 0f) * (cat.equals("storm") || cat.equals("blizzard") ? 1f : 0.5f);

        int w = getWidth() > 0 ? getWidth() : 1920, h = getHeight() > 0 ? getHeight() : 1080;
        for (int i = 0; i < nDrops; i++) {
            drops[i][0] = rnd.nextInt(w); drops[i][1] = rnd.nextInt(h);
            drops[i][2] = 16 + rnd.nextFloat() * 22 * (1 + in); drops[i][3] = 10 + rnd.nextFloat() * 22 * (1 + in);
        }
        for (int i = 0; i < nFlakes; i++) {
            flakes[i][0] = rnd.nextInt(w); flakes[i][1] = rnd.nextInt(h);
            flakes[i][2] = 1.2f + rnd.nextFloat() * 2.4f * (1 + in); flakes[i][3] = 2 + rnd.nextFloat() * 3;
        }
        for (int i = 0; i < nStars; i++) {
            stars[i][0] = rnd.nextInt(w); stars[i][1] = rnd.nextInt(h * 2 / 3);
            stars[i][2] = rnd.nextFloat();
        }
        frost = (wx != null && wx.isFreezing()) ? 1f : 0f;
        flood = 0f;
        if (backdropOnly) { nDrops = 0; nFlakes = 0; frost = 0f; flood = 0f; flashAlpha = 0f; }
    }

    private void advance() {
        int w = getWidth(), h = getHeight();
        if (w == 0 || h == 0) return;
        if (mode != 0) {
            advanceBackdrop();
            return;
        }
        String cat = wx == null ? "clear" : wx.category;
        float in = wx == null ? 0f : wx.intensity;

        for (int i = 0; i < nDrops; i++) {            drops[i][1] += drops[i][2];
            drops[i][0] += wind * drops[i][2] * 0.5f;
            if (drops[i][1] > h) { drops[i][1] = -drops[i][3]; drops[i][0] = rnd.nextInt(w); }
        }
        for (int i = 0; i < nFlakes; i++) {
            flakes[i][1] += flakes[i][2];
            flakes[i][0] += Math.sin(flakes[i][1] / 40.0) * 1.5 + wind * 2.0;
            if (flakes[i][1] > h) { flakes[i][1] = -5; flakes[i][0] = rnd.nextInt(w); }
        }
        // flooding accumulation for heavy rain / storm
        if (!backdropOnly) {
            float targetFlood = (cat.equals("heavy_rain") || cat.equals("storm")) ? 0.10f + in * 0.12f : 0f;
            flood += (targetFlood - flood) * 0.02f;
            // lightning for storm
            if (cat.equals("storm")) {
                long now = System.currentTimeMillis();
                if (flashAlpha <= 0 && now - lastFlash > 4000 && rnd.nextInt(30) == 0) { flashAlpha = 0.6f; lastFlash = now; }
            }
            if (flashAlpha > 0) flashAlpha -= 0.06f;
        }
        // twinkle
        for (int i = 0; i < nStars; i++) { stars[i][2] += (rnd.nextFloat() - 0.5f) * 0.1f; if (stars[i][2] < 0) stars[i][2] = 0; if (stars[i][2] > 1) stars[i][2] = 1; }
    }

    /** Tag for glass cards the sun/moon should pass behind: {@code view.setTag(WeatherView.OCCLUDE)}. */
    public static final String OCCLUDE = "wx-occlude";
    private final int[] myLoc = new int[2], vLoc = new int[2];
    private final android.graphics.Path occ = new android.graphics.Path();

    private void clipOutOccluders(Canvas cv) {
        getLocationOnScreen(myLoc);
        clipOut(cv, getRootView());
    }

    private void clipOut(Canvas cv, View v) {
        if (v == this || v.getVisibility() != VISIBLE) return;
        if (OCCLUDE.equals(v.getTag())) {
            v.getLocationOnScreen(vLoc);
            float x = vLoc[0] - myLoc[0], y = vLoc[1] - myLoc[1];
            float vw = v.getWidth() * v.getScaleX(), vh = v.getHeight() * v.getScaleY();
            // rounded like the glass cards and pills, so the sun never shows a square notch
            float r = Math.min(vh / 2f, 20 * getResources().getDisplayMetrics().density * v.getScaleY());
            occ.reset();
            occ.addRoundRect(x, y, x + vw, y + vh, r, r, android.graphics.Path.Direction.CW);
            cv.clipOutPath(occ);
            return;
        }
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) clipOut(cv, g.getChildAt(i));
        }
    }

    @Override protected void onDraw(Canvas cv) {
        int w = getWidth(), h = getHeight();
        if (mode == 1) { drawAurora(cv, w, h); return; }
        if (mode == 2) { drawStarfield(cv, w, h); return; }
        // 1) time-of-day sky gradient
        p.setShader(new LinearGradient(0, 0, 0, h, shade(tint, 1.15f), shade(tint, 0.7f), Shader.TileMode.CLAMP));
        p.setStyle(Paint.Style.FILL);
        cv.drawRect(0, 0, w, h, p);
        p.setShader(null);

        String cat = wx == null ? "clear" : wx.category;
        boolean clearish = cat.equals("clear") || cat.equals("clear_night") || cat.equals("cloudy");

        // 1b) horizon glow band (warm by day, cool by night) — gives depth/artistry
        int glow = (wx != null && wx.isDay) ? Color.argb(70, 255, 190, 120) : Color.argb(60, 90, 120, 200);
        // fades in AND out (a one-way ramp left a hard edge across the screen)
        int clear = glow & 0x00FFFFFF;
        p.setShader(new LinearGradient(0, h * 0.42f, 0, h * 0.92f, new int[]{clear, glow, clear},
                new float[]{0f, 0.45f, 1f}, Shader.TileMode.CLAMP));
        cv.drawRect(0, h * 0.42f, w, h * 0.92f, p);
        p.setShader(null);

        // 1c) celestial body (sun by day / moon by night), arcing by time of day. It passes BEHIND
        // the glass cards (clipped out of every view tagged OCCLUDE) so it never sits on text.
        if (clearish || cat.equals("overcast")) {
            cv.save();
            clipOutOccluders(cv);
            float frac = (System.currentTimeMillis() % 86400000L) / 86400000f;
            float cx = w * (0.15f + 0.7f * frac);
            float cy = h * (0.42f - 0.22f * (float) Math.sin(Math.PI * frac));
            boolean day = wx == null || wx.isDay;
            float rad = h * 0.07f;
            // halo
            p.setShader(new android.graphics.RadialGradient(cx, cy, rad * 3f,
                    day ? Color.argb(80, 255, 225, 150) : Color.argb(60, 200, 220, 255),
                    Color.argb(0, 0, 0, 0), Shader.TileMode.CLAMP));
            cv.drawCircle(cx, cy, rad * 3f, p); p.setShader(null);
            p.setColor(day ? Color.argb(230, 255, 236, 170) : Color.argb(220, 225, 232, 250));
            cv.drawCircle(cx, cy, rad, p);
            if (!day) { // moon crater shadow
                p.setColor(shade(tint, 0.9f)); cv.drawCircle(cx + rad * 0.4f, cy - rad * 0.3f, rad * 0.92f, p);
            }
            cv.restore();
        }

        // 2) soft cloud banks (weather-aware, independently drifting)
        drawClouds(cv, w, h, cat);

        // 3) stars (night)
        for (int i = 0; i < nStars; i++) {
            p.setColor(Color.argb((int) (120 * stars[i][2]) + 40, 255, 255, 255));
            cv.drawCircle(stars[i][0], stars[i][1], 1.6f, p);
        }

        // 4) rain streaks
        if (nDrops > 0) {
            p.setStrokeWidth(cat.equals("heavy_rain") || cat.equals("storm") ? 2.4f : 1.6f);
            int a = cat.equals("drizzle") ? 70 : 130;
            p.setColor(Color.argb(a, 170, 205, 255));
            for (int i = 0; i < nDrops; i++)
                cv.drawLine(drops[i][0], drops[i][1], drops[i][0] + wind * drops[i][3], drops[i][1] + drops[i][3], p);
        }

        // 5) snow flakes
        if (nFlakes > 0) {
            p.setColor(Color.argb(200, 255, 255, 255));
            for (int i = 0; i < nFlakes; i++) cv.drawCircle(flakes[i][0], flakes[i][1], flakes[i][3], p);
        }

        // 6) wet bottom sheen + flooding
        if (cat.equals("drizzle") || cat.equals("rain") || cat.equals("heavy_rain") || cat.equals("storm")) {
            int sheenA = cat.equals("drizzle") ? 40 : 90;
            p.setShader(new LinearGradient(0, h * (1 - 0.18f), 0, h, Color.argb(0, 60, 110, 180),
                    Color.argb(sheenA, 40, 90, 170), Shader.TileMode.CLAMP));
            cv.drawRect(0, h * (1 - 0.18f), w, h, p);
            p.setShader(null);
            if (flood > 0.001f) {
                p.setColor(Color.argb((int) (120 * Math.min(1f, flood * 3)), 30, 80, 150));
                cv.drawRect(0, h * (1 - flood), w, h, p);
            }
        }

        // 7) frost / frozen look (cold), over everything
        if (frost > 0.01f) {
            // bluish chill vignette
            p.setShader(new android.graphics.RadialGradient(w / 2f, h / 2f, Math.max(w, h) * 0.75f,
                    Color.argb(0, 180, 230, 255), Color.argb((int) (90 * frost), 150, 210, 255), Shader.TileMode.CLAMP));
            cv.drawRect(0, 0, w, h, p);
            p.setShader(null);
            // crystalline edges
            p.setStrokeWidth(1.4f); p.setColor(Color.argb((int) (120 * frost), 210, 240, 255));
            int n = 22;
            for (int i = 0; i < n; i++) {
                float x = w * i / (float) n;
                cv.drawLine(x, 0, x + 18, 40 + (i % 5) * 8, p);
                cv.drawLine(x, h, x - 18, h - 40 - (i % 5) * 8, p);
            }
        }

        // 8) lightning flash
        if (flashAlpha > 0) { cv.drawColor(Color.argb((int) (255 * Math.min(0.7f, flashAlpha)), 235, 240, 255)); }

        // 9) gentle edge vignette for legibility of shelves
        p.setShader(new android.graphics.RadialGradient(w / 2f, h / 2f, Math.max(w, h) * 0.8f,
                Color.argb(0, 0, 0, 0), Color.argb(120, 0, 0, 0), Shader.TileMode.CLAMP));
        cv.drawRect(0, 0, w, h, p);
        p.setShader(null);
    }

    // ---------------------------------------------------------------- clouds

    private void drawClouds(Canvas cv, int w, int h, String cat) {
        boolean cloudy = cat.equals("cloudy") || cat.equals("overcast");
        boolean fog = cat.equals("fog");
        boolean storm = cat.equals("storm");
        if (!cloudy && !fog && !storm) return;
        ensureClouds(w, h);
        boolean day = wx == null || wx.isDay;
        int col;
        int baseA;
        float speedMul;
        float yShift;
        int count;
        if (fog) {
            col = day ? Color.rgb(185, 190, 198) : Color.rgb(128, 138, 155);
            baseA = 74; speedMul = 0.30f; yShift = 0.14f; count = 6;
        } else if (storm) {
            col = day ? Color.rgb(105, 112, 124) : Color.rgb(66, 75, 92);
            baseA = 105; speedMul = 2.1f; yShift = 0.015f; count = 9;
        } else if (cat.equals("overcast")) {
            col = day ? Color.rgb(178, 184, 194) : Color.rgb(102, 114, 138);
            baseA = 86; speedMul = 0.8f; yShift = 0f; count = 9;
        } else {
            col = day ? Color.rgb(205, 210, 218) : Color.rgb(120, 132, 158);
            baseA = 44; speedMul = 0.65f; yShift = 0.02f; count = 5;
        }
        if (col != cloudTint || cloudFilter == null) {
            cloudTint = col;
            cloudFilter = new PorterDuffColorFilter(col, PorterDuff.Mode.SRC_IN);
        }
        float t = System.currentTimeMillis() / 1000f;
        p.setFilterBitmap(true);
        p.setColorFilter(cloudFilter);
        for (int i = 0; i < count; i++) {
            Cloud c = clouds[i];
            float cw = w * c.scale;
            float ch = cw * 0.5f;
            float span = w + cw;
            float v = (c.startFrac * span + c.speed * speedMul * t) % span;
            if (v < 0) v += span;
            float x = v - cw;
            float y = h * (c.yFrac + yShift) + (float) Math.sin(t * 0.05 + c.phase) * h * 0.006f;
            cloudDst.set(x, y, x + cw, y + ch);
            p.setAlpha((int) (baseA * c.alpha));
            cv.drawBitmap(cloudSprites[c.sprite], null, cloudDst, p);
        }
        p.setAlpha(255);
        p.setColorFilter(null);
    }

    private void ensureClouds(int w, int h) {
        if (clouds != null && cloudW == w && cloudH == h) return;
        buildCloudSprites();
        cloudW = w; cloudH = h;
        clouds = new Cloud[12];
        Random r = new Random(0x5EEDC10D);
        for (int i = 0; i < clouds.length; i++) {
            Cloud c = new Cloud();
            c.sprite = r.nextInt(3);
            c.startFrac = r.nextFloat();
            c.yFrac = 0.02f + r.nextFloat() * 0.26f;
            c.scale = 0.34f + r.nextFloat() * 0.46f;
            c.phase = r.nextFloat() * (float) (Math.PI * 2);
            c.alpha = 0.55f + r.nextFloat() * 0.45f;
            c.speed = (r.nextBoolean() ? 1 : -1) * (2f + c.scale * 12f);
            clouds[i] = c;
        }
        java.util.Arrays.sort(clouds, (a, b) -> Float.compare(a.scale, b.scale));
    }

    /** Soft cloud sprites; overlapping lobe gradients give a puffy edge without blur filters. */
    private void buildCloudSprites() {
        if (cloudSprites != null) return;
        cloudSprites = new Bitmap[3];
        int W = 640, H = 320;
        for (int s = 0; s < 3; s++) {
            Bitmap bm = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(bm);
            Paint cp = new Paint(Paint.ANTI_ALIAS_FLAG);
            Random r = new Random(0xC10D5 + s * 7919L);
            int n = 12 + s * 2;
            for (int i = 0; i < n; i++) {
                float bx = W * (0.12f + 0.76f * r.nextFloat());
                float by = H * (0.40f + 0.32f * r.nextFloat());
                float br = H * (0.07f + 0.13f * r.nextFloat());
                int a = 28 + r.nextInt(38);
                cp.setShader(new android.graphics.RadialGradient(bx, by, br,
                        Color.argb(a, 255, 255, 255), Color.argb(0, 255, 255, 255),
                        Shader.TileMode.CLAMP));
                c.drawCircle(bx, by, br, cp);
            }
            cp.setShader(null);
            cloudSprites[s] = bm;
        }
    }

    // ---------------------------------------------------------------- backdrop modes

    private void seedBgStars(int w, int h) {
        if (w <= 0 || h <= 0) return;
        for (int i = 0; i < bgStars.length; i++) {
            bgStars[i][0] = rnd.nextFloat() * w;
            bgStars[i][1] = rnd.nextFloat() * h * 0.92f;
            bgStars[i][2] = rnd.nextFloat() * (float) (Math.PI * 2);
        }
        ml = 0;
    }

    private void advanceBackdrop() {
        if (ml > 0) {
            ml -= 0.014f;
            mx += mvx;
            my += mvy;
        } else if (rnd.nextInt(220) == 0) {
            int w = getWidth(), h = getHeight();
            ml = 1f;
            mx = w * (0.15f + rnd.nextFloat() * 0.7f);
            my = h * (0.06f + rnd.nextFloat() * 0.22f);
            mvx = -(w * 0.004f + rnd.nextFloat() * w * 0.003f);
            mvy = h * 0.0022f + rnd.nextFloat() * h * 0.0015f;
        }
    }

    private void drawBgStars(Canvas cv, int w, int h, long t) {
        for (int i = 0; i < bgStars.length; i++) {
            float tw = 0.5f + 0.5f * (float) Math.sin(t * 0.0012 + bgStars[i][2]);
            p.setColor(Color.argb(40 + (int) (150 * tw), 220, 230, 255));
            cv.drawCircle(bgStars[i][0], bgStars[i][1], 0.7f + (i % 3) * 0.55f, p);
        }
    }

    private void drawShootingStar(Canvas cv) {
        if (ml <= 0) return;
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeWidth(2.4f);
        p.setColor(Color.argb((int) (220 * Math.min(1f, ml * 1.6f)), 255, 250, 235));
        cv.drawLine(mx, my, mx - mvx * 5f, my - mvy * 5f, p);
        p.setStyle(Paint.Style.FILL);
        p.setStrokeCap(Paint.Cap.BUTT);
    }

    private void drawVignette(Canvas cv, int w, int h) {
        ensureBackdropShaders(w, h);
        p.setShader(backdropVignette);
        cv.drawRect(0, 0, w, h, p);
        p.setShader(null);
    }

    /** Shaders are sized to the view; rebuild only when the panel size changes. */
    private void ensureBackdropShaders(int w, int h) {
        if (auroraSkyShader != null && w == bgW && h == bgH) return;
        bgW = w; bgH = h;
        float max = Math.max(w, h);
        auroraSkyShader = new LinearGradient(0, 0, 0, h, Color.rgb(2, 6, 18), Color.rgb(5, 16, 28),
                Shader.TileMode.CLAMP);
        auroraGlowShader = new LinearGradient(0, h * 0.5f, 0, h * 0.95f,
                Color.argb(0, 40, 180, 160), Color.argb(46, 20, 130, 150), Shader.TileMode.CLAMP);
        starSkyShader = new LinearGradient(0, 0, 0, h, Color.rgb(2, 3, 10), Color.rgb(6, 4, 18),
                Shader.TileMode.CLAMP);
        starNebulaA = new android.graphics.RadialGradient(w * 0.24f, h * 0.28f, max * 0.55f,
                Color.argb(60, 120, 40, 180), Color.argb(0, 0, 0, 0), Shader.TileMode.CLAMP);
        starNebulaB = new android.graphics.RadialGradient(w * 0.8f, h * 0.64f, max * 0.45f,
                Color.argb(46, 20, 110, 200), Color.argb(0, 0, 0, 0), Shader.TileMode.CLAMP);
        backdropVignette = new android.graphics.RadialGradient(w / 2f, h / 2f, max * 0.8f,
                Color.argb(0, 0, 0, 0), Color.argb(130, 0, 0, 0), Shader.TileMode.CLAMP);
    }

    /** Slow, wide ribbons of light over a polar night, plus a starfield and shooting stars. */
    private void drawAurora(Canvas cv, int w, int h) {
        long t = System.currentTimeMillis();
        ensureBackdropShaders(w, h);
        p.setStyle(Paint.Style.FILL);
        p.setShader(auroraSkyShader);
        cv.drawRect(0, 0, w, h, p);
        p.setShader(auroraGlowShader);
        cv.drawRect(0, h * 0.5f, w, h * 0.95f, p);
        p.setShader(null);

        drawBgStars(cv, w, h, t);

        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        for (int b = 0; b < 4; b++) {
            float base = h * (0.24f + b * 0.08f);
            ribbon.reset();
            ribbon.moveTo(-40, base);
            for (float x = -40; x <= w + 40; x += 24) {
                float y = base
                        + (float) Math.sin(x * 0.0045 + t * 0.00023 + b * 1.35) * h * 0.045f
                        + (float) Math.sin(x * 0.012 - t * 0.00037 + b * 0.7) * h * 0.012f;
                ribbon.lineTo(x, y);
            }
            for (int pass = 0; pass < 3; pass++) {
                p.setStrokeWidth(h * (0.034f - pass * 0.009f));
                int a = (int) ((pass == 2 ? 55 : 20) * (1f - b * 0.13f));
                p.setColor(Color.argb(a, 30 + b * 45, 215 - pass * 40, 150 + b * 22));
                cv.drawPath(ribbon, p);
            }
        }
        p.setStyle(Paint.Style.FILL);
        drawShootingStar(cv);
        drawVignette(cv, w, h);
    }

    /** Deep space: two nebula lobes, a dense twinkling field, and shooting stars. */
    private void drawStarfield(Canvas cv, int w, int h) {
        long t = System.currentTimeMillis();
        ensureBackdropShaders(w, h);
        p.setStyle(Paint.Style.FILL);
        p.setShader(starSkyShader);
        cv.drawRect(0, 0, w, h, p);
        p.setShader(starNebulaA);
        cv.drawRect(0, 0, w, h, p);
        p.setShader(starNebulaB);
        cv.drawRect(0, 0, w, h, p);
        p.setShader(null);
        drawBgStars(cv, w, h, t);
        drawShootingStar(cv);
        drawVignette(cv, w, h);
    }

    private static int shade(int c, float f) {
        return Color.argb(255,
            (int) Math.min(255, Color.red(c) * f),
            (int) Math.min(255, Color.green(c) * f),
            (int) Math.min(255, Color.blue(c) * f));
    }
}
