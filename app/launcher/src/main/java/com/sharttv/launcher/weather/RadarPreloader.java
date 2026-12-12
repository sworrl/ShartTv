package com.sharttv.launcher.weather;

import android.util.Log;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Warms the radar while the home is on screen: fetches the RainViewer manifest and queues every tile
 * for the Esri base/labels and the last two hours of radar frames around the TV at zoom 7. The
 * {@link RadarView} reads through {@link RadarCache}, so opening the weather screen no longer waits
 * on the network for the first paint (or for the full loop, once warm-up has finished).
 */
public final class RadarPreloader {

    private static final int Z = 7;
    private static final int TILE = 256;
    private static final int COLOR_SCHEME = 4;
    private static final int PW = 1280;   // generous radar window; the weather panel is smaller
    private static final int PH = 960;
    private static final long TTL = 10 * 60_000L;
    private static final String ESRI = "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/";
    private static final AtomicBoolean RUNNING = new AtomicBoolean();
    private static volatile long lastAt;
    private static volatile double lastLat = Double.NaN, lastLon = Double.NaN;

    private RadarPreloader() {}

    /** Called from the home once per location/10 min; cheap no-op while a warm-up is in flight. */
    public static void warm(double lat, double lon) {
        long now = System.currentTimeMillis();
        if (RUNNING.get()) return;
        if (now - lastAt < TTL && Math.abs(lat - lastLat) < 0.05 && Math.abs(lon - lastLon) < 0.05) return;
        if (!RUNNING.compareAndSet(false, true)) return;
        lastAt = now; lastLat = lat; lastLon = lon;
        new Thread(() -> {
            try {
                run(lat, lon);
            } catch (Throwable t) {
                Log.w("RadarPreloader", "warm-up failed: " + t);
            } finally {
                RUNNING.set(false);
            }
        }, "radar-prefetch").start();
    }

    private static void run(double lat, double lon) throws Exception {
        String text = RadarCache.text(RadarCache.MANIFEST, TTL);
        if (text == null) return;
        JSONObject root = new JSONObject(text);
        String host = root.getString("host");
        JSONArray past = root.getJSONObject("radar").getJSONArray("past");
        List<String> urls = new ArrayList<>();
        addTiles(urls, lat, lon, ESRI + "World_Dark_Gray_Base/MapServer/tile/%1$d/%3$d/%2$d");
        addTiles(urls, lat, lon, ESRI + "World_Dark_Gray_Reference/MapServer/tile/%1$d/%3$d/%2$d");
        for (int i = 0; i < past.length(); i++) {
            String tmpl = host + past.getJSONObject(i).getString("path")
                    + "/256/%1$d/%2$d/%3$d/" + COLOR_SCHEME + "/1_1.png";
            addTiles(urls, lat, lon, tmpl);
        }
        for (String u : urls) RadarCache.prefetch(u);
        Log.i("RadarPreloader", "queued " + urls.size() + " tiles for " + past.length() + " frames");
    }

    private static void addTiles(List<String> out, double la, double lo, String tmpl) {
        double cx = px(lo), cy = py(la);
        double ox = cx - PW / 2.0, oy = cy - PH / 2.0;
        int tx0 = (int) Math.floor(ox / TILE), ty0 = (int) Math.floor(oy / TILE);
        int tx1 = (int) Math.floor((ox + PW) / TILE), ty1 = (int) Math.floor((oy + PH) / TILE);
        int n = 1 << Z;
        for (int ty = ty0; ty <= ty1; ty++) {
            if (ty < 0 || ty >= n) continue;
            for (int tx = tx0; tx <= tx1; tx++) {
                out.add(String.format(Locale.US, tmpl, Z, ((tx % n) + n) % n, ty));
            }
        }
    }

    private static double px(double lon) { return (lon + 180) / 360 * (1 << Z) * TILE; }
    private static double py(double lat) {
        double r = Math.toRadians(lat);
        return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * (1 << Z) * TILE;
    }
}
